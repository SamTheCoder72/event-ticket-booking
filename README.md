# Event Ticket Booking System

A full-stack Event Ticket Booking System built with strict Test-Driven Development (TDD) on the backend and a responsive React + Tailwind CSS interface on the frontend. Users can browse upcoming events, search and filter by category, date, and price, book tickets with atomic seat locking, and manage or cancel bookings. Administrators can create, edit, delete events, and add seat inventory.

## Tech Stack

- **Backend:** Node.js, Express, SQLite (`better-sqlite3`), JWT (`jsonwebtoken`), `bcrypt`
- **Testing:** Jest, Supertest
- **Frontend:** React, Vite, Tailwind CSS

## Project Structure

```text
Event-Booking-System/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── src/
│   │   ├── routes/
│   │   ├── middleware/
│   │   └── db.js
│   ├── tests/
│   │   ├── auth.test.js
│   │   ├── events.test.js
│   │   └── bookings.test.js
│   ├── package.json
│   └── seed.js
├── screenshots/
│   ├── dashboard.png
│   ├── booking.png
│   ├── login.png
│   └── my-booking.png
└── README.md
```

## How to Run

### Backend

```bash
cd server
npm install
npm run seed
npm run dev
```

The backend API server runs on **port 5000** (`http://localhost:5000`).

### Frontend

```bash
cd client
npm install
npm run dev
```

The Vite dev server proxies `/api` requests to `http://localhost:5000`.

## Demo Credentials

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@test.com` | `Admin123` |
| **User** | `user@test.com` | `User123` |

## API Endpoints

### Auth

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user (`role: user`) and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |

### Events

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/events` | Public | List all upcoming events (`dateTime >= now`) |
| `GET` | `/api/events/search` | Public | Filter by `q`, `name`, `venue`, `category`, `fromDate`, `toDate`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin | Create an event with a unique `eventCode` |
| `PUT` | `/api/events/:id` | Admin | Update event details (rejects duplicate `eventCode`) |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Increase `seatsAvailable` for an event |

### Bookings

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/events/:id/book` | Authenticated | Book tickets atomically in a SQLite transaction |
| `GET` | `/api/bookings/me` | Authenticated | List bookings belonging to the logged-in user |
| `POST` | `/api/bookings/:id/cancel` | Owner | Cancel a confirmed booking before the event starts |

## Business Rules

- **Unique Event Code:** Each event requires a unique `eventCode`; creating or updating to a duplicate code returns `400`.
- **Role-Based Access Control:** Only users with `role = 'admin'` can create, update, delete events, or add seats (`403` for regular users).
- **Ticket Quantity Validation:** Booking `tickets` must be a positive integer (`>= 1`). Values such as `0`, `-1`, decimals (`1.5`), or missing values return `400` without modifying seats.
- **Over-Booking Prevention:** Booking runs inside an `IMMEDIATE` SQLite transaction with a conditional update (`seatsAvailable >= tickets`), preventing over-booking and returning `400` when requested seats exceed availability.
- **No Past Event Booking:** Booking an event whose `dateTime` is in the past returns `400`.
- **Total Price Calculation:** Bookings calculate and store `totalPrice = ticketPrice * tickets` with `status = 'confirmed'`.
- **Cancellation Rules:** Only the booking owner can cancel (`403` for other users), only while `status = 'confirmed'` (`400` if already cancelled), and only before the event starts (`400` if started). Cancelling sets `status = 'cancelled'` and restores the booked seats to `seatsAvailable`.

## Test Report

Run `npm test` inside `/server`:

| Test Suite | File | Result |
| --- | --- | --- |
| **Auth API** | [`tests/auth.test.js`](./server/tests/auth.test.js) | 5 passed |
| **Events API** | [`tests/events.test.js`](./server/tests/events.test.js) | 7 passed |
| **Bookings API** | [`tests/bookings.test.js`](./server/tests/bookings.test.js) | 10 passed |
| **Total** | [View all tests](./server/tests) | **22 passed, 0 failed** |

> Click on any file name above to view the actual test code directly on GitHub.

```text
Test Suites: 3 passed, 3 total
Tests:       22 passed, 22 total
Time:        1.567 s
```

## Screenshots

- [Dashboard - Upcoming events with search & filters](./screenshots/dashboard.png)
- [Booking Modal - Ticket booking with live total price](./screenshots/booking.png)
- [Login - Sign in with email and password](./screenshots/login.png)
- [My Bookings - User bookings list and cancellation](./screenshots/my-booking.png)

## My AI Usage

I used Antigravity (Gemini 4 Hydrogen High) for boilerplate and test generation. I defined business rules, reviewed edge cases, decided on TDD order and refactoring. AI made me faster, final decisions and reviews were mine.
