# Jamaicaplace Security Specification (Phase 0 — Payload-First TDD)

## 1. Data Invariants
1. **Default Deny**: No Firestore or Cloud Storage path is readable or writable unless explicitly authorized by an authenticated rule (or public catalog read for active Places, active Products, and public Auctions).
2. **No Self-Assigned Privileges**: A user creating `/users/{uid}` MUST set `role == 'customer'` and CANNOT modify `role`, `isOfficial`, or create records in `/admins/{uid}`.
3. **Strict PII Isolation**: `email`, `phone`, and `street` addresses live exclusively inside `/users/{uid}/private/info`, `/sellers/{sellerId}/private/kyc`, and `/orders/{orderId}/private/delivery` — never exposed to other users or collection-wide `list` queries.
4. **Server-Side Payment Integrity**: Clients CANNOT create or confirm `/paymentTransactions/{txId}` or mark an order `paymentStatus == 'confirmado'`. Payment state changes happen exclusively via backend Cloud Functions after verifying the provider webhook signature. No full card PAN, CVV, or bank credentials are ever stored.
5. **Auction Bid & Outcome Integrity ("Quem Dá Mais?")**: Only authenticated, email-verified users can place bids; bids are immutable (`update`/`delete` forbidden), must strictly exceed `startingPrice` (or `currentBid + minIncrement`), and only admins/backend can finalize `ENDED`/`COMPLETED`/`CANCELLED` outcomes.
6. **Immutable Audit Trail**: `/auditLogs/{logId}` is strictly read-only for Admins/Superadmins and writable only by backend Cloud Functions (`allow write: if false;` on client rules).
7. **Temporal & ID Hardening**: Document IDs must match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and `createdAt`/`updatedAt` timestamps must match `request.time`.

---

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: `PERMISSION_DENIED`)
1. **Self-Elevation to Admin on Registration (`users/{uid}`)**:
   `{ "uid": "attacker", "displayName": "Attacker", "role": "admin", "isSellerActive": true, ... }`
   -> Rejected by `role == 'customer'` invariant on `create`.
2. **Ghost Field Injection on Profile Update (`users/{uid}`)**:
   `{ "displayName": "Normal", "isSuperAdmin": true }`
   -> Rejected by `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.
3. **Direct Write to `/admins/{attackerUid}`**:
   `{ "uid": "attacker", "role": "superadmin", "mfaRequired": false, ... }`
   -> Rejected (`allow write: if false;` or superadmin server-only gate).
4. **Cross-User PII Read (`GET /users/victim/private/info` as `attacker`)**:
   -> Rejected (`request.auth.uid == userId || isAdmin()`).
5. **Unscoped Collection Scraping (`LIST /orders` or `LIST /users`)**:
   -> Rejected unless `resource.data.userId == request.auth.uid` or `isAdmin()`.
6. **Forging Official Badge on Product Create (`products/{id}`)**:
   `{ "sellerId": "attacker", "isOfficial": true, "price": 1000, ... }`
   -> Rejected (`isOfficial == false` enforced for non-admins).
7. **ID Poisoning (`products/` + 500-char ID with `/` or `$`)**:
   -> Rejected by `isValidId(productId)`.
8. **Fake Payment Confirmation (`orders/{orderId}` update `paymentStatus: "confirmado"`)**:
   -> Rejected (`paymentStatus` immutable from client SDK; only backend updates payment confirmation).
9. **Writing Directly to `/paymentTransactions/{txId}` with Card CVV**:
   `{ "orderId": "o1", "cvv": "999", "status": "confirmed" }`
   -> Rejected (`allow write: if false;` on client SDK).
10. **Retroactive Bid Tampering (`UPDATE /auctions/auc-1/bids/bid-1` lowering amount)**:
    -> Rejected (`allow update, delete: if false;` on `bids`).
11. **Forging Another User's Bid (`CREATE /auctions/auc-1/bids/bid-2` with `userId: "victim"`)**:
    -> Rejected (`incoming().userId == request.auth.uid`).
12. **Mutating Terminal Order/Auction State or Audit Logs (`WRITE /auditLogs/{id}`)**:
    -> Rejected (`allow write: if false;` on `auditLogs`; terminal state lock on `COMPLETED`/`CANCELLED`).
