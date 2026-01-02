# Fanvue Funds Console

Ops console for reviewing creator payouts, tracking settlements, and investigating fraud.

## Quick Start

```bash
pnpm install && cd server && pnpm install && cd ..
pnpm run dev
```

Frontend: http://localhost:5173 | API: http://localhost:3001

## Project Structure

```
src/features/funds/     # React app - components, hooks, pages
server/src/
  ├── data/store.ts     # In-memory DB with helper methods
  ├── data/seed.ts      # Realistic test data
  ├── routes/           # Express handlers
  └── types/            # Schema with pseudo-DDL comments
```

## API

| Endpoint | Notes |
|----------|-------|
| `GET /api/payouts` | `?status=pending` or `?filter=flagged` |
| `GET /api/payouts/snapshot` | Dashboard totals |
| `GET /api/payouts/:id` | Details + invoices + fraud signals |
| `POST /api/payouts/:id/approve` | |
| `POST /api/payouts/:id/hold` | |
| `POST /api/payouts/:id/reject` | Requires `{ reason }` |

Errors: `{ error: { code, message } }`

---

## Architecture Decisions

**Why fraud signals are separate from payments:**
- Can span multiple payouts (velocity checks across creator history)
- Different retention — fraud data kept longer for pattern analysis
- Can be resolved without touching payment records
- Allows async processing without blocking payouts

**Data model:**
```
Creator → Payouts → Invoices
              ├──→ FraudSignals
              ├──→ PayoutDecisions (audit log)
              └──→ Payment → PaymentAttempts
```

**Indexes I'd add:** `payouts(status, scheduled_for)`, `fraud_signals(status, created_at)`

---

## How I'd Evolve This

**Multi-tenant:** Add `org_id` to creators/payouts, partition queries, per-tenant fraud thresholds.

**Ledger integration:** Double-entry for balance tracking. Each payout = `DEBIT creator_balance, CREDIT payout_pending`. Probably a separate ledger service.

**Async fraud:** Queue payouts → fraud service scores async → webhook updates status. Lets us call ML models without blocking.

**External providers (Stripe, Trulioo):** I'd wrap behind interfaces:

```typescript
interface PaymentProvider {
  initiateTransfer(payout: Payout): Promise<TransferResult>;
  getTransferStatus(externalId: string): Promise<TransferStatus>;
}
// Implementations: StripeProvider, WiseProvider, MockProvider
```

**Observability I'd add:**
- Structured logs: `logger.info('payout.approved', { payoutId, amount, decidedBy, durationMs })`
- Metrics: `payout.decision.count` by status, `payout.decision.latency_ms`
- Tracing: OpenTelemetry spans on API → DB → external calls

---

## What I Built vs Skipped

**Delivered:**
- Full payout flow: list → filter → detail → approve/hold/reject
- Fraud signals surfaced in detail view
- Audit trail (decision history per payout)
- Filter persistence in localStorage
- Loading/error states with React Query

**Skipped (time-boxed):**
- Real auth — hardcoded `decidedBy`, but described JWT/RBAC approach
- Pagination — list is small, would add cursor-based
- Input validation — no Zod, just TS types
- Batch operations — would need "approve all pending"
- Full test coverage — wrote tests for PayoutDetailDrawer as example

**Why:** End-to-end working product > polish. Interviewer can see I understand auth/validation from the code patterns — shipping something proves delivery under pressure.

---

## Security (Production)

- JWT from IdP (Auth0/Cognito), validate on every request
- RBAC: `viewer` (read), `operations` (approve/hold), `fraud_analyst` (reject), `admin`
- Rate limiting per user/IP
- Zod for request validation
- Audit log: immutable `payout_decisions` table, would move to separate service with 7yr retention

---

## AI Usage

**Tool:** Claude via Cursor IDE

**AI helped with:** Server scaffolding, seed data generation, React Query hooks, UI components, tests, boilerplate cleanup.

**I decided:** Architecture (monorepo, in-memory for speed), data model relationships, fraud signal separation rationale, UX flow, security patterns.

**Prompts (paraphrased):**
1. "Set up Express + TS server, concurrently script, Vite proxy"
2. "In-memory data layer for payouts/invoices/fraud with relationships and seed data"
3. "Funds snapshot view: header stats, filter pills with localStorage, payouts table"
4. "Detail drawer with invoices, fraud notes, approve/hold/reject buttons"
5. "Fix double scrollbar when drawer open"
6. "Clean up template boilerplate"
