# Time-Off Microservice

A production-ready Time-Off Management Microservice built with **NestJS**, **SQLite**, and **React (Vite)**. Designed to sync leave balances with an external Human Capital Management (HCM) system, while maintaining data integrity and resilience.

---

## 🏗️ Architecture Overview

```
┌─────────────────┐       REST API        ┌──────────────────────┐
│   Frontend UI   │ ◄──────────────────► │   ReadyOn Backend    │
│   React + Vite  │      port 3000       │   NestJS + SQLite    │
│   port 5173     │                       └──────────┬───────────┘
└─────────────────┘                                  │
                                                     │ HTTP (real-time)
                                                     ▼
                                          ┌──────────────────────┐
                                          │   Mock HCM Server    │
                                          │   Express.js         │
                                          │   port 4000          │
                                          └──────────────────────┘
```

### Key Design Decisions

| Decision | Choice | Reason |
|---|---|---|
| **Persistence** | SQLite (via TypeORM) | Zero-config, file-based, perfect for microservice scope |
| **Sync Strategy** | Eventual Consistency | HCM may be unavailable; PENDING → retry pattern is resilient |
| **Balance Validation** | Local cache + HCM real-time | Defensive: double-check even when local data exists |
| **Framework** | NestJS (TypeScript) | Structured, testable, decorator-driven architecture |
| **Mock HCM** | Standalone Express server | Realistic simulation of a third-party API |

---

## 📁 Project Structure

```
time-off-workspace/
├── backend/                    # NestJS Microservice (port 3000)
│   └── src/
│       ├── app.module.ts       # Root module — SQLite/TypeORM config
│       ├── main.ts             # Entry point — CORS + ValidationPipe
│       └── time-off/
│           ├── time-off.controller.ts      # REST API endpoints
│           ├── time-off.service.ts         # ⭐ Core business logic
│           ├── hcm.service.ts              # HCM HTTP client
│           ├── time-off.module.ts          # Module wiring
│           ├── dto/
│           │   └── create-time-off.dto.ts  # Input validation (class-validator)
│           ├── entities/
│           │   ├── balance.entity.ts        # SQLite: balances table
│           │   └── time-off-request.entity.ts # SQLite: requests table
│           └── time-off.service.spec.ts    # Jest unit tests
│
├── mock-hcm/                   # Mock HCM Server — simulates Workday/SAP (port 4000)
│   └── src/
│       └── index.js            # Express server with balance logic
│
├── frontend/                   # React + Vite UI (port 5173)
│   └── src/
│       ├── App.jsx             # Main UI component
│       └── index.css           # Pastel / glassmorphism styles
│
├── CODE_FLOW_ROMAN_URDU.md     # System flow explanation
└── package.json                # npm workspaces root
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18 or v20 (recommended) — [Download](https://nodejs.org/)
- **npm** v9+
- **Git**

> ⚠️ Node.js v24 has a known incompatibility with Vite v8's `rolldown` native bindings. Use v18 or v20.

---

### 1. Clone the Repository

```bash
git clone https://github.com/bariraazaib/Time-Off-Microservice.git
cd Time-Off-Microservice
```

---

### 2. Install All Dependencies

```bash
npm install
```

This installs dependencies for all three packages (`backend`, `frontend`, `mock-hcm`) using npm workspaces.

Then install frontend deps separately:

```bash
cd frontend
npm install
cd ..
```

---

### 3. Start the Mock HCM Server

Open a **new terminal** and run:

```bash
cd mock-hcm
npm start
```

Expected output:
```
Mock HCM running on port 4000
```

---

### 4. Start the Backend (NestJS)

Open another **new terminal** and run:

```bash
cd backend
npm run start:dev
```

Expected output:
```
[NestApplication] Nest application successfully started
Mapped {/time-off/dashboard, GET} route
Mapped {/time-off/request, POST} route
Mapped {/time-off/sync/batch, POST} route
```

---

### 5. Start the Frontend

Open another **new terminal** and run:

```bash
cd frontend
npm run dev
```

Expected output:
```
VITE v5.x  ready in 2000 ms
➜  Local:   http://localhost:5173/
```

---

### 6. Open the App

Visit: **http://localhost:5173**

---

## 🧪 Running Tests

```bash
cd backend
npm run test
```

To see test coverage:

```bash
npm run test:cov
```

**Tests cover:**
- ✅ Insufficient local balance → `BadRequestException`
- ✅ HCM approves → status `APPROVED`, balance deducted
- ✅ HCM network failure → status stays `PENDING`
- ✅ HCM explicit rejection → status `REJECTED` with reason

---

## 🔌 API Reference

### Backend Endpoints (port 3000)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/time-off/dashboard?employeeId=X&locationId=Y` | Get balance + request history |
| `POST` | `/time-off/request` | Submit a time-off request |
| `POST` | `/time-off/sync/batch` | Receive batch balance update from HCM |
| `POST` | `/time-off/admin/retry-pending` | Retry PENDING requests against HCM |

