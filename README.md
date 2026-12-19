# Fog Mode

**Railway Connection Risk Intelligence & Visual Disruption Simulator**

Built for **Winter Hacks – Bharat Builds Tour** (WeMakeDevs × AWS Builder Center).

Fog Mode helps railway passengers travelling on multi-leg itineraries identify and assess connection risks during winter fog disruptions—whether they hold a reserved 10-digit PNR, an unreserved general ticket, or a manually planned schedule.

---

## 1. Problem Statement

Winter fog across northern and eastern India frequently delays trains by 15–120+ minutes. Passengers travelling across multiple trains face hidden connection risks:

- **Example:** Patna → Prayagraj (scheduled arrival `10:30`) connecting to Prayagraj → New Delhi (scheduled departure `11:00`) with a `10 min` platform transfer buffer.
- Scheduled gap is `30 min`, leaving `20 min` of usable margin.
- A `+15 min` fog delay reduces the remaining margin to `5 min` (**HIGH RISK**); a `+25 min` delay pushes it to `-5 min` (**CRITICAL** — missed connection).

Existing railway websites show raw train delays in isolation, leaving passengers to manually calculate transfer margins and backup options.

---

## 2. Solution Overview

Fog Mode transforms multi-train schedules, live/simulated delays, and platform transfer buffers into clear, actionable insights:

1. **Unified Create Journey Workflow (`/journeys/new`)**: Combine legs from **10-digit PNR lookup** (with explicit consent and PII stripping), **General Ticket train search** (no PNR required), and **Manual/Demo entry** in one itinerary.
2. **Pure Connection Risk Engine**: Deterministic TypeScript math calculates scheduled gap, remaining margin, maximum tolerable delay, risk score (`5–100`), risk level (`SAFE`, `MODERATE`, `HIGH`, `CRITICAL`), and human-readable recommendations.
3. **Interactive Railway Network & Visual Simulation (`/simulator` & `/journeys/[id]`)**: Multi-route SVG railway network with animated train markers, clickable train info cards, expandable connection bridges, fog-intensity controls, 8 disruption presets, and Before/After comparison.
4. **Live Train Tracking & Alternative Connections**: User-initiated Loko API (`https://lokox.devh.in`) integration for train search, station autocomplete, schedules, live running status, and live alternative trains between connecting stations.
5. **Operations Dashboard & Delay Reporting (`/dashboard`, `/journeys`, `/reports`)**: KPI summaries, risk distribution bar, risk-transition alerts, and honest manual delay reporting with clear confidence labels.

---

## 3. Key Features

- **Reserved & General Ticket Support**: Works with or without a PNR; never stores raw PNRs or passenger PII (names, age, gender, berth).
- **Multi-Leg Connection Validation**: Enforces station-chain continuity, chronological order, overnight `+1d` rollovers, and non-negative delays/buffers.
- **Animated Railway Network (`RailwayNetworkVisualization`)**: Multi-route SVG map with shared interchange junctions, Play/Pause/Reset, `1x`/`2x`/`5x` playback, and `prefers-reduced-motion` support.
- **Visual Fog & Disruption Simulator (`RailwaySimulationCanvas`)**: Controls for fog intensity (`Clear` → `Extreme`), per-train delay overrides, transfer buffer, stoppage duration, route disruption, and connection cancellation.
- **Live Alternative Route Search**: On-demand `/api/v1/search/route` lookup evaluating alternative trains through the same Connection Risk Engine.
- **In-App Risk-Transition Notifications**: Alerts only on risk escalation or recovery, suppressing duplicate unchanged states.
- **Local-First Mode + Deployed AWS Serverless Backend**: Works completely offline/locally via `localStorage`, and can use the deployed AWS backend when `NEXT_PUBLIC_API_BASE_URL` is configured.

---

## 4. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js `16.5.3` (App Router, Cache Components, Turbopack), React `19.3.1`, TypeScript (strict), Tailwind CSS `v4`, `lucide-react` |
| **Core Logic & Testing** | Pure TypeScript modules + Node.js native test runner (`node --test`) |
| **Live Railway Data (Client-Initiated)** | Loko Public API (`https://lokox.devh.in`) |
| **AWS Backend (Deployed & Verified)** | AWS Lambda (Node.js 22.x), Amazon API Gateway HTTP API, Amazon DynamoDB, AWS SAM (`template.yaml`), AWS SDK for JavaScript v3 |
| **Optional Extensions (Code Adapters Included)** | Amazon EventBridge scheduled check & Amazon SNS publisher (not provisioned in `template.yaml`) |

