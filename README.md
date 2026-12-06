# Sahulat — Everyday Services, Made Easy

**FemHack 2026 Full-Stack MERN Platform**  
Sahulat is a responsive Pakistani super app for booking and managing everyday services across Karachi—covering Home Services (AC Repair, Electrician, Plumber, Deep Cleaning, Carpenter, Pest Control, Appliance Repair), Healthcare (GP Consultation, Lab Tests, Physiotherapy, Dental), Education (Home Math Tutor, Quran Tutor, Coding Classes), Beauty Services, and Bills & Top-ups—with PKR pricing, English/Urdu RTL switching, JWT + RBAC security, real-time Socket.IO updates, simulated Sahulat Wallet with idempotent payments, and Sahulat Helper AI.

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend (React + Vite + Tailwind CSS)"]
        UI["Customer / Provider / Admin Portals\n(EN / UR RTL + Recharts + QR Receipts)"]
        AX["Axios HTTP Client (JWT Bearer)"]
        SC["Socket.IO Client (JWT Handshake)"]
    end

    subgraph Server["Backend (Node.js + Express 5)"]
        API["REST API Routes\n(Auth, Services, Providers, Bookings,\nWallet, Payments, Admin, Assistant)"]
        MW["Security & RBAC Middleware\n(JWT Verify, Role Guard, Ownership Checks,\nMulter Validation, Error Handler)"]
        SIO["Socket.IO Server\n(Authorized user & booking rooms)"]
        AI["Sahulat Helper Service\n(Gemini API + Policy FAQ Grounding)"]
    end

    subgraph Data["Persistence & Storage"]
        MDB[("MongoDB Atlas\n(13 Mongoose Collections\n+ Atomic Wallet Transactions)")]
        PRIV["Private Document Storage\n(backend/uploads/documents or\nAuthenticated Cloudinary)"]
    end

    UI --> AX --> MW --> API --> MDB
    UI --> SC <--> SIO
    API --> SIO
    API --> AI
    API --> PRIV
```

---

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router DOM, Axios, React Hook Form, Lucide React, Recharts, Socket.IO Client, `qrcode.react`, `react-hot-toast`
- **Backend:** Node.js (ESM), Express 5, MongoDB with Mongoose 9, `jsonwebtoken`, `bcryptjs`, `express-validator`, Socket.IO, Multer, Cloudinary (when credentials are provided), `@google/genai`, `csv-parse`

---

## Project Structure

```text
Hackathon-name/
├── backend/
│   ├── config/          # MongoDB connection (db.js) & Multer upload rules (upload.js)
│   ├── controllers/     # Auth, Services, Providers, Bookings, Wallet, Payments, Admin, Assistant, Notifications
│   ├── middleware/      # JWT protect, RBAC authorize, express-validator, centralized error handler
│   ├── models/          # 13 Mongoose schemas (including immutable BookingHistory & atomic Counter)
│   ├── routes/          # Express route definitions
│   ├── seed/            # clean Sahulat Data Pack + seedData.js + verifyAcceptance.js
│   ├── services/        # Notification emitter & private document storage service
│   ├── sockets/         # JWT-authenticated Socket.IO room manager
│   ├── uploads/         # Private local document storage (never publicly mounted)
│   ├── utils/           # JWT token helpers
│   ├── .env.example
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/  # ServiceCard, NotificationBell, SahulatHelperWidget, ProtectedRoute, StatusBadge
│   │   ├── context/     # AuthContext, LanguageContext (EN/UR RTL), NotificationContext
│   │   ├── layouts/     # PublicLayout, DashboardLayout
│   │   ├── pages/       # Public, Customer, Provider, Admin, and Shared pages
│   │   ├── services/    # Axios client & Socket.IO client
│   │   └── utils/       # Constants, PKR formatter, i18n dictionary
│   └── package.json
├── .env.example
├── Sahulat_Postman_Collection.json
└── README.md
```

---

## Setup & Installation

### 1. Environment Variables
Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`, then fill in your credentials:

```env
# backend/.env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=<your-mongodb-connection-string>
JWT_SECRET=<your-long-random-secret>
ADMIN_INVITE_CODE=SAHULAT-ADMIN-2026
GEMINI_API_KEY=<optional-gemini-api-key>
CLOUDINARY_CLOUD_NAME=<optional>
CLOUDINARY_API_KEY=<optional>
CLOUDINARY_API_SECRET=<optional>
```

```env
# frontend/.env
VITE_API_URL=https://hackathon-taupe-mu-97.vercel.app/
```

### 2. Install Dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 3. Seed the Database (Sahulat Data Pack + Demo Accounts)
```bash
cd backend
npm run seed
```
This imports the clean Sahulat Data Pack (`19` services, `182` providers, `1,200` customers, `8,076` bookings, `5,088` payments, `2,274` reviews, `3,190` availability slots) and creates development demo accounts.

### 4. Run Backend & Frontend

```bash
# Terminal 1 — Backend (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd frontend
npm run dev
```

---

## Development-Only Seeded Demo Credentials

| Role | Email | Password | Notes |
|---|---|---|---|
| **Customer** | `customer@sahulat.pk` | `Customer@123` | Linked to `C00001` with Rs. 15,000 simulated wallet & live `SH-2026-*` bookings |
| **Verified Provider** | `provider@sahulat.pk` | `Provider@123` | Linked to `P0001` (Mahnoor Javed — Verified Deep Cleaning) |
| **Pending Provider** | `pending.provider@sahulat.pk` | `Provider@123` | Linked to `P0008` (Sana Raza — Unverified / Pending review) |
| **Admin** | `admin@sahulat.pk` | `Admin@123` | Full analytics, provider verification & platform audit access |

*(To register a new Admin account via `/register-admin`, supply the `ADMIN_INVITE_CODE` configured in `backend/.env`.)*

---

## Key Security Highlights

- **Password Hashing:** `bcryptjs` pre-save hooks on `User`.
- **JWT & RBAC:** Every protected API route verifies the Bearer JWT and enforces server-side roles (`customer`, `provider`, `admin`). Frontend-supplied roles are ignored on registration.
- **Ownership Enforcement:** Bookings, receipts, wallet operations, and provider updates verify ownership (`403 Forbidden` on unauthorized access).
- **Private Document Protection:** Multer validates MIME types (`JPG`, `PNG`, `WEBP`, `PDF`) and file sizes (`<= 5 MB`). `uploads/` is never served statically; documents are streamed only through `/api/providers/:providerId/documents/:docId` after verifying admin or owning provider authorization.
- **Immutable Audit Trail:** `BookingHistory` blocks updates/deletes via Mongoose query hooks.
- **Idempotent Simulated Payments:** `/api/payments/pay` requires an `Idempotency-Key`, checks existing keys, and uses MongoDB transactions with conditional balance guards so retries never double-charge.

---

## AI Assistance Declaration

This project was developed with assistance from **Antigravity** (Google DeepMind AI coding assistant) for full-stack architecture, boilerplate acceleration, Mongoose schema design, API/UI implementation, and verification testing. All code, security boundaries, and dataset integrations were reviewed and verified against the Sahulat Data Pack and FemHack 2026 rubric.
