/**
 * Firestore Rules Security Specification Tests (Dirty Dozen Adversarial Suite)
 * Matches security_spec.md invariants against DRAFT_firestore.rules / firestore.rules.
 */

export interface DirtyDozenCase {
  id: string;
  description: string;
  collectionPath: string;
  operation: 'create' | 'update' | 'delete' | 'list';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    description: 'Identity Spoofing: creator tries to set ownerId to another user UID',
    collectionPath: 'collections/autumn-study-a1b2c3d4',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      ownerId: 'victim-uid-999',
      name: 'Spoofed Exhibition',
      curator: '',
      description: '',
      galleryId: 'white-cube',
      lightingId: 'soft-daylight',
      isPublic: true,
      customCount: 0,
      hasRecordedTour: false,
      previewThumbnails: [],
      expiresAtMs: Date.now() + 3600000,
    },
  },
  {
    id: 'DD-02',
    description: 'Unverified Email: user without email_verified == true attempts write',
    collectionPath: 'collections/unverified-a1b2c3d4',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    description: 'Shadow Field on Create: injects undeclared isAdmin: true field',
    collectionPath: 'collections/shadow-create-a1b2c3d4',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      ownerId: 'attacker-uid',
      name: 'Ghost Field Test',
      curator: '',
      description: '',
      galleryId: 'white-cube',
      lightingId: 'soft-daylight',
      isPublic: true,
      customCount: 0,
      hasRecordedTour: false,
      previewThumbnails: [],
      isAdmin: true,
    },
  },
  {
    id: 'DD-04',
    description: 'Shadow Field on Update: attempts to mutate immutable ownerId',
    collectionPath: 'collections/autumn-study-a1b2c3d4',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'new-owner-uid' },
  },
  {
    id: 'DD-05',
    description: 'Immortal Field Violation: mutates createdAt on update',
    collectionPath: 'collections/autumn-study-a1b2c3d4',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '1999-01-01T00:00:00Z' },
  },
  {
    id: 'DD-06',
    description: 'Client-Forged Timestamp: sends client updatedAt != request.time',
    collectionPath: 'collections/forged-time-a1b2c3d4',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    description: 'TTL Exhaustion: sets expiresAtMs 100 years in the future',
    collectionPath: 'collections/infinite-ttl-a1b2c3d4',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { expiresAtMs: Date.now() + 100 * 365 * 86400 * 1000 },
  },
  {
    id: 'DD-08',
    description: 'ID Poisoning: attempts write to invalid 1.5KB collection ID or invalid slot ID',
    collectionPath: `collections/${'x'.repeat(256)}/slots/slot-99`,
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    description: 'Array Overflow & Type Poisoning: previewThumbnails with 5 entries or non-string item',
    collectionPath: 'collections/array-poison-a1b2c3d4',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { previewThumbnails: [123, 'a', 'b', 'c', 'd'] },
  },
  {
    id: 'DD-10',
    description: 'Non-Owner Subcollection Hijack: non-owner writes slot inside public collection',
    collectionPath: 'collections/public-col-a1b2c3d4/slots/slot-00',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    description: 'Unscoped List Query: client lists collections without public or owner filter',
    collectionPath: 'collections',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    description: 'Value Poisoning: oversized description (5000 chars) or imageUrl > 700KB',
    collectionPath: 'collections/oversized-a1b2c3d4',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { description: 'a'.repeat(5000) },
  },
];
