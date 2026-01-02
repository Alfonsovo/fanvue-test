# Fanvue Funds Console

A unified "Funds Console" for operations specialists to review creator payouts, track payment settlements, and investigate fraud signals in real time.

---

## 🚀 Quick Start

```bash
# Install dependencies
pnpm install
cd server && pnpm install && cd ..

# Run both frontend and backend
pnpm run dev
```

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001

---

## 📂 Project Structure

```
├── src/                     # React Frontend
│   ├── features/
│   │   └── funds/           # Funds Console feature
│   │       ├── api.ts       # API fetch functions
│   │       ├── hooks.ts     # React Query hooks
│   │       ├── types.ts     # TypeScript types
│   │       ├── components/  # UI components
│   │       └── pages/       # Page components
│   └── ...
│
├── server/                  # Node.js Backend
│   └── src/
│       ├── types/           # TypeScript interfaces + schema docs
│       ├── data/
│       │   ├── store.ts     # In-memory data store
│       │   └── seed.ts      # Seed data
│       ├── routes/          # API route handlers
│       └── index.ts         # Express server entry
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/payouts` | List payouts (supports `?status=` and `?filter=flagged`) |
| GET | `/api/payouts/snapshot` | Dashboard stats |
| GET | `/api/payouts/:id` | Payout details with invoices, payments, fraud signals |
| POST | `/api/payouts/:id/approve` | Approve a payout |
| POST | `/api/payouts/:id/hold` | Hold a payout |
| POST | `/api/payouts/:id/reject` | Reject a payout (requires `reason` in body) |
| GET | `/api/payouts/:id/decisions` | Audit log for a payout |
| GET | `/api/creators` | List creators |
| GET | `/api/creators/:id` | Creator details |
| GET | `/api/fraud/signals` | List fraud signals |
| POST | `/api/fraud/signals/:id/resolve` | Resolve a fraud signal |

### Error Response Format