---

## 5. Architecture

```mermaid
flowchart LR
  User["Passenger Browser (Next.js App Router)"] --> UnifiedUI["Create Journey / Dashboard / Simulator / Details"]
  UnifiedUI --> RiskEngine["Pure Connection Risk Engine (TypeScript)"]
  UnifiedUI --> LocalStore["Local Storage Mode (Default when NEXT_PUBLIC_API_BASE_URL is empty)"]
  UnifiedUI --> Loko["Loko Public API (User-Initiated Only)"]
  UnifiedUI -. "AWS Mode (When NEXT_PUBLIC_API_BASE_URL is set)" .-> APIGW["Amazon API Gateway HTTP API (SAM Template)"]
  APIGW --> Lambda["AWS Lambda Entrypoint (Shared Validators & Risk Engine)"]
  Lambda --> DDB["Amazon DynamoDB (Journeys & DelayReports Tables)"]
  EB["Optional Future Extension: EventBridge + SNS"] -. "Not in template.yaml" .-> DDB
```

---

## 6. Screenshots & Visual Showcase

### Application Overview

![Landing Page](./public/fog_mode_screen_01_annotated.png)
*Landing page introducing Fog Mode with quick entry points for PNR import, PNR-free train search, delay simulation, and a live Patna → Prayagraj → Delhi connection-risk preview.*

![Operations Dashboard](./public/fog_mode_screen_02_annotated.png)
*Operations Dashboard displaying saved journey KPIs, safe/at-risk/critical counts, risk distribution bar, and recent delay reports.*

### Journey Planning

![Unified Create Journey](./public/fog_mode_screen_03_annotated.png)
*Unified Create Journey workspace capturing journey name, travel date, starting station, and final destination in one flow.*

![PNR, Train Search and Manual Entry](./public/fog_mode_screen_04_annotated.png)
*Inline leg builder supporting 10-digit PNR import, train search without a PNR, and manual entry, paired with added train cards and connection risk badges.*

### Visual Intelligence

![Interactive Railway Network](./public/fog_mode_screen_05_annotated.png)
*Interactive multi-route SVG railway network showing shared interchange junctions (Prayagraj, Kanpur), animated train markers, and route status legend.*

![Fog Disruption Simulator and Before vs After Comparison](./public/fog_mode_screen_06_annotated.png)
*Visual Fog Disruption Simulator with fog-intensity presets, per-train delay overrides, Before vs After margin comparison, deterministic insights, and recommended backup route.*

### Delay Reporting

![Manual Delay Reporting](./public/fog_mode_screen_07_annotated.png)
*Manual Delay Reporting interface for logging passenger or demonstration delay updates with explicit unverified source and confidence labels.*

---

## 7. Folder Structure

```text
fog-mode/
├── public/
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
├── template.yaml
├── tsconfig.json
└── README.md
```

---

## 8. Local Installation & Setup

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

Open `http://localhost:3000`. When `NEXT_PUBLIC_API_BASE_URL` is empty, Fog Mode runs in `localStorage` mode with zero AWS credentials required.

### Production Build & Start

```bash
npm run build
npm run start
```

---

## 9. AWS Backend Architecture, Deployment & Cost Control (₹0 Policy)

> **Current Status:** The AWS backend is **successfully deployed and verified** in `ap-south-1`. The deployed stack is `fog-mode`. API Gateway successfully invokes the Lambda backend, and the Lambda backend reads and writes journey data in DynamoDB. The deployed API base URL is `https://5z8g8494s2.execute-api.ap-south-1.amazonaws.com`.

- **CloudFormation stack:** `fog-mode`
- **AWS region:** `ap-south-1`
- **API Gateway base URL:** `https://5z8g8494s2.execute-api.ap-south-1.amazonaws.com`
- **DynamoDB tables:** `fog-mode-journeys` and `fog-mode-delay-reports`
- **Verification:** `GET /journeys` returned HTTP `200 OK` and successfully retrieved the saved journey record.

### Resources Defined in `template.yaml`

