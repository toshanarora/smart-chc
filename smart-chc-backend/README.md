# Smart CHC backend

Spring Boot REST API for the React marketplace. JDBC handles persistence and Flyway alone manages schema changes. Database timestamps use PostgreSQL `timestamptz`; rental periods are inclusive calendar days.

## Requirements and startup

- Java 21
- PostgreSQL 17 (database `smart_chc`)
- Maven 3.9+ (or the checked-in wrapper)

Create the database, then set environment variables in PowerShell before starting:

```powershell
$env:DB_URL = 'jdbc:postgresql://localhost:5432/smart_chc'
$env:DB_USERNAME = 'postgres'
$env:DB_PASSWORD = '<your-local-password>'
$env:JWT_SECRET = '<random-secret-at-least-32-bytes>'
$env:FRONTEND_ORIGIN = 'http://localhost:5173'
mvn spring-boot:run
```

Flyway applies the versioned migrations under `src/main/resources/db/migration` on startup. The initial schema creates the `btree_gist` extension for a PostgreSQL exclusion constraint; the database role must be allowed to create that extension. The runtime database user should be restricted to the application database. Admin accounts are assigned manually by an authorized database operator for the initial prototype, for example by adding that user to the `ADMIN` role in `user_roles`.

## Authentication

`POST /api/auth/register` creates a FARMER account. `POST /api/auth/login` returns a signed bearer access token; send it as `Authorization: Bearer <accessToken>`. `GET/PATCH /api/auth/me` reads or updates the current profile. Passwords are stored with BCrypt. Set a unique, random `JWT_SECRET`; never commit it. Tokens expire after `JWT_EXPIRATION_MINUTES` (default 60).

The API is stateless and uses bearer headers, so CSRF protection is disabled for this API security chain. CORS permits only `FRONTEND_ORIGIN`, defaulting to the Vite development origin. Keep the production origin explicit.

## API outline

| Area | Routes |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, authenticated `GET/PATCH /api/auth/me` |
| Catalog | `GET /api/categories`, `GET /api/equipment` (filters: `categoryId`, `district`, `maxRate`, `q`, optional paired `startDate`/`endDate`), `GET /api/equipment/{id}`, authenticated `GET /api/my-listings` (current user's listings across all statuses), `POST /api/equipment`, `PUT /api/equipment/{id}`, owner-only `PUT /api/equipment/{id}/resubmit` (rejected listings only), `POST /api/equipment/{id}/images` |
| Moderation | Admin `GET /api/admin/equipment/pending` (optional `page`, default `0`; `size`, default `20`, maximum `50`), admin `PATCH /api/admin/equipment/{id}/moderation` |
| Addresses | Authenticated `GET/POST /api/addresses`, `PUT/DELETE /api/addresses/{id}` |
| Availability | `GET /api/equipment/{id}/availability?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD`; owner `POST/DELETE /api/equipment/{id}/blocked-periods...` |
| Requests | `POST /api/rental-requests`, `GET /api/rental-requests/mine`, renter `POST /api/rental-requests/{id}/cancel`, owner `GET /api/owner/rental-requests`, owner `POST /api/rental-requests/{id}/approve` or `/reject` |
| Rentals | `GET /api/rentals/mine`, `GET /api/rentals/{id}`, `POST /api/rentals/{id}/handover`, `/return`, `/cancel`; extension request/decision and extension/condition history routes under `/api/rentals/{id}` |
| Reviews | `POST/GET /api/rentals/{rentalId}/reviews` |
| Complaints | `POST /api/complaints`, `GET /api/complaints/mine`; admin `GET /api/admin/complaints`, `PATCH /api/admin/complaints/{id}` |
| Notifications | Authenticated `GET /api/notifications` (optional `page`, default `0`; `size`, default `20`, max `50`), `GET /api/notifications/unread-count`, `PATCH /api/notifications/{id}/read`, `PATCH /api/notifications/read-all` |
| Governance notifications | Authenticated `GET /api/governance/notifications` (latest 100), `PATCH /api/governance/notifications/{id}/read` |
| Admin | `PATCH /api/admin/users/{id}/status`, `GET /api/admin/audit-logs` |

Requests use validated DTO records. Rental and public equipment detail responses use explicit DTOs that omit participant UUIDs and private address fields; some administrative and owner-only endpoints still return JDBC projections. Material edits to active listings return them to pending moderation; only rate, operator, and delivery flags can change without re-review. Images are references (`storageKey`) only; upload/storage hosting is outside this backend stage. No payment processing is included.

## Booking rules

Pending requests do not reserve dates. Approval locks the equipment row, checks maintenance/owner blocks and existing `SCHEDULED`/`ACTIVE` rentals, then creates the rental and snapshots the quoted rate and total in one transaction. PostgreSQL also enforces non-overlap for blocking rental statuses. Extensions use the same equipment lock and repeat the availability check before changing the end date; each decision remains in `rental_extensions`. Overdue is derived from `planned_end_date` and status, not stored as a lifecycle state.

## Tests

Run `mvn test` to run unit tests. To validate migrations and exercise database-backed API flows, run the application against a disposable PostgreSQL 17 database; these integration scenarios require a reachable database with permission to create `btree_gist`.
