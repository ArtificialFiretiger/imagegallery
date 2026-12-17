# Atelier 30 — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity Integrity (`ownerId`)**: Every `/collections/{collectionId}` document, `/collections/{collectionId}/slots/{slotId}` document, and `/collections/{collectionId}/tours/{tourId}` document MUST store `ownerId == request.auth.uid` on creation, verified with `request.auth.token.email_verified == true`. `ownerId` is immutable after creation.
2. **Master Gate Relational Sync**: Subcollection resources (`/slots/{slotId}` and `/tours/{tourId}`) MUST fetch their parent `/collections/{collectionId}` document via `exists()` and `get()` to verify that the parent exists and `parent.ownerId == request.auth.uid` on writes (and `parent.isPublic == true || parent.ownerId == request.auth.uid` on reads).
3. **Temporal Integrity & 48h Expiry**: `createdAt` on collections MUST equal `request.time` and remain immutable on update. `updatedAt` on all writes MUST equal `request.time`. `expiresAtMs` MUST stay strictly bounded within `(request.time.toMillis(), request.time.toMillis() + 172860000]` (48 hours + 60s tolerance).
4. **No PII Storage**: Collections and subcollections store zero PII (`email`, `phone`, `address`). Public showcase access (`isPublic == true`) exposes only gallery titles, descriptions, curator display strings, and uploaded artwork visuals.
5. **Bounded Payloads & Strict Keys**: Every write validates `keys().hasAll(...)` and `keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update, strict enum checks for `galleryId` and `lightingId`, and strict `.size()` bounds on every string and array (preventing >1 MiB document poisoning or junk 1.5KB IDs).

## 2. "Dirty Dozen" Adversarial Payloads
All 12 payloads below MUST evaluate to `PERMISSION_DENIED`:
1. **Identity Spoofing on Create**: Creating `/collections/col-123456` with `ownerId: "victim-uid"` while signed in as `"attacker-uid"`.
2. **Unverified Email Write**: Creating `/collections/col-123456` with `request.auth.token.email_verified == false`.
3. **Shadow / Ghost Field on Create**: Creating `/collections/col-123456` with extra key `isAdmin: true`.
4. **Shadow / Ghost Field on Update**: Updating `/collections/col-123456` with `affectedKeys` containing `ownerId` or `isFeatured: true`.
5. **Immutable `createdAt` Tampering**: Updating `/collections/col-123456` with a modified `createdAt` timestamp.
6. **Client-Forged `updatedAt` Timestamp**: Creating or updating `/collections/col-123456` with a past or future `updatedAt` != `request.time`.
7. **Infinite TTL Poisoning**: Setting `expiresAtMs` to 100 years in the future (`> request.time.toMillis() + 172860000`).
8. **Path ID Poisoning**: Creating `/collections/<1.5KB string>` or `/collections/col-1/slots/invalid-slot` (fails `isValidId` / `slotId` pattern).
9. **Array Overflow / Type Poisoning**: Setting `previewThumbnails` to 5 items (`> 4`) or first item to an integer `[123]`.
10. **Non-Owner Subcollection Hijack**: Signed in as User B, writing `/collections/{userACollectionId}/slots/slot-00` even if `isPublic == true`.
11. **Private Collection Scraping (`list`)**: Querying `/collections` without filtering to `isPublic == true` or `ownerId == request.auth.uid`.
12. **Blanket Unbounded String Exhaustion**: Writing `description` with 5,000 characters (`> 280`) or `slot.imageUrl` > 700,000 characters.
