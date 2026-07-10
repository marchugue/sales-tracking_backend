# Sales Tracking API — Client Requirements

This documents exactly what the client (frontend/mobile app) needs to send to
each endpoint, and what it gets back. All endpoints below require the caller
to be logged in — see **Auth** at the bottom for how to get a token.

**Every request in this document must include:**
```
Authorization: Bearer <token>
Content-Type: application/json   (for POST/PATCH)
```
Data is scoped per logged-in user — you will only ever see and modify your
own Revenue, COGS, and Utility entries.

---

## 1. Revenue

### Create — `POST /api/revenue`

Request body:
```json
{
  "totalSales": 12000,
  "date": "2026-07-10"
}
```
| Field | Type | Required | Rules |
|---|---|---|---|
| `totalSales` | number | yes | must be greater than 0 |
| `date` | string | yes | `YYYY-MM-DD` |

Only **one** revenue entry is allowed per date. Sending a second entry for a
date that already has one returns `409 Conflict` — use the update endpoint
instead.

Success response — `201`:
```json
{
  "revenue": {
    "id": "b3f...uuid",
    "date": "2026-07-10",
    "totalSales": 12000,
    "createdAt": "2026-07-10T08:00:00.000Z",
    "updatedAt": "2026-07-10T08:00:00.000Z"
  }
}
```

### Update — `PATCH /api/revenue/{id}`

Send only the fields you want to change:
```json
{ "totalSales": 12500 }
```
Both `totalSales` and `date` are optional here, but at least one must be
present. Same validation rules as create apply to any field you include.

### Delete — `DELETE /api/revenue/{id}`
No body. Returns `204 No Content` on success.

### Get one — `GET /api/revenue/{id}`
No body. Returns `{ "revenue": { ... } }`.

### List / Get by date — `GET /api/revenue`
Query params (all optional):
| Param | Example | Effect |
|---|---|---|
| `date` | `2026-07-10` | returns just that day's entry |
| `startDate` / `endDate` | `2026-07-01` / `2026-07-31` | date range |
| `page`, `limit` | `1`, `50` | pagination (`limit` capped at 100) |

Response:
```json
{
  "data": [ { "id": "...", "date": "2026-07-10", "totalSales": 12000, ... } ],
  "pagination": { "page": 1, "limit": 50, "total": 1 }
}
```

### Revenue report — `GET /api/revenue/report`
Query params: `period=daily|weekly|monthly|custom`, plus `date` (for
daily/weekly/monthly, defaults to today) or `startDate`+`endDate` (required
when `period=custom`).

```
GET /api/revenue/report?period=monthly&date=2026-07-15
```
```json
{ "startDate": "2026-07-01", "endDate": "2026-07-31", "totalSales": 340000 }
```

---

## 2. COGS (Cost of Goods Sold)

### Create — `POST /api/cogs`

Request body:
```json
{
  "productItem": "Chicken Breast",
  "unitOfMeasure": "kg",
  "cost": 1500,
  "description": "Morning purchase",
  "date": "2026-07-10"
}
```
| Field | Type | Required | Rules |
|---|---|---|---|
| `productItem` | string | yes | non-empty |
| `unitOfMeasure` | string | yes | non-empty |
| `cost` | number | yes | must be greater than 0 |
| `description` | string | no | — |
| `date` | string | yes | `YYYY-MM-DD` |

Multiple COGS entries per date are allowed (you can buy several ingredients
in one day).

Success response — `201`:
```json
{
  "cogs": {
    "id": "c91...uuid",
    "date": "2026-07-10",
    "productItem": "Chicken Breast",
    "unitOfMeasure": "kg",
    "cost": 1500,
    "description": "Morning purchase",
    "createdAt": "2026-07-10T08:00:00.000Z",
    "updatedAt": "2026-07-10T08:00:00.000Z"
  }
}
```

### Update — `PATCH /api/cogs/{id}`
Send any subset of `productItem`, `unitOfMeasure`, `cost`, `description`, `date`.

### Delete — `DELETE /api/cogs/{id}` → `204`, no body.

### Get one — `GET /api/cogs/{id}` → `{ "cogs": { ... } }`

### List / Get by date — `GET /api/cogs`
Same query params as Revenue (`date`, `startDate`, `endDate`, `page`, `limit`).
```json
{ "data": [ { "id": "...", "productItem": "Chicken Breast", ... } ], "pagination": { "page": 1, "limit": 50, "total": 3 } }
```

