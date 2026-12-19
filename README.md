# Fog Mode

**Railway Connection Risk Intelligence & Visual Disruption Simulator**

Built for **Winter Hacks – Bharat Builds Tour** (WeMakeDevs × AWS Builder Center).

Fog Mode helps railway passengers travelling on multi-leg itineraries avoid missed connections during winter fog disruptions—whether they hold a reserved 10-digit PNR, an unreserved general ticket, or a manually planned schedule.

---

## 1. Problem Statement

Winter fog across northern and eastern India frequently delays trains by 15–120+ minutes. Passengers travelling across multiple trains face hidden connection risks:

- **Example:** Patna → Prayagraj (scheduled arrival `10:30`) connecting to Prayagraj → New Delhi (scheduled departure `11:00`) with a `10 min` platform transfer buffer.
- Scheduled gap is `30 min`, leaving `20 min` of usable margin.
- A `+15 min` fog delay reduces the remaining margin to `5 min` (**HIGH RISK**); a `+25 min` delay pushes it to `-5 min` (**CRITICAL** — missed connection).

Existing railway websites show raw train delays in isolation, leaving passengers to manually calculate transfer margins and backup options.

---

## 2. Solution Overview

Fog Mode transforms multi-train schedules, live/simulated delays, and platform transfer buffers into:

1. **Unified Create Journey Workflow (`/journeys/new`)**: Combine legs from **10-digit PNR lookup** (with explicit consent & PII stripping), **General Ticket train search** (no PNR required), and **Manual/Demo entry** in a single itinerary.
2. **Pure Connection Risk Engine**: Deterministic TypeScript math calculates scheduled gap, remaining margin, maximum tolerable delay, risk score (`5–100`), risk level (`SAFE`, `MODERATE`, `HIGH`, `CRITICAL`), and human-readable recommendations.
3. **Interactive Railway Network Visualization & Visual Simulation (`/simulator` & `/journeys/[id]`)**: Multi-route SVG railway network with animated train markers, clickable train info cards, expandable connection bridges, fog-intensity controls, 8 disruption presets, and Before/After comparison.
4. **Live Train Tracking & Alternative Connections**: User-initiated Loko API (`lokox.devh.in`) integration for train search, station autocomplete, schedules, live status, and live alternative trains between connecting stations.
5. **Operations Dashboard & Reporting (`/dashboard`, `/journeys`, `/reports`)**: KPI summaries, risk distribution bar, risk-transition alerts, and honest manual delay reporting with clear confidence labels.

---

## 3. Features

- **Reserved & General Ticket Support**: Works with or without a PNR; never stores raw PNRs or passenger PII (names, age, gender, berth).
- **Multi-Leg Connection Validation**: Enforces station-chain continuity, chronological order, overnight `+1d` rollovers, and non-negative delays/buffers.
- **Animated Railway Network (`RailwayNetworkVisualization`)**: Multi-route SVG map with shared interchange junctions, Play/Pause/Reset, `1x`/`2x`/`5x` playback, and `prefers-reduced-motion` support.
- **Visual Fog & Disruption Simulator (`RailwaySimulationCanvas`)**: Controls for fog intensity (`Clear` → `Extreme`), per-train delay overrides, transfer buffer, stoppage duration, route disruption, and connection cancellation.
- **Live Alternative Route Search**: On-demand `/api/v1/search/route` lookup evaluating alternative trains through the same Connection Risk Engine.
- **In-App Risk-Transition Notifications**: Alerts only on risk escalation or recovery, suppressing duplicate unchanged states.
- **Zero-Cost Local Mode + AWS-Ready Backend**: Runs completely locally via `localStorage` and ships with framework-free AWS Lambda, API Gateway, DynamoDB, EventBridge, and SNS handlers.

---

## 4. Technology Stack

- **Frontend**: Next.js `16.5.3` (App Router, Cache Components, Turbopack), React `19.3.1`, TypeScript (strict), Tailwind CSS `v4`, `lucide-react`
- **Core Logic & Testing**: Pure TypeScript modules + Node.js native test runner (`node --test`)
- **Live Railway Data (Client-Initiated)**: Loko Public API (`https://lokox.devh.in`)
- **AWS Backend Architecture**: AWS Lambda, Amazon API Gateway, Amazon DynamoDB, Amazon EventBridge, Amazon SNS

---

## 5. Architecture

```mermaid
flowchart LR
  User["Passenger Browser (Next.js App Router)"] --> UnifiedUI["Create Journey / Dashboard / Simulator / Details"]
  UnifiedUI --> RiskEngine["Pure Connection Risk Engine (TypeScript)"]
  UnifiedUI --> LocalStore["Local Storage Adapters (Journeys, Reports, Alerts)"]
  UnifiedUI --> Loko["Loko Public API (User-Initiated Only)"]
  UnifiedUI -. "Optional NEXT_PUBLIC_API_BASE_URL" .-> APIGW["Amazon API Gateway"]
  APIGW --> Lambda["AWS Lambda Handlers (Shared Validators & Risk Engine)"]
  Lambda --> DDB["Amazon DynamoDB (Journeys & DelayReports)"]
  EB["Amazon EventBridge (Scheduled Saved-Journey Check)"] --> CheckLambda["Scheduled Check Lambda"]
  CheckLambda --> DDB
  CheckLambda --> RiskEngine
  CheckLambda -. "Optional" .-> SNS["Amazon SNS"]
```

