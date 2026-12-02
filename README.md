# CloudBox Customer Support API

A small AI-powered customer support REST API for **CloudBox**, a fictional cloud storage subscription service. It uses the OpenAI Agents SDK to route customer questions, look up orders and request refunds that require human approval. Input and output guardrails help keep requests in scope and manager responses grounded in trusted evidence.

## Tech stack

- Node.js 26, TypeScript (native execution), Express 5 and Zod
- OpenAI Agents SDK with Anthropic's OpenAI-compatible API
- PostgreSQL, Prisma ORM 7 and Docker Compose
- JWT authentication with `jose`

## Architecture

An input guardrail checks whether the request belongs to CloudBox support. The triage agent then hands off to the appropriate specialist. For billing and refunds, the manager delegates work to other agents as tools. A dedicated output guardrail agent checks the manager’s final response before it is returned to the customer.

```mermaid
flowchart TD
    A[Customer request] --> G[Input guardrail]
    G -->|Blocked| X[422 Unprocessable Entity]
    G -->|Allowed| T[Triage Agent]
    T -->|Handoff| P[Product Agent]
    T -->|Handoff| S[Sales Agent]
    T -->|Handoff| M[Manager Agent]
    P --> PI[get_product_info]
    S --> PL[get_plans]
    PI --> Y[200 + agent and answer]
    PL --> Y
    M -->|Agent as tool| O[Order Agent]
    M -->|Agent as tool| R[Refund Agent]
    O --> L[lookup_order]
    L -->|Order details| M
    R -->|Before process_refund| H[Save paused run in PostgreSQL]
    H --> I[202 + approval ID]
    I --> J[Authenticated reviewer decision]
    J -->|Approve| K[Resume run and execute process_refund]
    J -->|Reject| D[Resume run without executing refund]
    K --> N[Manager final answer]
    D --> N
    M -->|No approval needed| N
    N --> V[Manager output guardrail]
    E[Database facts, refund policy and execution evidence] -.-> V
    V -->|Allowed| Y
    V -->|Blocked| B[500 Response withheld]
```

PostgreSQL stores orders, refunds, pending agent runs and reviewer decisions. Only active reviewers can approve or reject refunds. Each approval can be claimed once, and each order can be successfully refunded only once. New refunds are linked to the approval that authorized them.

The application separates HTTP routes and controllers, services, agents and tools, guardrails, and Prisma database queries.

### Guardrails

- **Input guardrail:** blocks out-of-scope requests before specialist agents run.
- **Manager output guardrail:** validates final order and refund claims against database facts, a shared refund policy and application-generated execution evidence. It distinguishes newly processed refunds from historical refunds and rejected requests, and checks for unsupported claims such as refund destinations or settlement times.

Output validation runs after agent execution, including resumed approval runs. It is LLM-based and can occasionally misclassify responses. Refund authorization and duplicate-refund protection are enforced separately in code and the database.

## Getting started

**Requirements:** Node.js 26, npm, Docker with Compose, and an Anthropic API key.

1. Install dependencies and create your local environment file:

   ```bash
   npm install
   cp .env.example .env
   ```

2. Configure `.env` (replace the placeholders):

   ```dotenv
   PORT=3000
   NODE_ENV=development
   ANTHROPIC_API_KEY=your_api_key
   LLM_MODEL=your_supported_claude_model
   POSTGRES_PASSWORD=cloudbox_dev_password
   DATABASE_URL=postgresql://cloudbox:cloudbox_dev_password@localhost:5432/cloudbox
   JWT_SECRET=your_64_character_hex_secret
   DEBUG_RAW_RESPONSES=false
   ```

   Generate a JWT secret and copy the output into `JWT_SECRET`:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

3. Start the database, apply the existing migrations, generate Prisma Client and seed the sample data:

   ```bash
   docker compose up -d
   npm run db:deploy
   npm run db:generate
   npm run db:seed
   ```

   Wait until PostgreSQL is healthy before running the database commands. If no migrations have been created yet, use `npm run db:migrate -- --name init` instead of `db:deploy`.

4. Start the development server:

   ```bash
   npm run dev
   ```

   The API is available at `http://localhost:3000`.

## API endpoints

| Method | Endpoint               | Description                                                |
| ------ | ---------------------- | ---------------------------------------------------------- |
| GET    | `/health`              | Health check                                               |
| POST   | `/ai/customer-support` | Submit a support request                                   |
| POST   | `/ai/approvals/:id`    | Approve or reject a pending action (reviewer JWT required) |

## Try it out

### Ask a product question

```bash
curl -i http://localhost:3000/ai/customer-support \
  -H 'Content-Type: application/json' \
  -d '{"prompt":"Does CloudBox support Linux?"}'
```

Expected: `200 OK` with the specialist's name and answer. Unrelated requests are blocked with `422`.

### Request a refund

```bash
curl -i http://localhost:3000/ai/customer-support \
  -H 'Content-Type: application/json' \
  -d '{"prompt":"Please refund order ORD-1001."}'
```

Expected: `202 Accepted` with an `approvalId` and the pending action. The refund has not yet been executed.

### Approve the refund

Generate a 15-minute JWT for the seeded active reviewer Alice and copy the approval ID from the previous response:

```bash
TOKEN=$(npm run --silent auth:token -- 11111111-1111-4111-8111-111111111111)
APPROVAL_ID="your_approval_id"

curl -i "http://localhost:3000/ai/approvals/$APPROVAL_ID" \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"approved":true}'
```

Expected: `200 OK` with the manager’s validated response and a recorded simulated refund. Use `{"approved":false}` instead to reject a fresh pending request. Reusing an approval ID returns `404`; missing or invalid tokens return `401`, and unauthorized reviewers receive `403`.

A blocked manager response returns `500` without exposing the rejected answer. **This does not undo a refund that has already been recorded.** Check the order and refund records before retrying.

## Useful commands

| Command             | Description                                                                      |
| ------------------- | -------------------------------------------------------------------------------- |
| `npm run typecheck` | Check TypeScript types                                                           |
| `npm run build`     | Generate Prisma Client and compile the application                               |
| `npm start`         | Run the compiled application                                                     |
| `npm run db:studio` | Inspect database records in Prisma Studio                                        |
| `npm run db:reset`  | Reset the development database and restore seed data **(deletes existing data)** |

## Development notes

This is a learning project using fictional orders and simulated refunds, not a real payment integration. The token-generation script is for trusted local development only. Customer authentication and order ownership checks are not implemented.
