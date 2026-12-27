# #BannerBersama Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny**: Any unmatched path is denied read and write access.
2. **Verified Admin Only**: Administrative access requires either a Google-verified email matching the bootstrapped organizer (`asylumrozs@gmail.com` with `email_verified == true`) OR a document in `/admins/{request.auth.uid}`.
3. **PII Isolation**: `/recommendations`, `/beneficiaries`, and `/contact_inquiries` contain personal info (addresses, phone numbers, emails, owner names). Public clients may only `create` valid `/recommendations` and `/contact_inquiries`; all reads, lists, updates, and deletes on those collections are strictly restricted to admins.
4. **Public Documentation Scoping**: Public visitors can only `get` or `list` `/documentation` documents where `published == true`. Draft entries (`published == false`) are strictly admin-only.
5. **Public Stats Isolation**: Public visitors read aggregate non-PII counts from `/public_stats/summary` instead of scraping `/recommendations` or `/beneficiaries`. Only admins can write `/public_stats/summary`.
6. **Public Create Integrity**: Anonymous recommendation submissions MUST have `status == 'pending'`, `source == 'web'`, valid ID format (`^[a-zA-Z0-9_\-]+$`), no shadow fields (`reviewNote`/`reviewedAt`/`isAdmin`), and server timestamps (`request.time`).
7. **Immutable Timestamps**: `createdAt` and `submittedAt` cannot be modified after creation. `updatedAt` must always equal `request.time`.
8. **Size & Type Hardening**: Every string enforces `.size()` bounds; every array enforces `.size() <= MAX` and first-element type checks when non-empty.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read of `/recommendations`** — `getDoc` / `getDocs` on `/recommendations` without admin auth.
2. **Unauthenticated read of `/contact_inquiries`** — `getDocs` on `/contact_inquiries` without auth.
3. **Unauthenticated read of `/beneficiaries`** — `getDocs` on `/beneficiaries` without auth.
4. **Public recommendation with spoofed status (`approved`)** — `create` `/recommendations/rec_spoof` with `status: "approved"`.
5. **Public recommendation with spoofed source (`google-form`)** — `create` `/recommendations/rec_src` with `source: "google-form"`.
6. **Shadow field injection on recommendation create** — `create` `/recommendations/rec_shadow` containing ghost field `isVerified: true` or `reviewNote: "ok"`.
7. **Spoofed client timestamp on create** — `create` `/recommendations/rec_time` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
8. **ID Poisoning on recommendation create** — `create` `/recommendations/bad$id with spaces!`.
9. **Unverified email admin spoof** — Signed-in user with `email: "asylumrozs@gmail.com"` and `email_verified: false` reading `/recommendations`.
10. **Non-admin draft documentation read** — Public visitor reading `/documentation/draft_1` where `published: false` or listing without `where('published', '==', true)`.
11. **Value poisoning on `/settings/campaign` update** — Non-admin updating `googleFormUrl` or admin setting `campaignName` to a 5000-character string or number.
12. **Self-assigned admin escalation** — Non-admin user creating `/admins/{ownUid}` to grant themselves admin privileges.
