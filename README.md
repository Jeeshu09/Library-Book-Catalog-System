# Library Book Catalog System

A full-stack MERN application for discovering, borrowing,
returning and reserving library books. The system includes
role-based administration, inventory management and
concurrency-aware borrowing operations.

**Live Demo:** https://library-book-catalog-system.vercel.app

The hosted server may take a moment to start.
The deployed version may differ from the development branch.

## Application Preview

![Book catalog with borrowing and waitlist options](docs/screenshots/catalog.webp)

## Features

### Reader
- Registration and JWT-based authentication
- Search books by title, author and category
- Filter available books
- Borrow and return books
- Track active loans, due dates and overdue books
- Join and leave book waitlists
- Automatic FIFO waitlist allocation
- View borrowing history
- Responsive desktop and mobile interface

### Administrator
- View library statistics
- Add and edit book information
- Delete unused books safely
- Protect books with borrowing history or waitlists
- Monitor available and total inventory
- View registered users

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Routing | React Router |
| HTTP Client | Axios |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt |
| Testing | Node.js Test Runner |
| Automation | GitHub Actions |
| Version Control | Git and GitHub |

## Architecture

```mermaid
flowchart LR
    A[React Frontend] --> B[Express REST API]
    B --> C[Authentication Middleware]
    C --> D[Controllers and Business Logic]
    D --> E[Mongoose Models]
    E --> F[(MongoDB)]
```

## Engineering Highlights

- Prevents duplicate active loans using a unique index.
- Prevents borrowing more copies than are available.
- Serializes operations on the same book within one server.
- Allocates returned copies in FIFO waitlist order.
- Enforces administrator permissions at the API level.
- Validates registration and login input.
- Handles duplicate account registration.
- Protects historical borrowing records from deletion.
- Uses isolated databases for automated regression tests.

## Run Locally

### Prerequisites

- Node.js 24
- npm
- A running MongoDB instance

Clone the repository:

```bash
git clone https://github.com/Jeeshu09/Library-Book-Catalog-System.git
cd Library-Book-Catalog-System
```

### Backend

```bash
cd backend
npm ci
cp .env.example .env
```

Configure your local `.env` file:

```env
MONGO_URI=mongodb://127.0.0.1:27017/library
JWT_SECRET=replace_with_your_own_random_secret
PORT=5001
```

Generate your own random JWT secret and use it in `.env`.
Never commit real credentials.

```bash
npm run dev
```

### Frontend

In another terminal:

```bash
cd frontend
npm ci
cp .env.example .env
npm run dev
```

Set `VITE_API_URL=http://localhost:5001/api` in
the frontend `.env` file.

Open http://localhost:5173.

### Sample Data

From the backend directory:

```bash
npm run seed
```

To create a local admin, register a normal account and
have a trusted database administrator update its role
to `admin`. Sign in again afterward.

## Automated Testing

The backend contains 10 regression tests covering:

- Unauthorized administrator access
- Concurrent borrowing by 20 users
- Duplicate borrow and return requests
- FIFO waitlist allocation
- Admin-only book editing and deletion
- Validated editing and safe deletion
- Protection of borrowing history
- Invalid registration input
- Concurrent duplicate registrations
- Invalid login credentials

Run the tests using a local test MongoDB instance:

```bash
cd backend
TEST_MONGO_URI=mongodb://127.0.0.1:27017/library_test npm test
```

Tests create and clean up a temporary database.
Never use production database credentials for tests.

### Frontend Checks

```bash
cd frontend
npm run lint
npm run build
```

## Continuous Integration

GitHub Actions is configured to install dependencies,
run backend regression tests with MongoDB, check ESLint,
and build the frontend on pushes and pull requests.

## REST API

| Method | Endpoint | Access |
|---|---|---|
| GET | /api/health | Public |
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| GET | /api/books | Public |
| GET | /api/books/:id | Public |
| POST | /api/books | Admin |
| PATCH | /api/books/:id | Admin |
| DELETE | /api/books/:id | Admin |
| POST | /api/books/:bookId/borrow | Reader |
| POST | /api/books/:bookId/waitlist | Reader |
| DELETE | /api/books/:bookId/waitlist | Reader |
| POST | /api/borrow/return/:bookId | Reader |
| GET | /api/borrow/my-books | Reader |
| GET | /api/borrow/waitlist | Reader |
| GET | /api/admin/stats | Admin |
| GET | /api/admin/users | Admin |

## Limitations and Future Improvements

- Database transactions for multi-server deployments
- Server-side catalog pagination
- Email reminders for upcoming due dates
- Fine management
- Authentication rate limiting and further security hardening
- Expanded frontend and accessibility testing
