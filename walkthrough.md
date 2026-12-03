# Security Summary

**Reviewed Files**: 14
**Issues Resolved**: 8

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Profile Initialization & Role Sync | `server-app.ts` | 935 | Authenticated requests failed with `"User profile not initialized"` when backend storage lacked a verified user's profile (after cold starts or restarts), or relied on cached role state. | High | Fixed | Updated `requireMember` to atomically initialize and sync verified Firebase ID token profiles under `withDbLock`, tracking deleted accounts so deleted profiles do not resurrect silently while preserving existing UIDs, balances, referrals, and admin permissions. |
| Cross-Origin & Host Reflection | `server-app.ts` | 63 | Origin checks accepted spoofable `X-Forwarded-Host` headers and allowed cross-origin API state-changing requests without rejecting untrusted origins. | High | Fixed | Restricted `getAllowedOrigin` to trusted server host and deployment environment URLs, disabled `X-Powered-By`, added `no-store` cache headers on `/api/*`, and blocked untrusted cross-origin `OPTIONS`, `POST`, `PUT`, `PATCH`, and `DELETE` requests with `403`. |
| Production Source Maps | `package.json`, `vite.config.ts` | 8, 15 | Production builds generated client `.map` source map files alongside bundled assets. | Medium | Fixed | Removed `--sourcemap` from the build script and set `build.sourcemap: false` in Vite configuration so production bundles do not emit readable source maps. |
| Firestore Rules Claim & Field Checks | `firestore.rules` | 27 | `isAdmin()`, user self-creation, user self-updates, and ticket creation lacked explicit type/claim guards and permitted arbitrary `unlockedPackageIds` on client profile creation. | High | Fixed | Added token email string type checks in `isAdmin()`, enforced token-to-profile email matching and empty `unlockedPackageIds` on user self-create, preserved `unlockedPackageIds` and `updatedAt` checks on updates, and bound ticket `userId` to `request.auth.uid`. |
| Admin Input & Identifier Validation | `server-app.ts` | 2843 | Admin package/course/offer/notification/settings updates lacked strict ID validation, URL parsing on package covers, withdrawal bound ordering, and length bounds. | Medium | Fixed | Validated all route/body IDs with `isValidSafeId`, parsed package cover URLs via strict `URL` validation (`sanitizeCoverUrl`), bounded admin notes/reasons, validated UPI handles, and enforced `maxWithdrawal >= minWithdrawal`. |
| Account Deletion Hygiene | `server-app.ts` | 1452 | Deleting a member account left deletion state untracked across container restarts and did not scrub notification read-receipts or referral PII references. | Medium | Fixed | Recorded deleted UIDs in `deletedUserUids` (preventing silent resurrection until explicit re-sign-in), scrubbed `readBy` receipts, and anonymized deleted member references in referrals. |
| Silent Error Suppression | `src/lib/firebase.ts`, `src/App.tsx`, `src/components/admin/AdminPanel.tsx` | 160, 179, 51 | Client profile sync, package cover sync, and Cloudinary status loaders silently swallowed errors instead of surfacing real failures. | Medium | Fixed | Removed silent catch blocks, integrated structured Firestore error handling, and surfaced real error messages in Member and Admin views. |
| Client Credential Hygiene | `server-app.ts`, `src/services/api.ts` | 195 | Exposed secrets or unguarded credentials risk leaking administrative access to browser sessions. | High | Safeguarded | Kept `CLOUDINARY_API_SECRET` strictly in server-side memory/environment variables, masked config responses, and restricted Cloudinary and Admin APIs exclusively to verified `sawn6849@gmail.com` tokens. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Firebase Token & Admin Auth | `server-app.ts` | Verifies RS256 Firebase JWT signatures against Google public keys, checks expiration/issuer/audience, requires `emailVerified`, and restricts admin endpoints strictly to `sawn6849@gmail.com`. |
| User Data & Course Gating | `server-app.ts`, `firestore.rules` | Strips private lesson `videoUrl` links from public catalog responses, verifies paid package ownership server-side before returning lesson videos, and isolates private member data by UID. |
| Payment & Withdrawal Integrity | `server-app.ts` | Computes order prices server-side from catalog records, rejects non-image uploads and duplicate case-insensitive UTRs, and enforces wallet balance checks atomically inside `withDbLock`. |
| Cross-Origin & HTTP Headers | `server-app.ts` | Sets `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store` for API routes, and rejects untrusted cross-origin API mutations. |

## PoC Verification

### Uninitialized Member Profile Race & Cold-Start Rejection

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Verified Profile Auto-Initialization |
| Impact | High |
| Affected File | `server-app.ts:935` |
| Test Scenario | A signed-in user with a valid Firebase ID token requests `GET /api/me/overview` before `/api/auth/session` runs (or after server restart / serverless cold start). |

