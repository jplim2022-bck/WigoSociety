# WIGO SOCIETY — Official Car Club Membership & Emergency Information System

Official digital membership platform for **WIGO SOCIETY**, a Toyota Wigo owners and enthusiasts club.

## Tech Stack
- **Frontend:** React.js, Vite, Tailwind CSS, React Router, Lucide Icons, `qrcode.react`
- **Backend:** Node.js, Express.js, Mongoose, JWT, `bcryptjs`, `qrcode`, `express-validator`
- **Database:** MongoDB (`members`, `emergency_contacts`, `admins`, `events`, `announcements`, `counters`) with automatic embedded `mongodb-memory-server` fallback if no local `mongod` is running.

## Quick Start
```bash
npm install
npm install --prefix server
npm install --prefix client
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5001`

## Demo Accounts (Seeded Automatically)
| Role | Email | Password |
| --- | --- | --- |
| Super Admin | `superadmin@wigosociety.ph` | `WigoAdmin2026!` |
| Safety Officer | `officer@wigosociety.ph` | `WigoOfficer2026!` |
| Member (`WS-0001`) | `juan.delacruz@wigosociety.ph` | `WigoMember2026!` |

## Key Features
- **Unique Control Number System (`WS-0001`, `WS-0002`, ...):** Atomic counter ensures numbers are permanently assigned and never reused even if a member is deactivated or deleted.
- **Digital Member ID & Physical Sticker Badge:** Synchronized `WS-XXXX` Control Number and QR verification link (`/verify/:controlNumber`).
- **Public QR Verification:** Displays member name, Control Number, vehicle, and membership validity while strictly hiding private home addresses and emergency contacts.
- **Emergency Information System:** Restricted to `OFFICER` and `SUPER_ADMIN` roles.
- **Philippine Data Privacy Act (RA 10173):** Explicit consent required during registration.

