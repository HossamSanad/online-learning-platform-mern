# Online Learning Platform (MERN)

A role-based online course platform built with MongoDB, Express, React and Node.js. The product name in the app is "Anonymous Learning".
Team project for the Advanced Computer Lab course at the German University in Cairo (Winter 2022), reworked in 2026. See [CHANGELOG.md](CHANGELOG.md) for what was added later.

![Landing page](docs/screenshots/01-landing.jpg)

## Features

- Five kinds of users with their own navigation: guest, individual trainee, corporate trainee, instructor and admin.
- Sign up and log in with JWT. Passwords are stored hashed. The API checks the token and the role on every protected route.
- Course catalogue with search by title, subject and instructor, and filters for price and rating.
- Course pages with outline, lessons, preview video, price and discount.
- Individual trainees buy courses by card (Stripe) or enrol in free courses, ask for refunds and have a wallet.
- Corporate trainees see no prices and ask an admin for access to a course.
- Enrolled trainees watch the video, take notes, do the exercise sheet and the exam, rate the course and the instructor, and get a certificate as a download or by email.
- Instructors create courses, set discounts, add a video, edit their profile and see ratings, reviews and salary entries.
- Instructors and trainees report problems, see the status and add follow-ups.
- Admins add accounts, handle reported problems, grant course access requests, grant refunds to the wallet and set promotions.
- Prices in the visitor's currency, converted with live exchange rates.
- Password-reset and certificate emails.

