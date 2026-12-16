# Security Specification — AquaFrota Firestore Rules

## 1. Data Invariants
1. User documents (`/users/{userId}`) contain PII (`email`, `phone`) and RBAC `role`: only the owner (`uid == userId`) or Staff/Admin may read them; users cannot self-assign `staff` or `admin` roles or arbitrarily inflate `loyaltyPoints`.
2. Vehicles (`/vehicles/{vehicleId}`) and Fleets (`/fleets/{fleetId}`) belong strictly to `ownerUid` or Staff/Admin.
3. Bookings (`/bookings/{bookingId}`) must belong to `customerUid` on creation with initial `status == 'scheduled'` and `hasReview == false`. Operational status transitions (`waiting`, `washing`, `finishing`, `completed`) are restricted to Staff/Admin.
4. Vouchers (`/vouchers/{voucherId}`) cannot be forged with arbitrary discounts by clients unless `type == 'loyalty_redeem'` with valid `pointsCost > 0`; Staff/Admin may issue referral/promo vouchers.
5. Wash Reviews (`/washReviews/{reviewId}`) must reference an existing completed booking owned by `request.auth.uid`, with `rating` bounded between `0` and `5`.
6. Support Threads (`/supportThreads/{threadId}`) and Messages (`/supportThreads/{threadId}/messages/{messageId}`) are readable/writable only by the owning customer (`threadId == request.auth.uid`) or Staff/Admin.
7. Terminal booking states (`completed`, `cancelled`) lock operational updates except for `hasReview: true` by the owner or `isAdmin()` override.
8. Every `allow list` query enforces `resource.data` ownership or `isStaffOrAdmin()` — zero blanket `isSignedIn()` reads.
9. Every `createdAt`/`updatedAt` timestamp must equal `request.time`.
10. Every single-document path variable is hardened by `isValidId(id)`.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. Self-escalation: Client creates `/users/{uid}` with `role: "admin"` or `loyaltyPoints: 99999`.
2. Shadow field injection: Client updates `/users/{uid}` with extra field `isAdmin: true`.
3. Cross-user PII read: Client A requests `get /users/{clientB_uid}` or `list /users`.
4. Unverified email write: User with `email_verified: false` tries to create a booking.
5. Booking status spoofing: Client creates `/bookings/{id}` with `status: "completed"` and `totalEur: 0`.
6. Terminal state tampering: Client updates a `completed` booking to change `totalEur` or `status`.
7. Vehicle hijacking: Client A updates or deletes `/vehicles/{vehicleB}` belonging to Client B.
8. Fake promo voucher: Client creates `/vouchers/{id}` with `type: "admin_promo"` and `discountPercent: 100`.
9. Rating out of bounds: Client creates `/washReviews/{id}` with `rating: 99` or for someone else's booking.
10. Support chat snooping: Client A reads `/supportThreads/{clientB_uid}/messages/{msgId}`.
11. Resource poisoning: Client creates `/vehicles/{1500_char_id}` or `licensePlate` exceeding max size.
12. Timestamp forgery: Client submits `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