---

## 6. Folder Structure

```text
fog-mode/
├── src/
│   ├── app/
│   │   ├── api/health/route.ts
│   │   ├── dashboard/page.tsx
│   │   ├── journeys/
│   │   │   ├── page.tsx
│   │   │   ├── new/page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── reports/page.tsx
│   │   ├── simulator/page.tsx
│   │   ├── track/
│   │   │   ├── page.tsx
│   │   │   └── live/page.tsx
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── dashboard/
│   │   ├── journey/
│   │   ├── landing/
│   │   ├── layout/
│   │   ├── notifications/
│   │   ├── railway-network/
│   │   └── shared/
│   ├── data/demo/
│   ├── features/
│   │   ├── journeys/
│   │   ├── notifications/
│   │   ├── reports/
│   │   ├── risk-engine/
│   │   ├── simulation/
│   │   ├── simulator/
│   │   └── tracking/
│   ├── infrastructure/
│   │   ├── adapters/
│   │   └── aws/
│   │       ├── dynamodb/
│   │       ├── lambda/
│   │       └── notifications/
│   ├── lib/
│   │   ├── api/
│   │   ├── config/
│   │   ├── storage/
│   │   └── utils/
│   └── types/
├── tests/
│   ├── run-unit.mjs
│   └── unit/
├── .env.example
├── next.config.ts
├── package.json
├── tsconfig.json
└── README.md
```

---

## 7. Local Setup

### Prerequisites

- Node.js `>= 20` (tested on `v22.13.1`)
- npm

### Installation & Development

```bash
git clone <your-repo-url>
cd fog-mode
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

### Production Build & Start

```bash
npm run build
npm run start
```

---

## 8. Environment Variables

Defined in `.env.example`:

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_APP_NAME` | `Fog Mode` | Display name in navbar, metadata, and footer |
| `NEXT_PUBLIC_API_BASE_URL` | *(empty)* | Optional API Gateway base URL; empty runs in local mode |
| `NEXT_PUBLIC_LOKO_API_BASE_URL` | `https://lokox.devh.in` | Public Loko API base URL for user-initiated lookups |
| `DATA_PROVIDER` | `demo` | Default train data provider mode (`demo` or `manual`) |
| `STORAGE_PROVIDER` | `local` | Persistence mode (`local` or `dynamodb`) |
| `AWS_REGION` | *(empty)* | AWS region when deploying DynamoDB/Lambda |
| `DYNAMODB_JOURNEYS_TABLE` | *(empty)* | DynamoDB table name (partition key: `journeyId`) |
| `DYNAMODB_REPORTS_TABLE` | *(empty)* | DynamoDB table name (PK: `trainNumber`, SK: `reportedAt`) |

Never commit `.env.local` or AWS credentials.

---

## 9. AWS Setup, SAM Deployment & Cost Control (₹0 Policy)

Fog Mode runs completely locally when `NEXT_PUBLIC_API_BASE_URL` is empty. When you are ready to deploy the serverless backend to AWS:

### AWS Resources Defined in `template.yaml`

1. **`JourneysTable`** (`AWS::DynamoDB::Table`, `PAY_PER_REQUEST`, PK: `journeyId` `S`)
2. **`DelayReportsTable`** (`AWS::DynamoDB::Table`, `PAY_PER_REQUEST`, PK: `trainNumber` `S`, SK: `reportedAt` `S`)
3. **`FogModeHttpApi`** (`AWS::Serverless::HttpApi` with CORS configured for `GET, POST, PUT, DELETE, OPTIONS`)
4. **`FogModeApiFunction`** (`AWS::Serverless::Function`, Node.js 22.x, 256 MB, `esbuild` bundle of `src/infrastructure/aws/lambda/entrypoint.ts`, least-privilege `DynamoDBCrudPolicy` scoped strictly to the two tables)

No EC2, NAT Gateway, RDS, or always-on servers are used. Live Loko API lookups stay strictly user-initiated from the browser (no EventBridge polling).

### Exact Deployment Commands (AWS SAM CLI)

```bash
sam validate --template-file template.yaml
sam build --template-file template.yaml
sam deploy --guided --stack-name fog-mode-backend --capabilities CAPABILITY_IAM
```

After `sam deploy` completes, copy the `ApiBaseUrl` output into `.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=https://<api-id>.execute-api.<region>.amazonaws.com
```

### Billing & Cleanup Considerations

