# ScamShield — Database Schema

Primary backend: MongoDB official Node.js driver. Development fallback: JSON file adapter with the same repository interface (`DATA_BACKEND=file`, development only). All timestamps are UTC ISO dates (`Date` in MongoDB, ISO string in the file adapter).

## Conventions

- `_id`: `ObjectId` in MongoDB; string id in the file adapter. APIs always expose ids as strings.
- `userId`: string/ObjectId reference. Ownership is enforced in services, not only via queries.
- Sensitive fields (`passwordHash`, session tokens, API keys) are never returned by serializers.
- Every document that a user can own includes `createdAt` and `updatedAt`.

## Collections

### `users`
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | primary key |
| `name` | string | display name, max 80 |
| `email` | string | lowercase, unique |
| `passwordHash` | string | bcrypt hash, never exposed |
| `role` | enum | `user` \| `moderator` \| `admin` (default `user`) |
| `status` | enum | `active` \| `suspended` |
| `preferences` | object | `language` (`en`/`bn`), `theme` (`dark`/`light`), reduced motion |
| `createdAt`, `updatedAt`, `lastLoginAt` | Date | account lifecycle |

Indexes: `{ email: 1 }` **unique**; `{ role: 1, status: 1 }`; `{ createdAt: -1 }`.

### `sessions`
`tokenHash` (sha256 of the signed token, unique), `userId`, `expiresAt`, `createdAt`, `revokedAt`, `userAgentHash`, `ipHash` (hashed, no raw IP stored long-term).

Indexes: `{ tokenHash: 1 }` unique; `{ expiresAt: 1 }` **TTL** (`expireAfterSeconds: 0`); `{ userId: 1 }`.

### `analyses`
`userId` (null for guest analyses), `inputType` (`text`\|`sms`\|`email`\|`job_offer`\|`url`\|`image`), `inputHash` (sha256 of normalized input), `riskScore` (0–100 int), `riskLevel` (`low`\|`medium`\|`high`\|`critical`), `category` (enum from brief), `confidence`, `analysisResult` (full structured result: signals, recommendations, explanation, provenance, optional AI status), `language`, `createdAt`.

Indexes: `{ userId: 1, createdAt: -1 }`; `{ riskLevel: 1, createdAt: -1 }`; `{ category: 1, createdAt: -1 }`; `{ inputHash: 1, userId: 1 }` for dedupe/quick recheck; text index on `analysisResult.summary`.

### `scam_reports`
`reporterId`, `title`, `description`, `category`, `phoneHash` (hashed; raw phone never public), `website`, `socialProfile`, `incidentDate`, `region`, `evidenceFiles` (ids only), `status` (`pending`\|`under_investigation`\|`verified`\|`rejected`\|`resolved`), `fingerprint` (normalized dedupe key), `duplicateOf`, `moderationNotes`, `reviewedBy`, `reviewedAt`, `appeal` (object), `createdAt`, `updatedAt`.

Indexes: `{ status: 1, createdAt: -1 }`; `{ reporterId: 1, createdAt: -1 }`; `{ fingerprint: 1 }` (used for duplicate detection); `{ category: 1, status: 1 }`; text index on `title`, `description`.

### `threat_intelligence`
`domain` (normalized lowercase, optional), `type` (`domain`\|`pattern`\|`incident`), `category`, `title`, `summary`, `source` (`verified_intel`\|`community`\|`admin`), `verificationStatus`, `reliability`, `moderatorNotes`, `dateReported`, `dateReviewed`, `archivedAt`, `tags[]`.

Indexes: `{ domain: 1 }` unique **sparse**; `{ category: 1, dateReported: -1 }`; `{ verificationStatus: 1 }`; text index on `title`, `summary`, `tags`.

### `saved_threats`
`userId`, `targetType` (`analysis`\|`report`\|`intel`), `targetId`, `note`, `createdAt`. Index: `{ userId: 1, createdAt: -1 }` unique with `targetType`/`targetId`.

### `safety_articles`
`slug` unique, `title`, `titleBn`, `category`, `description`, `descriptionBn`, `body`, `bodyBn`, `examples[]`, `checklist[]`, `checklistBn[]`, `published`, `createdAt`, `updatedAt`. Index: `{ slug: 1 }` unique; `{ category: 1, published: 1 }`; text index on bilingual title/description.

### `moderation_logs`
`reportId`, `actorId`, `action` (`verify`\|`reject`\|`merge`\|`flag`\|`note`), `fromStatus`, `toStatus`, `notes`, `createdAt`. Index `{ reportId: 1, createdAt: -1 }`.

### `audit_logs`
`actorId` (nullable for system), `action`, `targetType`, `targetId`, `metadata` (no secrets), `ipHash`, `createdAt`. Index `{ createdAt: -1 }`; `{ actorId: 1, createdAt: -1 }`.

### `system_settings`
`key` unique, `value`, `description`, `updatedBy`, `updatedAt`. Stores AI enablement, confidence thresholds, scoring weights, and public feature flags — never raw API keys (those stay in env vars).

## Dashboard aggregations (real data only)

- User dashboard: `countDocuments({ userId })`, high-risk count with `riskLevel in [high, critical]`, report count, saved count, category distribution via `aggregate($group)`, weekly activity via date-bucketed `$group`.
- Admin dashboard: user counts by role/status, analysis/report totals, pending moderation, verified reports, category analytics, recent audit entries.
- File adapter implements equivalents by filtering the same in-memory arrays; counts are computed, never constants.

## Retention & privacy

- Guest analyses are not persisted unless explicitly enabled by a public flag; authenticated analyses are owner-scoped.
- Uploaded evidence is stored outside `public/`, referenced by generated id, deleted with its report on request.
- Raw phone numbers and IPs are hashed where stored; personal data is never shown publicly without moderator verification and a lawful basis.