### COGS report — `GET /api/cogs/report`
Same `period`/`date`/`startDate`/`endDate` params as the revenue report.
```json
{ "startDate": "2026-07-01", "endDate": "2026-07-31", "totalCost": 85000 }
```

---

## 3. Utilities

Utilities are tracked **per billing month** — the same utility (e.g.
"Electricity") can have a different cost recorded for each month, and past
months are kept as history.

### Create — `POST /api/utilities`

Request body:
```json
{
  "utilityName": "Electricity",
  "billingMonth": "2026-07",
  "monthlyCost": 15000,
  "description": "July bill"
}
```
| Field | Type | Required | Rules |
|---|---|---|---|
| `utilityName` | string | yes | non-empty |
| `billingMonth` | string | yes | `YYYY-MM` |
| `monthlyCost` | number | yes | must be greater than 0 |
| `description` | string | no | — |

Only one entry is allowed per `(utilityName, billingMonth)` pair — sending
"Electricity" for `2026-07` twice returns `409 Conflict`.

Success response — `201`:
```json
{
  "utility": {
    "id": "d42...uuid",
    "utilityName": "Electricity",
    "billingMonth": "2026-07",
    "monthlyCost": 15000,
    "description": "July bill",
    "createdAt": "2026-07-10T08:00:00.000Z",
    "updatedAt": "2026-07-10T08:00:00.000Z"
  }
}
```

### Update — `PATCH /api/utilities/{id}`
Send any subset of `utilityName`, `billingMonth`, `monthlyCost`, `description`.

### Delete — `DELETE /api/utilities/{id}` → `204`, no body.

### Get one — `GET /api/utilities/{id}` → `{ "utility": { ... } }`

### List — `GET /api/utilities`
Query params: `billingMonth` (`YYYY-MM`, optional filter), `page`, `limit`.
```json
{ "data": [ { "id": "...", "utilityName": "Electricity", "billingMonth": "2026-07", ... } ], "pagination": { "page": 1, "limit": 50, "total": 4 } }
```

---

## 4. Financial Reports (read-only, no POST body — query params only)

### Gross Profit — `GET /api/reports/gross-profit`
Params: `period=daily|weekly|monthly|custom` + `date` or `startDate`/`endDate`.
```json
{ "startDate": "2026-07-10", "endDate": "2026-07-10", "revenue": 12000, "cogs": 4500, "grossProfit": 7500 }
```

### Gross Profit Margin — `GET /api/reports/gross-profit-margin`
Same params as above.
```json
{
  "startDate": "2026-07-10", "endDate": "2026-07-10",
  "revenue": 12000, "cogs": 4500, "grossProfit": 7500,
  "gpmDecimal": 0.625, "gpmPercentage": 62.5
}
```
If revenue is 0 for the period, `gpmDecimal`/`gpmPercentage` come back `null`
with an explanatory `message` — this is a `200`, not an error, since "no
sales yet" isn't a failure.

### Break-even Point — `GET /api/reports/break-even`
**Required param:** `date` (`YYYY-MM-DD`) — break-even is always calculated
for one specific day, using that day's Revenue/COGS for the margin and that
day's calendar month for total fixed costs.
```
GET /api/reports/break-even?date=2026-07-10
```
```json
{
  "date": "2026-07-10",
  "revenue": 12000, "cogs": 4500, "grossProfit": 7500,
  "gpmDecimal": 0.625, "gpmPercentage": 62.5,
  "monthlyFixedCost": 15000, "daysInMonth": 31,
  "dailyFixedCost": 483.87,
  "breakEvenPoint": 774.19
}
```
Returns `400` with a clear message instead of a crash if: no revenue exists
for that date, or gross profit is zero/negative for that date (margin isn't
calculable).

---

## Error format (applies to every endpoint above)
```json
{ "message": "totalSales must be a number greater than 0" }
```
| Status | Meaning |
|---|---|
| 400 | Validation failed — message says which field/why |
| 401 | Missing/invalid/expired token |
| 404 | Record not found (or belongs to a different user) |
| 409 | Duplicate entry (same date for Revenue, same utility+month for Utilities) |

---

## Auth (existing, unchanged) — needed to get the token used above

### Register — `POST /api/auth/register`
```json
{ "username": "myshop_admin", "password": "at-least-8-chars" }
```
### Login — `POST /api/auth/login`
```json
{ "username": "myshop_admin", "password": "at-least-8-chars" }
```
Both return:
```json
{ "token": "<jwt>", "user": { "id": "...", "username": "myshop_admin" } }
```
Store `token` and send it as `Authorization: Bearer <token>` on every
Revenue/COGS/Utilities/Reports request above.