#### How It Was Fixed
`requireMember` now checks whether the verified Firebase UID exists in `db.users` and, when absent (and not listed in `deletedUserUids`), atomically invokes `upsertVerifiedUserInDb` under `withDbLock` to initialize the verified profile without duplicating existing UID records.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Authenticated request arrives at `GET /api/me/overview` (`server-app.ts:1290`) without a prior `/api/auth/session` call. | Token passes cryptographic RS256 verification in `requireAuth`. |
| 2 | `requireMember` (`server-app.ts:935`) checks `db.users.find((u) => u.uid === token.uid)` and confirms the UID is not in `deletedUserUids` (`server-app.ts:943`). | Enters atomic `withDbLock` initialization block. |
| 3 | `upsertVerifiedUserInDb` (`server-app.ts:801`) creates or updates the single UID entry, assigns role strictly from verified admin email (`server-app.ts:953`), and attaches `req.currentUser`. | **Handled Safely** (Profile initializes seamlessly; zero duplicates or `"User profile not initialized"` errors). |

#### Conclusion
**Fix Verified** - Validly authenticated Firebase users no longer hit `"User profile not initialized"` errors after cold starts or session timing races, while deleted accounts stay blocked until explicit re-authentication.

---

### Spoofed Origin & Cross-Origin API Mutation

#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-Origin Request Validation Bypass |
| Impact | High |
| Affected File | `server-app.ts:63` |
| Test Scenario | Attacker sends `POST /api/admin/settings` with `Origin: https://evil.example` and a forged `X-Forwarded-Host: evil.example` header. |

#### How It Was Fixed
Removed spoofable `X-Forwarded-Host` reflection in `getAllowedOrigin`, restricted trusted hosts to `req.headers.host` and platform deployment environment variables, and added explicit `403` rejection for untrusted cross-origin API mutations and preflight requests.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request reaches global security middleware (`server-app.ts:85`) with `Origin: https://evil.example` and forged `X-Forwarded-Host`. | `getAllowedOrigin` (`server-app.ts:63`) parses `Origin` and checks only `getTrustedRequestHosts(req)`. |
| 2 | `evil.example` does not match `req.headers.host`, configured deployment URLs, or `localhost`. | `allowedOrigin` evaluates to `null`. |
| 3 | Middleware checks `req.url.startsWith('/api') && hasOriginHeader && !allowedOrigin && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)` (`server-app.ts:115`). | **Handled Safely** (Request immediately returns HTTP `403 Cross-origin request blocked`). |

#### Conclusion
**Fix Verified** - Forged forwarding headers and untrusted cross-origin `POST`/`PUT`/`PATCH`/`DELETE` requests are rejected at the middleware boundary before reaching route handlers.

---

### Firestore Self-Provisioning Package Bypass & Claim Validation

#### Summary
| Field | Value |
|---|---|
| Issue Type | Over-Permissive Client Write Schema |
| Impact | High |
| Affected File | `firestore.rules:63` |
| Test Scenario | A signed-in user attempts to create a `users/{uid}` document containing `unlockedPackageIds: ["pkg-flagship"]` or mismatched `email` / unverified token claims. |

#### How It Was Fixed
Tightened `isAdmin()` type checks on `request.auth.token.email`, required matching verified token email on user document creation, constrained `unlockedPackageIds` to an empty array on member self-create, and locked `unlockedPackageIds` against client updates.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Client sends a Firestore `create` request to `/users/{uid}` with `unlockedPackageIds: ["pkg-flagship"]`. | Evaluates `match /users/{userId}` `allow create` (`firestore.rules:160`). |
| 2 | Request is not from verified admin (`isAdmin()` fails at `firestore.rules:27`), falling back to `isValidUserCreate` (`firestore.rules:63`). | Rule checks `unlockedPackageIds.size() == 0` (`firestore.rules:74`) and `data.email.lower() == request.auth.token.email.lower()` (`firestore.rules:71`). |
| 3 | Size exceeds `0` on non-empty array or email mismatches token. | **Handled Safely** (Firestore rejects write with `PERMISSION_DENIED`). |

#### Conclusion
**Fix Verified** - Client-side Firestore writes cannot forge package entitlements, mismatch verified token emails, or tamper with immutable profile/role fields.

---

### Production Source Map Exposure

#### Summary
| Field | Value |
|---|---|
| Issue Type | Production Source Code Exposure |
| Impact | Medium |
| Affected File | `vite.config.ts:15` |
| Test Scenario | Running `npm run build` and inspecting the output `dist/assets/` directory for `.map` files. |

#### How It Was Fixed
Removed `--sourcemap` from `package.json` build scripts and explicitly configured `build.sourcemap: false` inside `vite.config.ts`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `npm run build` (`package.json:8`) runs `vite build`. | Loads `vite.config.ts`. |
| 2 | Vite applies `build: { sourcemap: false }` (`vite.config.ts:15`). | Skips `.js.map` generation during Rollup output. |
| 3 | `dist/` directory contains minified application bundles with zero `.map` files. | **Handled Safely** (Client source maps are omitted from production output). |

#### Conclusion
**Fix Verified** - Production builds emit clean bundles with no source maps exposed to browser dev tools.