1. **`JourneysTable`** (`AWS::DynamoDB::Table`, `PAY_PER_REQUEST`, PK: `journeyId` `S`)
2. **`DelayReportsTable`** (`AWS::DynamoDB::Table`, `PAY_PER_REQUEST`, PK: `trainNumber` `S`, SK: `reportedAt` `S`)
3. **`FogModeHttpApi`** (`AWS::Serverless::HttpApi` with CORS for `GET, POST, PUT, DELETE, OPTIONS`)
4. **`FogModeApiFunction`** (`AWS::Serverless::Function`, Node.js 22.x, 256 MB, `esbuild` bundle of `src/infrastructure/aws/lambda/entrypoint.ts`, least-privilege `DynamoDBCrudPolicy` scoped strictly to `JourneysTable` and `DelayReportsTable`)

No EC2, NAT Gateway, RDS, or always-on servers are used. Live Loko API lookups remain strictly user-initiated from the browser (no EventBridge background polling of public APIs).

### Optional Extension Adapters (Not Provisioned in `template.yaml`)

- `src/infrastructure/aws/notifications/scheduledCheckHandler.ts` includes optional EventBridge scheduled-check and Amazon SNS publisher adapters for evaluating **saved DynamoDB journeys only**, if added later after confirming cost/credit eligibility.

### Deployment Commands (AWS SAM CLI)

Prerequisites for SAM build/deploy: AWS SAM CLI and `esbuild`.

```bash
sam validate --template-file template.yaml
sam build --template-file template.yaml
sam deploy --guided --stack-name fog-mode --capabilities CAPABILITY_NAMED_IAM CAPABILITY_AUTO_EXPAND
```

After deployment, set the deployed API base URL in `.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=https://5z8g8494s2.execute-api.ap-south-1.amazonaws.com
```

When `NEXT_PUBLIC_API_BASE_URL` is set, the frontend switches to AWS mode and surfaces API errors explicitly with retry instead of silently falling back to `localStorage`.

### Billing & Cleanup Considerations

- **AWS Lambda**: Free Tier includes 1M requests and 400,000 GB-seconds/month.
- **Amazon DynamoDB (`PAY_PER_REQUEST`)**: Zero idle cost; Free Tier covers 25 GB storage under standard AWS Free Tier terms.
- **Amazon API Gateway HTTP API**: Pay-per-request (Free Tier covers 1M HTTP API calls/month for the first 12 months).
- Verify AWS Billing & Cost Management and credit eligibility before deploying. Clean up all provisioned resources after demoing:

```bash
sam delete --stack-name fog-mode --region ap-south-1
```

---

## 10. Environment Variables

Defined in `.env.example`:

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_APP_NAME` | `Fog Mode` | Display name in navbar, metadata, and footer |
| `NEXT_PUBLIC_API_BASE_URL` | *(empty)* | API Gateway HTTP API URL; empty runs in `localStorage` mode |
| `NEXT_PUBLIC_LOKO_API_BASE_URL` | `https://lokox.devh.in` | Public Loko API base URL for user-initiated lookups |
| `DATA_PROVIDER` | `demo` | Default train data provider mode (`demo` or `manual`) |
| `STORAGE_PROVIDER` | `local` | Persistence mode (`local` or `dynamodb`) |
| `AWS_REGION` | *(empty)* | AWS region when deploying DynamoDB/Lambda |
| `DYNAMODB_JOURNEYS_TABLE` | *(empty)* | DynamoDB table name (partition key: `journeyId`) |
| `DYNAMODB_REPORTS_TABLE` | *(empty)* | DynamoDB table name (PK: `trainNumber`, SK: `reportedAt`) |

Never commit `.env.local`, AWS access keys, or secrets.

---

## 11. API Documentation

Implemented in `src/infrastructure/aws/lambda/handlers.ts` and consumed via `src/lib/api/fogModeApiClient.ts`:

| Method | Endpoint | Description | Status Codes |
|---|---|---|---|
| `GET` | `/api/health` | Next.js local health check | `200` |
| `POST` | `/journeys` | Validate and save a multi-leg journey with risk summary | `201`, `400` |
| `GET` | `/journeys` | List saved journeys with evaluated connection risks | `200` |
| `GET` | `/journeys/{id}` | Retrieve a single journey and its risk evaluation | `200`, `404` |
| `PUT` | `/journeys/{id}` | Update and re-validate an existing journey | `200`, `400`, `404` |
| `DELETE` | `/journeys/{id}` | Delete a saved journey | `204`, `404` |
| `POST` | `/risk/calculate` | Calculate connection margin and risk from pure engine | `200`, `400` |
| `POST` | `/reports` | Submit a `MANUAL` or `DEMO` delay report | `201`, `400` |
| `GET` | `/reports/{trainNumber}` | Fetch delay reports for a train sorted newest first | `200` |

