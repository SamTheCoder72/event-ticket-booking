# Event Ticket Booking System

A full-stack Event Ticket Booking System built with strict Test-Driven Development (TDD) on the backend and a responsive React + Tailwind CSS interface on the frontend. Users can browse upcoming events, search and filter by category, date, and price, book tickets with atomic seat locking, and manage or cancel bookings. Administrators can create, edit, delete events, and add seat inventory.

## Tech Stack

- **Backend:** Node.js, Express, SQLite (`better-sqlite3`), JWT (`jsonwebtoken`), `bcrypt`
- **Testing:** Jest, Supertest
- **Frontend:** React, Vite, Tailwind CSS

## Project Structure

```text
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