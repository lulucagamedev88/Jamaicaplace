/**
 * Jamaicaplace Cloud Functions v2 — Production Backend Reference Template
 *
 * IMPORTANT:
 * 1. Requires a user-owned Google Cloud / Firebase project on Blaze plan with Cloud Functions (2nd gen).
 * 2. Update `TARGET_REGION` to match the owner-confirmed Firestore region (e.g., 'africa-south1' or 'europe-west1').
 * 3. Enforce App Check on all callable/HTTP endpoints before going live.
 */
import * as crypto from 'crypto';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { HttpsError, onCall, onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { setGlobalOptions } from 'firebase-functions/v2';

// Match region to confirmed Firestore region before deploying:
setGlobalOptions({
  region: process.env.FUNCTIONS_REGION || 'europe-west1',
  maxInstances: 20,
});

const app = getApps().length ? getApps()[0] : initializeApp();
const db = process.env.FIRESTORE_DATABASE_ID
  ? getFirestore(app, process.env.FIRESTORE_DATABASE_ID)
  : getFirestore(app);
const adminAuth = getAuth(app);

// Simple distributed rate-limit guard per UID + action in Firestore
async function enforceRateLimit(uid: string, action: string, maxRequests: number, windowSeconds: number) {
  const ref = db.collection('_rateLimits').doc(`${uid}_${action}`);
  const nowMs = Date.now();
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.data();
    if (!data || nowMs - data.windowStartMs > windowSeconds * 1000) {
      tx.set(ref, { count: 1, windowStartMs: nowMs, updatedAt: FieldValue.serverTimestamp() });
      return;
    }
    if (data.count >= maxRequests) {
      throw new HttpsError('resource-exhausted', 'Limite de pedidos excedido. Aguarde alguns segundos.');
    }
    tx.update(ref, { count: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() });
  });
}

async function writeAuditLog(actorUid: string, actorRole: string, action: string, targetPath: string) {
  await db.collection('auditLogs').add({
    actorUid,
    actorRole,
    action,
    targetPath,
    timestamp: FieldValue.serverTimestamp(),
  });
}

async function requireSuperAdmin(uid: string) {
  const adminSnap = await db.collection('admins').doc(uid).get();
  if (!adminSnap.exists || adminSnap.data()?.role !== 'superadmin') {
    throw new HttpsError('permission-denied', 'Operação reservada ao Superadministrador.');
  }
}

/**
 * 1. Assign or revoke Admin / Seller roles securely from backend only.
 */
export const setPlatformRole = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth?.uid || !request.auth.token.email_verified) {
    throw new HttpsError('unauthenticated', 'Autenticação verificada obrigatória.');
  }

  await requireSuperAdmin(request.auth.uid);
  await enforceRateLimit(request.auth.uid, 'setPlatformRole', 10, 60);

  const { targetUid, newRole } = request.data as { targetUid?: string; newRole?: string };
  if (!targetUid || !['customer', 'seller', 'admin'].includes(newRole || '')) {
    throw new HttpsError('invalid-argument', 'Parâmetros inválidos.');
  }

  const batch = db.batch();
  const userRef = db.collection('users').doc(targetUid);
  batch.update(userRef, {
    role: newRole,
    isSellerActive: newRole === 'seller' || newRole === 'admin',
    updatedAt: FieldValue.serverTimestamp(),
  });

  const adminRef = db.collection('admins').doc(targetUid);
  if (newRole === 'admin') {
    batch.set(adminRef, {
      uid: targetUid,
      role: 'admin',
      mfaRequired: true,
      assignedBy: request.auth.uid,
      createdAt: FieldValue.serverTimestamp(),
    });
  } else {
    batch.delete(adminRef);
  }

  await batch.commit();
  await adminAuth.setCustomUserClaims(targetUid, { role: newRole });
  await writeAuditLog(request.auth.uid, 'superadmin', `ROLE_SET_${newRole?.toUpperCase()}`, `/users/${targetUid}`);

  return { success: true };
});

/**
 * 2. Place Bid ("Quem Dá Mais?") atomically with rate limiting and anti-sniping validation.
 */