---

## 12. Testing & Verification Instructions

Run the local verification suite:

```bash
npm run test:unit
npx tsc --noEmit
npm run lint
npm run build
```

### Latest Local Verification Results

- **Unit tests (`npm run test:unit`)**: **37/37 passed across 9 suites** (`tests/unit/`):
  - `awsIntegration.test.ts` (3 tests): AWS SDK v3 DynamoDB adapter, Lambda entrypoint env validation, local vs AWS mode, AWS failure handling without silent fallback.
  - `connectionRiskEngine.test.ts` (13 tests): large/small/zero/negative margins, zero/large delays, overnight offsets, invalid times, missing/negative buffers, station mismatch, custom thresholds, single-leg journeys.
  - `dynamoAdapters.test.ts` (2 tests): DynamoDB repository CRUD and partition-key queries.
  - `lambdaHandlers.test.ts` (4 tests): CRUD lifecycle, CORS headers, validation errors, `VERIFIED_EXTERNAL` spoof blocking, sanitized `500` errors.
  - `lokoProvider.test.ts` (6 tests): Loko train/station/schedule/live-status/route normalization, PII stripping, freshness, `429` rate limit, offline handling.
  - `notifications.test.ts` (2 tests): escalation/recovery alerts, duplicate suppression, EventBridge → SNS adapter flow.
  - `railwaySimulation.test.ts` (3 tests): multi-route demo network, deterministic fog/delay propagation, saved-journey mapping.
  - `reportValidation.test.ts` (2 tests): valid/invalid delay reports.
  - `unifiedJourney.test.ts` (2 tests): mixed PNR + train search + manual legs, mismatch rejection.
- **TypeScript (`npx tsc --noEmit`)**: Passed (exit code `0`).
- **ESLint (`npm run lint`)**: Passed (**0 errors and 0 warnings**).
- **Next.js production build (`npm run build`)**: Passed (11 routes, 13/13 pages generated).
- **SAM build (`sam build --template-file template.yaml`)**: Passed locally.

---

## 13. Demo Video Outline (< 3 Minutes)

- **0:00–0:25**: Winter fog problem, passenger impact, and missed railway connections.
- **0:25–0:55**: Fog Mode overview and the three journey creation methods: PNR Import, General Ticket train search, and Manual/Demo entry.
- **0:55–1:30**: Demonstrate a multi-state journey: Nagar Untari (Jharkhand) → Ranchi → Patna (Bihar) → Varanasi (Uttar Pradesh) → New Delhi.
- **1:30–2:00**: Interactive Railway Network and connection risk analysis.
- **2:00–2:25**: Fog Disruption Simulator, delay overrides, Before/After comparison, and alternative connections.
- **2:25–2:45**: AWS architecture and proof of deployed API and DynamoDB persistence.
- **2:45–3:00**: PNR privacy approach, passenger impact, and closing message.

---

## 14. Limitations & Future Improvements

### Limitations

- **No Official Indian Railways API**: Live train status, schedules, and PNR lookups rely on the third-party Loko API (`https://lokox.devh.in`) and are labelled `Third-Party Live` (not official railway data).
- **PNR Lookup**: PNR lookup follows Loko's documented `/api/v1/pnr-details` schema and requires live verification with a real 10-digit PNR.
- **Risk Thresholds**: `SAFE` (`>= 20m`), `MODERATE` (`10–19m`), `HIGH` (`0–9m`), and `CRITICAL` (`< 0m`) are application-defined heuristics, not official railway safety standards.
- **No Auto-Polling**: Live status refreshes are strictly user-initiated to respect Loko's public rate limits and terms.
- **AWS Stack Status**: The SAM backend is deployed as the `fog-mode` stack in `ap-south-1`. The API has been verified with a successful `GET /journeys` response, and saved journey data is returned from DynamoDB.

### Future Improvements

- Direct integration with an authorized railway partner API for verified real-time feeds.
- Multi-leg route discovery combining connecting trains automatically across junctions.
- User authentication (Amazon Cognito) and cross-device sync via deployed API Gateway + DynamoDB.
- Opt-in notifications via Amazon EventBridge + Amazon SNS once deployed and cost-verified.