- **AWS Lambda**: Free Tier includes 1M requests and 400,000 GB-seconds/month.
- **Amazon DynamoDB (`PAY_PER_REQUEST`)**: Zero idle cost; Free Tier covers 25 GB storage (under standard AWS Free Tier terms).
- **Amazon API Gateway HTTP API**: Pay-per-request (Free Tier covers 1M HTTP API calls/month for the first 12 months).
- Verify your AWS Billing & Cost Management dashboard and credit eligibility before deploying. To tear down all stack resources after demoing:

```bash
sam delete --stack-name fog-mode-backend
```

---

## 10. API Documentation

Implemented in `src/infrastructure/aws/lambda/handlers.ts` and consumed via `src/lib/api/fogModeApiClient.ts`:

| Method | Endpoint | Description | Status Codes |
|---|---|---|---|
| `GET` | `/api/health` | Next.js local health check | `200` |
| `POST` | `/journeys` | Validate & save a multi-leg journey with risk summary | `201`, `400` |
| `GET` | `/journeys` | List saved journeys with evaluated connection risks | `200` |
| `GET` | `/journeys/{id}` | Retrieve a single journey and its risk evaluation | `200`, `404` |
| `PUT` | `/journeys/{id}` | Update and re-validate an existing journey | `200`, `400`, `404` |
| `DELETE` | `/journeys/{id}` | Delete a saved journey | `204`, `404` |
| `POST` | `/risk/calculate` | Calculate connection margin & risk from pure engine | `200`, `400` |
| `POST` | `/reports` | Submit a `MANUAL` or `DEMO` delay report | `201`, `400` |
| `GET` | `/reports/{trainNumber}` | Fetch delay reports for a train sorted newest first | `200` |

---

## 11. Testing Instructions

Run the full verification suite:

```bash
npm run test:unit
npx next typegen && npx tsc --noEmit
npm run lint
```

Current unit test coverage (`34` tests across `8` suites in `tests/unit/`):

- `connectionRiskEngine.test.ts` (13 tests): large/small/zero/negative margins, zero/large delays, overnight offsets, invalid times, missing/negative buffers, station mismatch, custom thresholds, single-leg journeys.
- `lokoProvider.test.ts` (6 tests): Loko train/station/schedule/live-status/route normalization, PII stripping, freshness, `429` rate limit, offline handling.
- `lambdaHandlers.test.ts` (4 tests): CRUD lifecycle, CORS headers, validation errors, `VERIFIED_EXTERNAL` spoof blocking, sanitized `500` errors.
- `dynamoAdapters.test.ts` (2 tests): DynamoDB repository CRUD and partition-key queries.
- `notifications.test.ts` (2 tests): escalation/recovery alerts, duplicate suppression, EventBridge → SNS flow.
- `reportValidation.test.ts` (2 tests): valid/invalid delay reports.
- `unifiedJourney.test.ts` (2 tests): mixed PNR + train search + manual legs, mismatch rejection.
- `railwaySimulation.test.ts` (3 tests): multi-route demo network, deterministic fog/delay propagation, saved-journey mapping.

---

## 12. Screenshots

Add screenshots of the Landing Page, Create Journey (`/journeys/new`), Visual Simulator (`/simulator`), and Journey Details Network View (`/journeys/[id]`) before hackathon submission.

---

## 13. Demo Video Outline (< 3 Minutes)

- **0:00–0:20**: Winter fog missed-connection problem (Patna → Prayagraj → Delhi example).
- **0:20–0:45**: Fog Mode overview & unified Create Journey (PNR, General Ticket search, Manual).
- **0:45–1:40**: Live interactive Railway Network, Delay Simulator fog presets, Before/After comparison, and live alternative connections.
- **1:40–2:25**: AWS architecture (Lambda, API Gateway, DynamoDB repositories, EventBridge/SNS risk-transition handler).
- **2:25–2:55**: Privacy guarantees (zero raw PNR storage) & impact summary.

---

## 14. Limitations

- **No Official Indian Railways API**: Live train status, schedules, and PNR lookups rely on the third-party Loko API (`lokox.devh.in`) and are labelled `Third-Party Live` (not official railway data).
- **PNR Payload**: PNR lookup follows Loko's documented `/api/v1/pnr-details` schema and requires live verification with a real 10-digit PNR.
- **Risk Thresholds**: `SAFE` (`>= 20m`), `MODERATE` (`10–19m`), `HIGH` (`0–9m`), and `CRITICAL` (`< 0m`) are application-defined heuristics, not official railway safety standards.
- **No Auto-Polling**: Live status refreshes are strictly user-initiated to respect Loko's public rate limits and terms.

---

## 15. Future Improvements

- Direct integration with an authorized railway partner API for verified real-time feeds.
- Multi-leg route discovery combining connecting trains automatically across junctions.
- User authentication (Amazon Cognito) and cross-device sync via deployed API Gateway + DynamoDB.
- Opt-in SMS/email alerts via Amazon SNS once cost eligibility is configured.
