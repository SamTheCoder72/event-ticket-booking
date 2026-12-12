# Event Ticket Booking System

A full-stack Event Ticket Booking System built with strict Test-Driven Development (TDD) on the backend and a responsive React + Tailwind CSS interface on the frontend. Users can browse upcoming events, search and filter by category, date, and price, book tickets with atomic seat locking, and manage or cancel bookings. Administrators can create, edit, delete events, and add seat inventory.

## Tech Stack

- *Backend:* Node.js, Express, SQLite (`better-sqlite3`), JWT (`jsonwebtoken`), `bcrypt`
- *Testing:* Jest, Supertest
- *Frontend:* React, Vite, Tailwind CSS

## Project Structure
Event-Ticket-Booking-System/
├── client/                      # Frontend - React + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/          # Reusable UI components
│   │   ├── pages/               # Dashboard, My Bookings, Admin Panel
│   │   └── App.jsx              # Main app entry
│   ├── package.json
│   └── vite.config.js
│
├── server/                      # Backend - Node.js + Express + SQLite
│   ├── src/
│   │   ├── routes/              # Auth, Events, Bookings routes
│   │   ├── middleware/          # Auth & role-based access control
│   │   └── db.js                # SQLite connection & schema
│   ├── tests/                   # TDD Test Suites (Jest + Supertest)
│   │   ├── auth.test.js
│   │   ├── events.test.js
│   │   └── bookings.test.js
│   ├── package.json
│   └── seed.js                  # Seed admin / user & sample events
│
├── screenshots/                 # UI Screenshots for README
└── README.md
## How to Run

### Backend
cd server
npm install
npm run seed
npm run dev
The backend API server runs on *port 5000* (`http://localhost:5000`).

### Frontend
cd client
npm install
npm run dev
The Vite dev server proxies `/api` requests to `http://localhost:5000`.

## Demo Credentials
Role | Email | Password
**Admin** | `admin@test.com` | `Admin123`
**User** | `user@test.com` | `User123`
## API Endpoints

### Auth
Method | Endpoint | Access | Description
`POST` | `/api/auth/register` | Public | Register a new user (`role: user`) and return JWT
`POST` | `/api/auth/login` | Public | Authenticate user and return JWT
### Events
Method | Endpoint | Access | Description
`GET` | `/api/events` | Public | List all upcoming events (`dateTime >= now`)
`GET` | `/api/events/search` | Public | Filter by `q`, `name`, `venue`, `category`, `fromDate`, `toDate`, `minPrice`, `maxPrice`
`POST` | `/api/events` | Admin | Create an event with a unique `eventCode`
`PUT` | `/api/events/:id` | Admin | Update event details (rejects duplicate `eventCode`)
`DELETE` | `/api/events/:id` | Admin | Delete an event
`POST` | `/api/events/:id/add-seats` | Admin | Increase `seatsAvailable` for an event
### Bookings
Method | Endpoint | Access | Description
`POST` | `/api/events/:id/book` | Authenticated | Book tickets atomically in a SQLite transaction
`GET` | `/api/bookings/me` | Authenticated | List bookings belonging to the logged-in user
`POST` | `/api/bookings/:id/cancel` | Owner | Cancel a confirmed booking before the event starts
## Business Rules

- *Unique Event Code:* Each event requires a unique `eventCode`; creating or updating to a duplicate code returns `400`.
- *Role-Based Access Control:* Only users with `role = 'admin'` can create, update, delete events, or add seats (`403` for regular users).
- *Ticket Quantity Validation:* Booking `tickets` must be a positive integer (`>= 1`). Values such as `0`, `-1`, decimals (`1.5`), or missing values return `400` without modifying seats.
- *Over-Booking Prevention:* Booking runs inside an `IMMEDIATE` SQLite transaction with a conditional update (`seatsAvailable >= tickets`), preventing over-booking and returning `400` when requested seats exceed availability.
- *No Past Event Booking:* Booking an event whose `dateTime` is in the past returns `400`.
- *Total Price Calculation:* Bookings calculate and store `totalPrice = ticketPrice * tickets` with `status = 'confirmed'`.
- *Cancellation Rules:* Only the booking owner can cancel (`403` for other users), only while `status = 'confirmed'` (`400` if already cancelled), and only before the event starts (`400` if started). Cancelling sets `status = 'cancelled'` and restores the booked seats to `seatsAvailable`.

## Test Report

Run `npm test` inside `/server`:
Test Suite | File | Result
**Auth API** | [`tests/auth.test.js`](./server/tests/auth.test.js) | 5 passed
**Events API** | [`tests/events.test.js`](./server/tests/events.test.js) | 7 passed
**Bookings API** | [`tests/bookings.test.js`](./server/tests/bookings.test.js) | 10 passed
**Total** | [View all tests](./server/tests) | **22 passed, 0 failed**
> Click on any file name above to view the actual test code directly on GitHub.
> event-ticket-booking-server@1.0.0 test
> jest

PASS tests/events.test.js
  Events API (/api/events)
    √ Admin can create event POST /api/events with required fields (12 ms)
    √ Duplicate eventCode should return 400 (6 ms)
    √ Non-admin user cannot create/update/delete event (403) (11 ms)
    √ GET /api/events should return list of upcoming events (8 ms)
    √ GET /api/events/search should filter correctly by name, venue, category, date range, and price range (12 ms)
    √ PUT /api/events/:id should update event (Admin only), duplicate code on update should return 400 (9 ms)
    √ DELETE /api/events/:id should delete (Admin only) (6 ms)

PASS tests/bookings.test.js
  Bookings API
    √ POST /api/events/:id/book {tickets:2} should succeed, decrease seatsAvailable by 2, store totalPrice and status=confirmed (16 ms)
    √ Book with tickets=0, tickets=-1, tickets=1.5, tickets missing should return 400 and seats must NOT change (13 ms)
    √ Book with tickets more than seatsAvailable should return 400 and seats must NOT change (5 ms)
    √ Cannot book past event (dateTime in past) should return 400 (4 ms)
    √ POST /api/events/:id/add-seats {seats:50} should increase seats (Admin only, non-admin 403) (7 ms)
    √ GET /api/bookings/me should return only logged-in user's bookings (12 ms)
    √ POST /api/bookings/:id/cancel should succeed only for owner, only before event starts, return seats, and set status=cancelled (6 ms)
    √ Cancel by other user should return 403 (6 ms)
    √ Cancel already cancelled booking should return 400 (8 ms)
    √ Cancel after event started should return 400 (6 ms)

PASS tests/auth.test.js
  Auth API (/api/auth)
    POST /api/auth/register
      √ valid register should return 201 with token (107 ms)
      √ duplicate email should return 400 (59 ms)
      √ missing name/email/password should return 400 (10 ms)
    POST /api/auth/login
      √ login with correct password should return token (112 ms)
      √ login with wrong password should return 401 (110 ms)

Test Suites: 3 passed, 3 total
Tests:       22 passed, 22 total
Snapshots:   0 total
Time:        1.567 s, estimated 2 s
Ran all test suites.
## Screenshots

Place UI screenshots in the `screenshots/` directory:

- `screenshots/dashboard.png` — Upcoming events dashboard with search & filters
- `screenshots/booking-modal.png` — Ticket booking modal with live total price
- `screenshots/my-bookings.png` — User bookings list and cancellation controls
- `screenshots/admin-panel.png` — Admin event management and seat inventory panel

## My AI Usage

I used Antigravity (Gemini 4 Hydrogen High) for boilerplate and test generation. I defined business rules, reviewed edge cases, decided on TDD order and refactoring. AI made me faster, final decisions and reviews were mine. 