#### POST `/time-off/request` Body:
```json
{
  "employeeId": "emp-1",
  "locationId": "loc-US",
  "days": 3
}
```

#### Response:
```json
{
  "id": 1,
  "employeeId": "emp-1",
  "locationId": "loc-US",
  "days": 3,
  "status": "APPROVED",
  "rejectionReason": null,
  "createdAt": "2026-04-24T14:00:00.000Z"
}
```

---

### Mock HCM Endpoints (port 4000)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v1/balances?employeeId=X&locationId=Y` | Real-time balance fetch |
| `POST` | `/api/v1/time-off` | Submit time-off to HCM |
| `POST` | `/api/admin/refresh` | Simulate work anniversary (+5 days to all) |
| `POST` | `/api/admin/trigger-batch-sync` | Push full corpus to ReadyOn |

---

## 🎯 Seed Data (Mock HCM)

| Employee | ID | Location | Initial Balance |
|----------|----|----------|-----------------|
| Alice | `emp-1` | `loc-US` | 15 days |
| Bob | `emp-2` | `loc-EU` | 25 days |
| Charlie | `emp-3` | `loc-US` | 5 days |

---

## 🔐 Security Considerations

- **Input Validation**: All API inputs validated via `class-validator` DTOs — no raw data reaches the service layer.
- **CORS**: Enabled with `app.enableCors()` — configure `origin` for production.
- **Whitelist**: `ValidationPipe({ whitelist: true })` strips unknown properties automatically.
- **Defensive Sync**: Even when HCM doesn't return explicit errors, local balance is pre-validated before any HCM call.
- **Error Isolation**: HCM failures don't crash the ReadyOn service — requests stay PENDING for retry.
- **No secrets in code**: HCM URL configurable via `HCM_URL` environment variable.

---

## 🔄 Sync Strategy

```
Employee Requests Leave
        │
        ▼
Local Balance Check (SQLite)
        │
        ├── FAIL → Reject immediately (400)
        │
        ▼
Save as PENDING
        │
        ▼
Call HCM Real-Time API
        │
        ├── 200 OK    → Mark APPROVED, deduct local balance
        ├── 400 Error → Mark REJECTED, save reason
        └── Network ↓ → Stay PENDING (cron/admin retry later)

HCM Batch Sync (any time)
        │
        ▼
POST /time-off/sync/batch
        │
        ▼
Overwrite local balances with HCM truth
```

---

## 🌸 UI Features

- Employee switcher (Alice / Bob / Charlie)
- Live balance display (fetched from backend → HCM on first load)
- Time-off request modal with day picker
- Request history with APPROVED / REJECTED / PENDING badges
- Pastel glassmorphism design with smooth transitions

---

## 📦 Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend Framework | NestJS (TypeScript) |
| Database | SQLite via TypeORM |
| HTTP Client | @nestjs/axios |
| Input Validation | class-validator, class-transformer |
| Mock HCM | Express.js |
| Frontend | React 18 + Vite 5 |
| Styling | Tailwind CSS v3 + Vanilla CSS |
| Testing | Jest + @nestjs/testing |

---

## 📄 License

MIT
