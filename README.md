# Expense Tracker with Charts

Web Frameworks semester project: HTML, CSS, JavaScript, Node.js, Express.js, SQLite, Chart.js.

## How to run

1. Install [Node.js](https://nodejs.org) version **22.13 or newer** (check with `node -v`).
2. Open a terminal in this folder and run:

       npm install
       npm start

3. Open http://localhost:3000 and create an account.

Internet is needed for `npm install` and for the charts (Chart.js loads from a CDN).

To stay logged in after a server restart, copy `.env.example` to `.env` and set your own `JWT_SECRET`.

Run the tests with `npm test`.

## Features
- Signup and login (bcrypt password hashing, JWT authentication)
- Add, edit and delete income and expenses
- Default and custom categories
- Filters by date range, type and category
- Income, expense and balance dashboard
- Pie chart by category and 6 month bar chart
- Monthly budget with over-limit warning
- CSV export, dark mode, monthly recurring entries

## Folder structure

    server.js            Express app and route mounting
    src/db.js            SQLite tables
    src/auth.js          JWT creation and auth middleware
    src/validate.js      Input validation
    src/errors.js        Error handling middleware
    src/recurring.js     Recurring entry logic
    src/routes/          One router per resource
    public/              Front end (HTML, CSS, JS)
    tests/               API tests
    docs/                Postman collection

## API
All routes except register and login need the header `Authorization: Bearer <token>`.

| Method | Route | Purpose |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | Create account, log in |
| GET, POST | /api/transactions | List (from, to, type, categoryId), add |
| PUT, DELETE | /api/transactions/:id | Edit, delete |
| GET | /api/transactions/export | CSV download |
| GET, POST, DELETE | /api/categories (/:id to delete) | Categories |
| GET | /api/summary/monthly?month=YYYY-MM | Totals, balance, budget, trend |
| GET | /api/summary/category?month=YYYY-MM | Spending by category |
| PUT | /api/budget | Set monthly limit |
| GET, POST, DELETE | /api/recurring (/:id to delete) | Recurring rules |
| POST | /api/recurring/apply | Add entries that are due |

## Database
`users` has many `categories`, `transactions` and `recurring` rules; each transaction and rule belongs to one category. Money is stored as integer paisa to avoid rounding errors.

## Demo and viva notes
- **Middleware:** `express.json`, `express.static`, `requireAuth` and `errorHandler` (see `server.js`).
- **Passwords:** only the bcrypt hash is stored, never the password.
- **JWT:** the server signs the user id; the browser sends it with each request.
- **SQL injection:** prevented with `?` placeholders.
- **XSS:** user text is inserted with `textContent`, not `innerHTML`.
- **Ownership:** every query filters by the logged-in user's id.

Demo order: sign up, add income and expenses, show charts, set a low budget to trigger the warning, filter, export CSV, switch to dark mode.
