# Library Book Catalog System
**Live demo:** https://library-book-catalog-system.vercel.app
(The first load may take about a minute while the free server wakes up.)


A MERN web app for browsing, borrowing and returning library books.

## Features
- Register and log in (JWT, passwords hashed with bcrypt)
- Browse, search and filter books
- Borrow and return books, with available copies tracked
- Blocks borrowing a book you already have
- Waitlist: a returned copy is lent to the person who has waited longest
- My borrowed books and waitlist dashboard
- Admin panel: add books, view statistics and users

## Tech Stack
- Frontend: React (Vite), React Router, Tailwind CSS, Axios
- Backend: Node.js, Express
- Database: MongoDB (Mongoose)

## Run Locally
You need Node.js 20.19 or newer and a MongoDB database (local or MongoDB Atlas).

Backend:
```bash
cd backend
cp .env.example .env    # then put your own values in .env
npm install
npm run dev
```

Frontend, in a second terminal:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open http://localhost:5173.

## Sample books
```bash
cd backend
npm run seed
```

## Tests
The tests need a running MongoDB and use a separate `library_test` database, which they erase.
```bash
cd backend
npm test
```

## Handling simultaneous requests
- A unique index allows only one active loan per user and book.
- A copy is taken only if `availableCopies` is above zero.
- Changes to the same book run one at a time. This assumes a single server; several servers would need database transactions.

## Making an admin
Register normally, then change that user's `role` to `admin` in MongoDB and log in again.

## API
| Method | Route | Access |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Public |
| GET | `/api/books`, `/api/books/:id` | Public |
| POST | `/api/books` | Admin |
| POST | `/api/books/:bookId/borrow` | Logged in |
| POST | `/api/borrow/return/:bookId` | Logged in |
| GET | `/api/borrow/my-books`, `/api/borrow/waitlist` | Logged in |
| POST, DELETE | `/api/books/:bookId/waitlist` | Logged in |
| GET | `/api/admin/stats`, `/api/admin/users` | Admin |

## Future Improvements
- Editing and deleting books from the admin panel
- Due-date reminders and fines
