# Doctor Tracker — API

Standalone Node.js + Express 5 REST API with MongoDB (Mongoose 8) for the Doctor Tracker portal.

## Setup

```bash
npm install
cp .env.example .env      # set MONGO_URI and JWT_SECRET
npm run seed              # admin + viewer accounts, 12 doctors, 64 patients
npm run dev               # nodemon on http://localhost:5000
```

Variables: `PORT`, `MONGO_URI`, `JWT_SECRET`, `CORS_ORIGIN`, `NODE_ENV`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`.

## Endpoints

| Method & path | Access | Notes |
|---|---|---|
| `POST /api/auth/register` | public | Always creates `role: "user"` (server-enforced) |
| `POST /api/auth/login` | public | Rate-limited on failures; generic error message (no user enumeration) |
| `GET /api/auth/me` | user | Current profile from the token |
| `GET /api/doctors` | user | `search`, `specialization`, `hospital`, `from`/`to`, `sort`, `page`, `limit` |
| `GET /api/doctors/meta` | user | Distinct specializations/hospitals (cached 60s client-side) |
| `GET /api/doctors/:id` | user | Includes live `patientCount` |
| `POST /api/doctors` | admin | Create |
| `PUT /api/doctors/:id` | admin | Update |
| `DELETE /api/doctors/:id` | admin | Deletes the doctor and their patients |
| `GET /api/doctors/:id/patients` | user | Per-doctor patient list, same filter set |
| `GET /api/patients` | user | `search`, `condition`, `gender`, `doctor`, `from`/`to`, `sort`, pagination |
| `GET /api/patients/:id` | user | Populated doctor |
| `POST /api/patients` | admin | Create |
| `PUT /api/patients/:id` | admin | Update |
| `DELETE /api/patients/:id` | admin | Delete |
| `GET /api/dashboard/stats` | user | Aggregated analytics (30s server cache, invalidated on writes) |
| `GET /api/health` | public | `{ status, db, uptime }` |

All protected routes need `Authorization: Bearer <token>`. Validation failures return
`400 { message, errors: { field: message } }`; unknown ids `400`; duplicates `409`.

## Design notes

- **Queries:** compound indexes aligned to each endpoint's filter + sort pattern
  (`{ doctor: 1, createdAt: -1 }`, `{ specialization: 1, createdAt: -1 }`, …),
  parallel `countDocuments` + `find`, `lean()` reads, clamped pagination, whitelisted sorts.
- **Search:** tokenized, escaped, case-insensitive regex (partial multi-word matching);
  `$text` was rejected — it can't match partial words.
- **Caching:** in-memory 30s dashboard cache invalidated on every write;
  `Cache-Control` headers on `/meta` and `/stats`; Express ETags handle conditional requests.
- **Security:** helmet, CORS allow-list, JSON body limit, bcrypt (cost 12) with `select: false`
  passwords, JWT 7-day expiry, brute-force rate limit (failures only).
- **Errors:** global handler maps Mongoose ValidationError/CastError/duplicate-key to proper
  4xx responses; unexpected errors log server-side and return a generic message in production.