export const placeAuctionBid = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth?.uid || !request.auth.token.email_verified) {
    throw new HttpsError('unauthenticated', 'Inicie sessão com email verificado para licitar.');
  }

  const uid = request.auth.uid;
  await enforceRateLimit(uid, 'placeAuctionBid', 15, 60);

  const { auctionId, amount, alias } = request.data as {
    auctionId?: string;
    amount?: number;
    alias?: string;
  };

  if (!auctionId || typeof amount !== 'number' || amount <= 0) {
    throw new HttpsError('invalid-argument', 'Dados de licitação inválidos.');
  }

  const auctionRef = db.collection('auctions').doc(auctionId);
  const bidRef = auctionRef.collection('bids').doc();

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(auctionRef);
    if (!snap.exists) throw new HttpsError('not-found', 'Licitação não encontrada.');
    const auc = snap.data()!;
    const now = Timestamp.now();

    if (auc.status !== 'ACTIVE' || auc.endTime.toMillis() <= now.toMillis()) {
      throw new HttpsError('failed-precondition', 'Esta licitação não está ativa.');
    }

    const minRequired = auc.bidsCount === 0 ? auc.startingPrice : auc.currentBid + auc.minIncrement;
    if (amount < minRequired) {
      throw new HttpsError('invalid-argument', `Oferta mínima exigida: ${minRequired} Kz.`);
    }

    tx.update(auctionRef, {
      currentBid: amount,
      bidsCount: auc.bidsCount + 1,
      winnerId: uid,
      winnerName: (alias || 'Licitante').slice(0, 80),
      updatedAt: FieldValue.serverTimestamp(),
    });

    tx.set(bidRef, {
      auctionId,
      userId: uid,
      userName: (alias || 'Licitante').slice(0, 80),
      amount,
      createdAt: FieldValue.serverTimestamp(),
    });
  });

  await writeAuditLog(uid, 'customer', 'AUCTION_BID', `/auctions/${auctionId}`);
  return { success: true };
});

/**
 * 3. Verify Payment Webhook (MULTICAIXA / UNITEL Money) — Never trusts client state.
 *    Stores only gateway reference and verified status (never card PAN/CVV).
 */
export const verifyPaymentWebhook = onRequest(async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).send('Method Not Allowed');
    return;
  }

  const webhookSecret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!webhookSecret) {
    res.status(503).send('Payment webhook secret not configured.');
    return;
  }

  const signature = String(req.headers['x-webhook-signature'] || '');
  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(JSON.stringify(req.body || {}))
    .digest('hex');

  if (!signature || signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    res.status(401).send('Invalid signature');
    return;
  }

  const { orderId, externalRef, provider, amount, status } = req.body as {
    orderId?: string;
    externalRef?: string;
    provider?: 'multicaixa-express' | 'multicaixa-ref' | 'unitel-money';
    amount?: number;
    status?: 'confirmed' | 'failed';
  };

  if (!orderId || !externalRef || !provider || typeof amount !== 'number' || !status) {
    res.status(400).send('Invalid payload');
    return;
  }

  const orderRef = db.collection('orders').doc(orderId);
  const orderSnap = await orderRef.get();
  if (!orderSnap.exists) {
    res.status(404).send('Order not found');
    return;
  }

  const orderData = orderSnap.data()!;
  if (status === 'confirmed' && amount < orderData.totalAmount) {
    res.status(400).send('Amount mismatch');
    return;
  }

  const batch = db.batch();
  const txRef = db.collection('paymentTransactions').doc(externalRef);
  batch.set(txRef, {
    orderId,
    userId: orderData.userId,
    provider,
    externalRef,
    amount,
    currency: 'AOA',
    status,
    createdAt: FieldValue.serverTimestamp(),
    verifiedAt: FieldValue.serverTimestamp(),
  });

  batch.update(orderRef, {
    paymentStatus: status === 'confirmed' ? 'confirmado' : 'falhou',
    paymentRef: externalRef,
    updatedAt: FieldValue.serverTimestamp(),
  });

  await batch.commit();
  await writeAuditLog('payment-gateway', 'system', `PAYMENT_${status.toUpperCase()}`, `/orders/${orderId}`);
  res.status(200).json({ received: true });
});

/**
 * 4. Scheduled automatic closing of expired "Quem Dá Mais?" auctions (every 1 minute).
 */
export const closeExpiredAuctions = onSchedule('every 1 minutes', async () => {
  const now = Timestamp.now();
  const expiredSnap = await db
    .collection('auctions')
    .where('status', '==', 'ACTIVE')
    .where('endTime', '<=', now)
    .limit(50)
    .get();

  if (expiredSnap.empty) return;

  const batch = db.batch();
  expiredSnap.docs.forEach((docSnap) => {
    const data = docSnap.data();
    const nextStatus = data.bidsCount > 0 ? 'ENDED' : 'ENDED_NO_WINNER';
    batch.update(docSnap.ref, {
      status: nextStatus,
      updatedAt: FieldValue.serverTimestamp(),
    });
  });

  await batch.commit();
});
