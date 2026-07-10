# Supabase Auth Backend Scaffold

Minimal username/password authentication backend. Express + TypeScript + Supabase (Postgres), with a strict `Route -> Controller -> Service -> Model` layering.

## Stack
- Express + TypeScript
- Supabase (Postgres) via `@supabase/supabase-js`, accessed with the **service role key** (backend-only, bypasses RLS)
- `bcryptjs` for password hashing
- `jsonwebtoken` for stateless auth tokens

## Project layout
```
src/
  config/        env loading + supabase client
  models/        only layer that talks to Supabase (users, revenue, cogs, utilities)
  services/      business logic (validation, hashing, tokens, report math)
  controllers/   parses req, calls service, shapes res
  routes/        express route definitions
  middleware/    requireAuth (JWT check), centralized error handler
  utils/         HttpError, asyncHandler, jwt helpers, date-range helpers
  types/         express Request augmentation (req.user)
sql/
  001_create_users_table.sql
  002_create_sales_tracking_tables.sql
```

## Sales Tracking feature
Daily Revenue, COGS, and monthly Utilities entries, plus financial reports
(Gross Profit, Gross Profit Margin, Break-even Point). All data is scoped per
logged-in user and every endpoint requires `Authorization: Bearer <token>`.

See **[requirements.md](./requirements.md)** for the full client-side API
reference: exact request bodies, validation rules, and response shapes for
every endpoint.

## Setup

1. **Create a Supabase project** at https://supabase.com if you don't have one.

2. **Run the SQL migrations, in order.** Open the SQL editor in your Supabase project and run `sql/001_create_users_table.sql`, then `sql/002_create_sales_tracking_tables.sql`. These create the `users` table and the `revenue` / `cogs` / `utilities` tables (each scoped to a `user_id`).

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Configure environment variables.** Copy `.env.example` to `.env` and fill in:
   ```bash
   cp .env.example .env
   ```
   - `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` — from Supabase project settings -> API. **Use the service_role key, not the anon key** — this backend does its own auth and needs to bypass RLS.
   - `JWT_SECRET` — any long random string (e.g. `openssl rand -hex 32`).

5. **Run in dev mode:**
   ```bash
   npm run dev
   ```
   Or build + run:
   ```bash
   npm run build
   npm start
   ```

## API

| Method | Path              | Auth required | Body                          |
|--------|-------------------|----------------|--------------------------------|
| POST   | `/api/auth/register` | No          | `{ "username": "...", "password": "..." }` |
| POST   | `/api/auth/login`    | No          | `{ "username": "...", "password": "..." }` |
| GET    | `/api/auth/me`       | Yes (Bearer) | —                              |

Register/login both return:
```json
{
  "token": "<jwt>",
  "user": { "id": "...", "username": "..." }
}
```

For `/api/auth/me`, send the token from register/login as:
```
Authorization: Bearer <jwt>
```

## Validation rules (in `auth.service.ts`)
- Username: 3-20 chars, letters/numbers/underscores only, case-insensitive uniqueness
- Password: minimum 8 characters (hashed with bcrypt, 10 salt rounds — never stored or returned in plaintext)

## Extending this
- Swap `JWT_EXPIRES_IN` short + add a refresh-token/httpOnly-cookie flow if you want longer-lived sessions without re-login.
- Add a `role` column to `users` and a `requireRole()` middleware for authorization.
- Add rate limiting (e.g. `express-rate-limit`) on `/login` and `/register` to slow down brute force.
