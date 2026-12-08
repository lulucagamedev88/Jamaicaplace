/**
 * Jamaicaplace Firestore Security Rules Automated Test Suite (Dirty Dozen + RBAC)
 *
 * Designed for execution against the local Firebase Emulator Suite:
 *   npm install --save-dev @firebase/rules-unit-testing vitest
 *   firebase emulators:exec --only firestore "npx vitest run firestore.rules.test.ts"
 */
import { readFileSync } from 'fs';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, collection, getDocs, serverTimestamp } from 'firebase/firestore';
import { describe, beforeAll, afterAll, beforeEach, it } from 'vitest';

let testEnv: RulesTestEnvironment;

const BUYER_AUTH = { uid: 'buyer-1', email: 'buyer@jamaicaplace.ao', email_verified: true };
const ATTACKER_AUTH = { uid: 'attacker-1', email: 'attacker@example.com', email_verified: true };
const SELLER_AUTH = { uid: 'seller-1', email: 'seller@jamaicaplace.ao', email_verified: true };
const ADMIN_AUTH = { uid: 'admin-1', email: 'admin@jamaicaplace.ao', email_verified: true };

describe('Jamaicaplace Firestore Hardened Security Rules', () => {
  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'jamaicaplace-security-test',
      firestore: {
        rules: readFileSync('firestore.rules', 'utf8'),
        host: '127.0.0.1',
        port: 8080,
      },
    });
  });

  afterAll(async () => {
    await testEnv?.cleanup();
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'admins', ADMIN_AUTH.uid), {
        uid: ADMIN_AUTH.uid,
        role: 'admin',
        mfaRequired: true,
        assignedBy: 'root',
        createdAt: new Date(),
      });
      await setDoc(doc(db, 'places', 'tech-place'), {
        slug: 'tech-place',
        name: 'Tech Place',
        tagline: 'Tecnologia em Angola',
        sellTagline: 'Vender tecnologia',
        description: 'Espaco de tecnologia oficial do Jamaicaplace.',
        bannerImage: '/src/assets/images/jam_tech_place_1796720484217.jpg',
        accentColor: '#FF7900',
        categoryList: ['Smartphones'],
        active: true,
        order: 1,
        updatedAt: new Date(),
      });
      await setDoc(doc(db, 'sellers', SELLER_AUTH.uid), {
        ownerId: SELLER_AUTH.uid,
        storeName: 'KambaTech',
        location: 'Luanda',
        isOfficial: false,
        rating: 4.8,
        reviewsCount: 12,
        active: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      await setDoc(doc(db, 'users', BUYER_AUTH.uid, 'private', 'info'), {
        uid: BUYER_AUTH.uid,
        email: 'buyer@jamaicaplace.ao',
        phone: '+244923000111',
        defaultStreet: 'Rua A, 12',
        updatedAt: new Date(),
      });
      await setDoc(doc(db, 'auctions', 'auc-1'), {
        title: 'Consola Next-Gen',
        description: 'Consola selada com 2 comandos oficiais.',
        category: 'Tecnologia',
        placeSlug: 'tech-place',
        images: ['/src/assets/images/jam_tech_place_1796720484217.jpg'],
        startingPrice: 100000,
        currentBid: 100000,
        minIncrement: 5000,
        startTime: new Date(Date.now() - 60000),
        endTime: new Date(Date.now() + 3600000),
        status: 'ACTIVE',
        bidsCount: 0,
        paymentDeadlineHours: 48,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    });
  });

  it('1. Blocks self-elevation to admin on user registration', async () => {
    const db = testEnv.authenticatedContext(ATTACKER_AUTH.uid, ATTACKER_AUTH).firestore();
    await assertFails(
      setDoc(doc(db, 'users', ATTACKER_AUTH.uid), {
        uid: ATTACKER_AUTH.uid,
        displayName: 'Attacker',
        role: 'admin',
        isSellerActive: true,
        themePreference: 'night',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('2. Blocks ghost field injection on user profile update', async () => {
    const buyerDb = testEnv.authenticatedContext(BUYER_AUTH.uid, BUYER_AUTH).firestore();
    await assertSucceeds(
      setDoc(doc(buyerDb, 'users', BUYER_AUTH.uid), {
        uid: BUYER_AUTH.uid,
        displayName: 'Manuel',
        role: 'customer',
        isSellerActive: false,
        themePreference: 'night',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(buyerDb, 'users', BUYER_AUTH.uid), {
        displayName: 'Manuel',
        isSuperAdmin: true,
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('3. Blocks direct client writes to /admins', async () => {
    const db = testEnv.authenticatedContext(ATTACKER_AUTH.uid, ATTACKER_AUTH).firestore();
    await assertFails(
      setDoc(doc(db, 'admins', ATTACKER_AUTH.uid), {
        uid: ATTACKER_AUTH.uid,
        role: 'superadmin',
        mfaRequired: false,
        assignedBy: ATTACKER_AUTH.uid,
        createdAt: serverTimestamp(),
      })
    );
  });

  it('4. Blocks cross-user PII reads (/users/{victim}/private/info)', async () => {
    const attackerDb = testEnv.authenticatedContext(ATTACKER_AUTH.uid, ATTACKER_AUTH).firestore();
    await assertFails(getDoc(doc(attackerDb, 'users', BUYER_AUTH.uid, 'private', 'info')));
  });

  it('5. Blocks unscoped collection scraping on /orders', async () => {
    const attackerDb = testEnv.authenticatedContext(ATTACKER_AUTH.uid, ATTACKER_AUTH).firestore();
    await assertFails(getDocs(collection(attackerDb, 'orders')));
  });

  it('6. Blocks forging isOfficial: true on product creation', async () => {
    const sellerDb = testEnv.authenticatedContext(SELLER_AUTH.uid, SELLER_AUTH).firestore();
    await assertFails(
      setDoc(doc(sellerDb, 'products', 'prod-forged'), {
        title: 'Produto Falso Oficial',
        description: 'Tentativa de falsificar selo oficial Jamaicaplace.',
        price: 50000,
        category: 'Smartphones',
        placeSlug: 'tech-place',
        condition: 'novo',
        images: ['/src/assets/images/jam_tech_place_1796720484217.jpg'],
        stock: 5,
        sellerId: SELLER_AUTH.uid,
        sellerName: 'KambaTech',
        isOfficial: true,
        location: 'Luanda',
        deliveryMethod: 'jamaicaplace',
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('7. Blocks ID poisoning with oversized/invalid characters', async () => {
    const sellerDb = testEnv.authenticatedContext(SELLER_AUTH.uid, SELLER_AUTH).firestore();
    await assertFails(
      setDoc(doc(sellerDb, 'products', 'invalid$id$123'), {
        title: 'Produto Teste',
        description: 'Descricao valida com mais de dez caracteres.',
        price: 50000,
        category: 'Smartphones',
        placeSlug: 'tech-place',
        condition: 'novo',
        images: ['/src/assets/images/jam_tech_place_1796720484217.jpg'],
        stock: 5,
        sellerId: SELLER_AUTH.uid,
        sellerName: 'KambaTech',
        isOfficial: false,
        location: 'Luanda',
        deliveryMethod: 'jamaicaplace',
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('8. Blocks client-side fake payment confirmation on /orders', async () => {
    const buyerDb = testEnv.authenticatedContext(BUYER_AUTH.uid, BUYER_AUTH).firestore();
    await assertFails(
      setDoc(doc(buyerDb, 'orders', 'ord-fake-paid'), {
        userId: BUYER_AUTH.uid,
        customerAlias: 'Manuel D.',
        totalAmount: 100000,
        paymentMethod: 'multicaixa-express',
        paymentStatus: 'confirmado',
        sellerIds: [SELLER_AUTH.uid],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('9. Blocks direct client writes to /paymentTransactions', async () => {
    const buyerDb = testEnv.authenticatedContext(BUYER_AUTH.uid, BUYER_AUTH).firestore();
    await assertFails(
      setDoc(doc(buyerDb, 'paymentTransactions', 'tx-1'), {
        orderId: 'ord-1',
        userId: BUYER_AUTH.uid,
        provider: 'multicaixa-express',
        externalRef: 'REF-123',
        amount: 100000,
        currency: 'AOA',
        status: 'confirmed',
        createdAt: serverTimestamp(),
      })
    );
  });

  it('10. Blocks writing to /auditLogs from any client SDK', async () => {
    const adminDb = testEnv.authenticatedContext(ADMIN_AUTH.uid, ADMIN_AUTH).firestore();
    await assertFails(
      setDoc(doc(adminDb, 'auditLogs', 'log-1'), {
        actorUid: ADMIN_AUTH.uid,
        actorRole: 'admin',
        action: 'FAKE_LOG',
        targetPath: '/orders/1',
        timestamp: serverTimestamp(),
      })
    );
  });
});