Card payments, currency conversion and emails use external services (Stripe, openexchangerates.org, SMTP through Gmail). Each one is switched on by putting your own key in `.env`, see [Environment variables](#environment-variables).

## Screenshots

| | |
| --- | --- |
| ![Catalogue search](docs/screenshots/02-catalogue-search.jpg) Catalogue search | ![Course page](docs/screenshots/03-course-page.jpg) Course page (guest) |
| ![Trainee course view](docs/screenshots/04-trainee-course.jpg) Course view of an enrolled trainee | ![Corporate access request](docs/screenshots/05-corporate-request-access.jpg) Corporate trainee requests access |
| ![Instructor courses](docs/screenshots/06-instructor-courses.jpg) Instructor: my courses | ![Create course](docs/screenshots/07-create-course-validation.jpg) Instructor: form validation |
| ![Admin problems](docs/screenshots/08-admin-reported-problems.jpg) Admin: reported problems | ![Admin promotions](docs/screenshots/09-admin-promotions.jpg) Admin: promotions |

![Mobile layout](docs/screenshots/10-mobile.jpg)

The screenshots show the demo data from `npm run seed`.

## Architecture

![Architecture: React SPA in the browser, Express API with auth middleware, controllers and app.js routes, Mongoose models, MongoDB, and optional Stripe, exchange-rate and SMTP services](docs/architecture.drawio.svg)

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18 (Create React App), React Router 6, Axios, plain CSS |
| Backend | Node.js, Express, Mongoose, JWT, bcrypt, Nodemailer, Stripe |
| Database | MongoDB |

## Run locally

You need Node.js 18 or newer and a MongoDB database (local or Atlas).

```bash
# backend
cd backend
cp .env.example .env      # then edit .env: MONG_URI, and JWT_SECRET if logins should survive a restart
npm install
npm run seed              # optional: demo accounts and courses
npm start                 # http://localhost:4000

# frontend (second terminal)
cd frontend
npm install
npm start                 # http://localhost:3000
```

The frontend proxies API calls to `http://localhost:4000`, so keep the backend on port 4000.

`npm run seed` only works on a database without the demo admin. It creates one account per role, all with the password `Demo#2026`: `admin@example.com`, `nadia@example.com` and `karim@example.com` (instructors), `laila@example.com` (individual trainee), `yusuf@example.com` (corporate trainee).

Admins cannot sign up. Without the demo data, create the first admin like this:

```bash
cd backend
npm run create-admin -- <username> <email> <password>
```

### Environment variables

`backend/.env`:

| Variable | Needed for | Meaning |
| --- | --- | --- |
| `PORT` | always | Port of the API. Use 4000. |
| `MONG_URI` | always | MongoDB connection string. |
| `JWT_SECRET` | recommended | Secret used to sign login tokens: a random string of 16 characters or more. Left empty, the server makes a random one at each start, so all logins end on restart. The server does not start with a placeholder such as `changeme` or `<long random string>`. |
| `STRIPE_SECRET_KEY` | card payments | Stripe secret key (test mode). |
| `EMAIL_USER`, `EMAIL_TEST_APP_PSWO` | emails | Gmail address and app password used to send password-reset and certificate mails. |
| `APP_URL` | emails | Address of the React app for the link in password-reset mails. |
| `EMAIL_CC` | optional | Address that gets a copy of certificate mails. |
| `OPENEXCHANGERATES_APP_ID` | local currency | App id from openexchangerates.org. Without it prices stay in USD. |

`frontend/.env` (optional, see `frontend/.env.example`):

| Variable | Needed for | Meaning |
| --- | --- | --- |
| `REACT_APP_KEY` | card payments | Stripe publishable key (test mode). |

`.env.example` leaves every secret empty. Stripe, the exchange-rate API and mail each need your own key. Without a key the app still runs: payment and mail endpoints answer 503 with a clear "not set up" message that the pages show, prices stay in USD, and free courses can be enrolled in.

## Project layout

```
backend/
  app.js          Express app: login, signup, catalogue search, payment, mail and other routes
  middleware/     auth.js: token check, requireRole, requireSelf
  routes/         router for the controller endpoints, with the role of each route
  controllers/    instructor, admin, individual trainee, corporate trainee, reported problems
  models/         Mongoose schemas
  utils/          password hashing, account checks, discount calculation
  scripts/        create-admin.js, seed.js
  test/           smoke.js, the API smoke test
  picture.jpg     certificate background attached to the certificate mail
  Course_Certificate.txt   certificate text that trainees download
frontend/
  src/App.js        picks the navbar and routes of the logged-in role
  src/api.js        axios instance that sends the login token
  src/auth.js       session read from the stored token
  src/theme.css     the only stylesheet
  src/pages/        screens
  src/components/   navbars per role, forms, shared UI parts
docs/
  api.md          API endpoints by role, with the auth rule of each one
  screenshots/
```

## Testing

API smoke test (plain Node, no test framework). It starts the server on port 4055 with a new, empty database on the MongoDB server in `MONG_URI`, runs 42 checks and drops that database again:

```bash
cd backend
MONG_URI=mongodb://127.0.0.1:27017/learning npm test
```

It covers sign up and log in, 401 without a token, 403 with the wrong role or another user's id, admin accounts, passwords, courses, promotions, refusal of MongoDB operators in request values, enrolment, ratings, reported problems, access requests, refunds and the wallet, and certificates.

Frontend: `npm run build` in `frontend/` compiles with the ESLint step on and without warnings. There are no frontend unit tests.

`npm audit fix` was applied in both folders. `npm audit` still lists advisories that need breaking upgrades. In `frontend/` nearly all come from the Create React App build toolchain (`react-scripts` 5 and its dependencies), which is no longer maintained and only runs on the developer's machine, not in the built app; the rest is `react-router` 6. In `backend/` they are `node-fetch` 1, `nodemailer` 6 and `uuid` 9.

In December 2026 the app was also run in a headless browser (Playwright) against a MongoDB 7 container: 30 flows through the real forms for all roles, and screenshots of every page at 1280 px and 390 px.

## Notes

Design:

- Notes are stored in the browser, not on the server.
- The exercise sheet and the exam have the same fixed questions for every course. A course has one video.
- The salary page shows the entries stored for the instructor; they are not derived from payments.
- A trainee can rate the same course more than once.
- A granted refund goes to the trainee's wallet on the platform, not back to the card.

Security:

- Passwords are stored as bcrypt hashes. Every protected route checks the token, the role and, where a user id is in the path, that it is the caller's own.
- Login, change password and forgot password answer the same for known and unknown emails. Sign-up says when an email is already used.
- Forgot password works without a login: it mails a temporary password to the address of the account. There is no confirmation link. Changing a password needs the old password.
- The login token is kept in the browser's local storage and is valid until it expires (10 hours). There is no server-side logout.
- Instructor profiles can be read by any logged-in user.
- There is no rate limiting, and CORS is open to every origin.

## History

Built in Winter 2022 by a team of five. The original version was deployed online on a hosting platform for the course submission, with Stripe card payments, currency conversion by visitor country and the password-reset and certificate emails in use and tested there (the deployment has since been taken down). In 2026 the two final branches of the team's work were merged into one codebase and then reviewed and reworked. The details are in [CHANGELOG.md](CHANGELOG.md).

## Team

Built by a team of five. I worked with Omar and Eslam on most of the requirements; Mazen (two teammates with this name) covered the remaining ones.