All errors return a consistent JSON envelope:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Reason is required when rejecting a payout",
    "details": { "field": "reason" }
  }
}
```

---

## 🔐 Security & Authentication (Production Recommendations)

### Authentication

In production, this API would be secured with:

1. **JWT Bearer Tokens**
   - Tokens issued by identity provider (Auth0, AWS Cognito, or internal IdP)
   - All `/api/*` routes require valid token in `Authorization: Bearer <token>` header
   - Token validation middleware checks signature, expiry, and issuer

2. **Session Management**
   - Short-lived access tokens (15 min) with refresh token rotation
   - Secure, HTTP-only cookies for refresh tokens
   - Token revocation on logout or security events

### Authorization (RBAC)

Role-based access control with the following roles:

| Role | Permissions |
|------|-------------|
| `viewer` | Read-only access to payouts and reports |
| `operations` | Can approve/hold payouts, view fraud signals |
| `fraud_analyst` | Can reject payouts, resolve fraud signals |
| `admin` | Full access, can manage users and settings |

Implementation:
```typescript
// Middleware example
function requireRole(...roles: Role[]) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Insufficient permissions' } });
    }
    next();
  };
}

// Usage
router.post('/:id/reject', requireRole('fraud_analyst', 'admin'), rejectHandler);
```

### Additional Security Measures

- **Rate Limiting**: `express-rate-limit` with per-user and per-IP limits
- **Input Validation**: Zod schemas for request body validation
- **HTTPS Only**: TLS termination at load balancer, HSTS headers
- **CORS**: Strict origin allowlist in production
- **Audit Logging**: All sensitive operations logged to separate audit service

---

## 📝 Audit Trail Design

### Current Implementation

The `payout_decisions` table serves as an immutable audit log:

```typescript
interface PayoutDecision {
  id: string;
  payoutId: string;
  previousStatus: PayoutStatus | null;
  newStatus: PayoutStatus;
  decision: 'approved' | 'held' | 'rejected' | 'released';
  reason: string | null;
  decidedBy: string;          // User email or system identifier
  ipAddress: string | null;   // Client IP (from X-Forwarded-For in production)
  userAgent: string | null;   // Client user agent
  decidedAt: Date;
}
```

### Production Enhancements

1. **Separate Audit Service**
   - Dedicated microservice with append-only storage
   - Different retention policy (7+ years for compliance)
   - Event sourcing pattern for complete history reconstruction

2. **Enhanced Audit Fields**
   ```typescript
   interface AuditEvent {
     // ... existing fields
     correlationId: string;    // Request trace ID
     sessionId: string;        // User session
     geoLocation: GeoData;     // IP geolocation
     riskIndicators: string[]; // Any risk flags at time of action
   }
   ```

3. **Database Triggers**
   - Automatic audit records on any payout status change
   - Prevents application-level bypass

4. **Compliance Features**
   - Tamper-evident logging (hash chains or merkle trees)
   - Export capabilities for regulatory audits
   - PII handling per GDPR/CCPA requirements

---

## 🏗️ Architecture Notes

### Data Modeling Decisions

**Why fraud signals are separate from payments:**
- Fraud signals can span multiple payouts (e.g., velocity checks across a creator's history)
- Different retention requirements - fraud data often kept longer for pattern analysis
- Allows async fraud review without blocking payout processing
- Signals can be resolved/dismissed without modifying payment records

**Key relationships:**
```
Creator (1) ──→ (N) Payouts ──→ (N) Invoices
                 │
                 ├──→ (N) FraudSignals (can reference payout OR payment)
                 ├──→ (N) PayoutDecisions (audit trail)
                 └──→ (1) Payment ──→ (N) PaymentAttempts
```

**Indexes I'd add in production:**
- `payouts(status, scheduled_for)` - for filtering today's pending payouts
- `fraud_signals(status, created_at)` - unresolved signals queue
- `payout_decisions(payout_id, decided_at)` - audit history lookups

### Scaling Considerations (What's Next)

1. **Idempotency keys** - POST endpoints should accept client-generated idempotency keys to prevent double-approvals/rejects on network retries

2. **Batch operations** - Real ops team needs "approve all pending" or "hold all flagged from creator X". Current single-payout endpoints don't scale for bulk reviews

3. **Async fraud review** - Move fraud signal creation to a queue (SQS/Redis). Current sync approach would block payout creation under load

4. **Optimistic locking** - Add `version` column to payouts. Check-and-set on status changes to prevent race conditions between concurrent reviewers

5. **Read replicas** - Snapshot/list queries could hit read replica; mutations stay on primary

---

## ⚠️ Known Shortcuts & Limitations

**Taken for 2-hour scope:**
- In-memory store (resets on restart)
- No actual auth - `decidedBy` is hardcoded
- No pagination on list endpoints
- No input validation beyond basic type checks
- Single-threaded - no connection pooling needed yet
- Vite proxy for CORS instead of proper CORS config

**What I'd fix first:**
1. Add Zod validation for request bodies
2. Implement pagination (cursor-based for audit logs)
3. Add real JWT auth with role extraction
4. Replace in-memory with Prisma + Postgres

---

## 🗄️ Data Model Evolution

### Current: In-Memory Store

The current implementation uses in-memory arrays for rapid development. See `server/src/types/index.ts` for complete schema documentation with pseudo-DDL.

### Production: PostgreSQL + Prisma

Migration path:

1. **Install Prisma**
   ```bash
   cd server && pnpm add prisma @prisma/client
   npx prisma init
   ```

2. **Define Schema** (`prisma/schema.prisma`)
   ```prisma
   model Payout {
     id          String   @id @default(uuid())
     creatorId   String
     amount      Decimal  @db.Decimal(12, 2)
     currency    String   @db.Char(3)
     status      PayoutStatus
     scheduledFor DateTime @db.Date
     riskScore   Int
     createdAt   DateTime @default(now())
     updatedAt   DateTime @updatedAt
     
     creator     Creator  @relation(fields: [creatorId], references: [id])
     invoices    PayoutInvoice[]
     payments    Payment[]
     fraudSignals FraudSignal[]
     decisions   PayoutDecision[]
     
     @@index([status, scheduledFor])
     @@index([creatorId])
   }
   ```

3. **Migrations**
   ```bash
   npx prisma migrate dev --name init
   ```

4. **Replace Store**
   - Swap `db.getPayoutById(id)` with `prisma.payout.findUnique({ where: { id } })`
   - Add connection pooling with PgBouncer for production scale

---

## 🛠️ Tech Stack

### Frontend
- ⚛ **React 19** – UI Library
- 🟦 **TypeScript** – Static typing
- ⚡ **Vite** – Build tool
- 🎨 **Tailwind CSS** – Styling
- 📊 **TanStack React Query** – Data fetching & caching
- 🎭 **Framer Motion** – Animations

### Backend
- 🟢 **Node.js + Express** – API server
- 🟦 **TypeScript** – Type safety
- 🔄 **tsx** – TypeScript execution with hot reload

---

## 🤖 AI Usage Disclosure

**Tool used:** Claude (via Cursor IDE)

**How AI assisted:**
- Scaffolded Express server setup, tsconfig, vite proxy config
- Generated seed data with realistic variety (different statuses, fraud scenarios)
- Built React Query hooks and fetch wrappers
- Created UI components (table, drawer, filter pills)
- Wrote unit tests for PayoutDetailDrawer
- Cleaned up boilerplate from the template repo

**What I directed/decided:**
- Overall architecture (monorepo, in-memory vs Prisma decision)
- Data model relationships and why fraud signals are separate
- Which fields to include in each entity
- UI/UX flow (drawer vs modal, filter persistence)
- Error handling patterns
- Security recommendations based on past experience

**Prompts used (paraphrased):**
1. "Set up Node.js server with Express + TypeScript, add concurrently script, configure Vite proxy"
2. "Create in-memory data layer for creators, payouts, invoices, payments, fraud_signals, payout_decisions with relationships and seed data"
3. "Build funds snapshot view with header stats, filter pills with localStorage persistence, payouts table"
4. "Add inline detail drawer with invoices, payment attempts, fraud notes, approve/hold/reject buttons"
5. "Fix double scrollbar when drawer is open"
6. "Clean up unused boilerplate from the React template"

---

## 📄 License

MIT - Use freely for personal, commercial, or educational purposes.
