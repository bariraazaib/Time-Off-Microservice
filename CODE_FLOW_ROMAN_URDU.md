# 📚 Time-Off App — Complete Code Flow (Roman Urdu)

---

## 🏗️ System Overview — Teen Alag Cheezein Hain

```
FRONTEND (React)  ←→  BACKEND (NestJS)  ←→  MOCK HCM (Express)
Port: 5173              Port: 3000              Port: 4000
```

Yeh teen alag-alag servers hain jo ek saath chal rahe hain.

---

## 👥 Bob, Alice, Charlie ka Data Kahan Hai?

### 2 Jagah Hain:

### 1️⃣ Mock HCM — `mock-hcm/src/index.js`

Yeh **asli HCM system** (jaise Workday) ko represent karta hai.
Is file mein ek **in-memory JavaScript object** hai — koi database nahi, seedha RAM mein hai:

```js
const balances = {
  'emp-1_loc-US': { employeeId: 'emp-1', locationId: 'loc-US', balance: 15, name: 'Alice' },
  'emp-2_loc-EU': { employeeId: 'emp-2', locationId: 'loc-EU', balance: 25, name: 'Bob' },
  'emp-3_loc-US': { employeeId: 'emp-3', locationId: 'loc-US', balance: 5,  name: 'Charlie' }
};
```

> ⚠️ Yeh data server restart hone par reset ho jaata hai (memory mein hai)

---

### 2️⃣ ReadyOn Backend — SQLite Database

Backend ne yeh data **apni local copy** mein save kiya hua hai.
Database file ka naam hai: `backend/time-off.db` (SQLite file)

SQLite ek simple file-based database hai — MySQL ya PostgreSQL ki tarah nahi,
koi alag server nahi chahiye. Ek `.db` file mein sab kuch store hota hai.

---

## 📁 Har File Ka Kaam — Ek Ek Karke

```
time-off-workspace/
│
├── mock-hcm/                     👈 NAKLI HCM SERVER (Workday ka duplicate)
│   └── src/
│       └── index.js              👈 Express server — balances yahan hain
│
├── backend/                      👈 READYON KA MAIN SERVER
│   └── src/
│       ├── app.module.ts         👈 Database (SQLite) se connect karta hai
│       ├── main.ts               👈 Server start karta hai port 3000 par
│       └── time-off/
│           ├── time-off.module.ts         👈 Module — sab ko jodta hai
│           ├── time-off.controller.ts     👈 API endpoints (routes)
│           ├── time-off.service.ts        👈 ⭐ MAIN LOGIC — leave minus hoti hai yahan
│           ├── hcm.service.ts             👈 HCM server se baat karta hai
│           ├── dto/
│           │   └── create-time-off.dto.ts 👈 Validation — galat data na aaye
│           ├── entities/
│           │   ├── balance.entity.ts      👈 SQLite table: employee balances
│           │   └── time-off-request.entity.ts 👈 SQLite table: requests history
│           └── time-off.service.spec.ts   👈 Unit tests (Jest)
│
└── frontend/                     👈 UI — jo browser mein dikhta hai
    └── src/
        ├── App.jsx               👈 Poora UI yahan hai
        └── index.css             👈 Styling (pastel colors, glassmorphism)
```

---

## ⚙️ Leave Apply Karne Ka Pura Flow (Step by Step)

### Jab aap "Request Time Off" submit karte ho:

```
1. FRONTEND (App.jsx)
   └── POST http://localhost:3000/time-off/request
       { employeeId: "emp-1", locationId: "loc-US", days: 5 }
```

```
2. BACKEND CONTROLLER (time-off.controller.ts)
   └── request receive karta hai
   └── TimeOffService.requestTimeOff() ko call karta hai
```

```
3. MAIN LOGIC — TimeOffService (time-off.service.ts)

   Step A: Local check karo
   └── balance.entity (SQLite) mein dekho
   └── Agar balance < days → BadRequestException throw karo (wahan hi ruk jao)

   Step B: Request save karo (status = PENDING)
   └── time_off_requests table mein naya row banao

   Step C: HCM ko batao (real-time)
   └── HcmService.submitTimeOff() call karo

   Step D: HCM ka jawab dekho
   ├── ✅ HCM ne approve kiya → status = APPROVED, balance minus karo
   ├── ❌ HCM ne reject kiya (400 error) → status = REJECTED, reason save karo
   └── ⚠️ HCM down hai (network error) → status = PENDING rahe (baad mein retry)
```

```
4. HCM SERVICE (hcm.service.ts)
   └── POST http://localhost:4000/api/v1/time-off
   └── Mock HCM check karta hai balance
   └── Agar balance hai → minus karta hai → 200 OK return
   └── Agar balance nahi → 400 error return
```

```
5. BACKEND → FRONTEND ko response bhejta hai
   └── { id, status: "APPROVED", days: 5 }
```

```
6. FRONTEND (App.jsx)
   └── fetchDashboard() call karta hai (balance refresh)
   └── UI update ho jaata hai
```

---

## 🗄️ SQLite Tables — Kya Store Hota Hai

### `balances` table (balance.entity.ts)
| id | employeeId | locationId | balance |
|----|------------|------------|---------|
| 1  | emp-1      | loc-US     | 10      |
| 2  | emp-2      | loc-EU     | 25      |

Yeh ReadyOn ki **local copy** hai HCM ka data.

---

### `time_off_requests` table (time-off-request.entity.ts)
| id | employeeId | locationId | days | status   | rejectionReason | createdAt  |
|----|------------|------------|------|----------|-----------------|------------|
| 1  | emp-1      | loc-US     | 5    | APPROVED | null            | 2026-04-24 |
| 2  | emp-1      | loc-US     | 20   | REJECTED | Insufficient... | 2026-04-24 |

Yeh **request history** hai — jo UI mein "Request History" panel mein dikhti hai.

---

## 🔄 Batch Sync Kya Hai?

Kabhi kabhi HCM apni marzi se balances update karta hai 
(jaise work anniversary par 5 din bonus milte hain).

Agar HCM seedha ReadyOn ko notify kare:
```
HCM → POST http://localhost:3000/time-off/sync/batch
      { balances: [ {emp-1, loc-US, balance: 20}, ... ] }
```

Backend yeh receive karta hai aur apni SQLite table update kar deta hai.
Isse dono systems mein sync rehta hai.

---

## 🧪 Tests Kahan Hain?

`backend/src/time-off/time-off.service.spec.ts`

Yeh Jest tests hain jo check karte hain:
- ✅ Insufficient balance par `BadRequestException` aata hai
- ✅ HCM approve kare to status `APPROVED` ho
- ✅ HCM down ho to status `PENDING` rahe
- ✅ HCM reject kare to status `REJECTED` ho

```bash
# Tests run karne ke liye:
cd backend
npm run test
```

---

## 📊 Summary — Ek Line Mein Har Cheez

| Cheez | Kahan |
|-------|-------|
| Alice/Bob/Charlie ka initial data | `mock-hcm/src/index.js` (RAM) |
| ReadyOn ka local balance copy | `backend/time-off.db` (SQLite) |
| Leave minus karne ki logic | `time-off.service.ts` |
| HCM se baat karna | `hcm.service.ts` |
| API routes/endpoints | `time-off.controller.ts` |
| Database connection | `app.module.ts` |
| UI | `frontend/src/App.jsx` |
| Styling | `frontend/src/index.css` |
| Tests | `time-off.service.spec.ts` |
