# EventBook — Full-Stack Event Ticket Booking System

A full-stack event discovery and ticket booking application built with **Node.js, Express, TypeScript, Prisma (SQLite), and React (Vite)** following strict **Test-Driven Development (TDD)** and clean Git commit discipline.

---

## Key Features

- **Event Catalog & Discovery:** Browse upcoming events with live keyword search (name, venue, event code) and category filtering.
- **Authentication & RBAC:** Secure JWT-based registration and login with role-based access control (`USER` and `ADMIN`).
- **Ticket Booking with Live Seat Tracking:** Authenticated users can reserve tickets with server-side seat validation and immediate UI seat-count updates.
- **My Bookings & Cancellation:** Users can view their booking history and cancel confirmed bookings, automatically restoring seats to the event.
- **Admin Panel:** Restricted to `ADMIN` accounts for publishing new events directly to the live catalog.

---

## Preview

![EventBook Live UI](D:\Internship\incubyte\PROJECTS\Event Ticket Booking\docs\screenshot.png)

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Node.js, Express, TypeScript, Prisma ORM, SQLite, JWT |
| **Frontend** | React, TypeScript, Vite, Vitest, React Testing Library |
| **API Integration** | RESTful `/api/*` endpoints proxied via Vite dev server |

---

## Project Structure

```text
Event Ticket Booking/
├── backend/
│   ├── prisma/          # Prisma schema, migrations, and seed script
│   └── src/
│       ├── routes/      # auth, event, and booking route handlers
│       ├── middleware/  # JWT authentication & Admin RBAC guards
│       └── app.ts       # Express application setup
└── frontend/
    └── src/
        ├── components/  # AuthModal, MyBookings, AdminPanel
        ├── App.tsx      # Main application shell & catalog view
        ├── App.css      # Responsive UI styles
        └── *.test.tsx   # Frontend TDD test suites (12 tests)
```

---

## API Reference

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API health check |
| `POST` | `/api/auth/register` | Public | Register a new user account |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT |
| `GET` | `/api/events` | Public | List events (supports `?search=` and `?category=`) |
| `GET` | `/api/events/:id` | Public | Fetch single event details |
| `POST` | `/api/events` | Admin | Create a new event |
| `PUT` | `/api/events/:id` | Admin | Update an existing event |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/bookings` | User / Admin | Book tickets for an event |
| `GET` | `/api/bookings/me` | User / Admin | Retrieve current user's bookings |
| `PATCH` | `/api/bookings/:id/cancel` | User / Admin | Cancel a confirmed booking and restore seats |

---

## Getting Started Locally

### Prerequisites
- **Node.js** (v18+ recommended) and **npm**

### 1. Setup & Run the Backend
```bash
cd backend
npm install
npx prisma migrate dev
npm run dev
```

### 2. Setup & Run the Frontend
Open a second terminal from the project root:
```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL printed in the terminal (default: `http://localhost:5173`).

---

## Running Tests & Production Build

### Backend Tests
```bash
cd backend
npm test
```

### Frontend Tests & TypeScript Build Verification
```bash
cd frontend
npm test
npm run build
```

---

## TDD & Git Workflow

This project was developed using incremental **Red → Green** TDD cycles across both backend and frontend:
1. **Red:** Write failing automated tests defining the next vertical slice and commit them.
2. **Green:** Implement the minimal code required to pass all tests and verify strict TypeScript compilation before committing.
3. **Verify:** Confirm backend and frontend test suites pass together and validate flows end-to-end in the browser.

---

## My AI Usage

- **Tools Used:** Gemini was used as an interactive TDD pair-programming assistant throughout backend and frontend development.
- **How AI Was Used:**
  - Structuring incremental Red → Green TDD cycles for backend endpoints and React components (Catalog/Search, Auth/Booking, My Bookings/Admin Panel).
  - Scaffolding Vitest + React Testing Library test suites, TypeScript React components, and responsive CSS.
  - Verifying Express route signatures against frontend `fetch()` calls before writing integration tests.
- **Reflection & Human Verification:**
  - Every step was validated locally using `npm test`, `npm run build`, and live browser smoke testing rather than trusting generated code blindly.
  - Running strict `tsc -b` caught implicit `any` tuple typing errors in test spies, and manual browser inspection caught a truncated `App.css` stylesheet—both were resolved and verified before committing.
  - All AI-assisted commits explicitly include the `Co-authored-by: Gemini <gemini@users.noreply.github.com>` trailer.