# Changelog

## 2026-12 — Before publication

- `.env.example` leaves every secret empty. The server does not start when `JWT_SECRET` is a placeholder or shorter than 16 characters; an empty value still gives a random secret.
- Login, change password and forgot password give one answer for known and unknown emails. Forgot password answers 503 when mail is not set up.
- Query and body values that reach a database filter are accepted as plain text or numbers only (promotions, instructor search, course fields). The smoke test has a check for this.
- `POST /editEmail/:id` answers 409 for an email that is already used, as `docs/api.md` said.
- The server-rendered pages of the first sprint (`backend/Views`) and their routes were removed, with the `ejs` package. The React app did not use them.
- The course-rating route is now `POST /rateCourse`. `GET /` answers a short JSON status instead of the certificate text. `POST /payment` answers `{ message: "enrolled", courseId }`.
- Debug output, the per-request log line and commented-out code were removed from `backend/app.js` and the controllers.
- `Course_Certificate.txt` moved into `backend/`.
- `npm audit fix` (without `--force`) in `backend/` and `frontend/`.
- Screenshots taken again from a freshly seeded database.

## 2026-12 — Review and rework

Done by the repository owner on top of the 2022 team work.

### Merge

- The two final branches of the team were merged into one codebase. One had login, payments, wallet, notes and certificates. The other had the admin pages, reported problems and promotions.
- Hard-coded database ids in the pages were replaced by the id of the logged-in user.
- Gaps between the branches were closed: follow-up on a reported problem, admin handling of refund requests, admin form for adding accounts.

### Security

- Secrets (database address, Stripe key, mail password, API keys) moved from the code to environment variables. `.env.example` files hold placeholders only.
- Passwords are stored as bcrypt hashes instead of plain text.
- New auth middleware (`backend/middleware/auth.js`). The login token now holds the role. Every route except browse, search, sign up, log in and password reset needs a token. Routes are limited by role, and routes with a user id in the path only accept the caller's own id. `docs/api.md` lists the rule of each route.
- The frontend sends the token through one axios instance and goes back to the login page when the server answers 401.
- The price charged for a course is computed on the server from the stored price and discount. Before, the client sent the amount.
- A refund can only be requested for a course the trainee is enrolled in, only once, and is only credited while the trainee is still enrolled.
- Search text is escaped before it is used in a database pattern.
- Instructor profile updates no longer return the password hash.
- Sign-up and account forms check the email, the password length and duplicate emails across all account types.

### Fixes

- A course rating is the average of all ratings. Before, each rating replaced the old value.
- Only enrolled trainees can rate a course.
- The payment page reported "failed" after every successful payment.
- Forgot password and change password work for every account type. Before, the guest page only worked for instructors.
- Login answers 401 on wrong credentials. Unknown paths and server errors answer JSON.
- Exchange rates are fetched once and cached, not once per course card.
- Unfinished routes were removed (listed at the end of `docs/api.md`).
- Unused packages were removed from both `package.json` files.

### User interface

- One stylesheet with CSS variables (`frontend/src/theme.css`) replaces Bootstrap, MUI and the per-page styles.
- One router and one layout. The navbar depends on the role, collapses to a menu on small screens, and the session survives a page reload.
- New guest landing page: replaced third-party assets with original ones.
- Course cards with price, discount and rating. Course page with an action box that depends on the role.
- Forms have labels, client-side validation and inline messages instead of `alert()`. Pages have loading, empty and error states.
- Admin pages as tabs: accounts, reported problems, access requests, refunds. Promotions page with validation.
- Instructor pages: course table with discount and video per course, profile, salary.
- Wallet without the invented history. Course view without the hard-coded videos.
- Page title, favicon and manifest use the product name.

### Other

- Certificate background (`backend/picture.jpg`): replaced third-party assets with original ones.
- `npm run create-admin` and `npm run seed` in `backend/`.
- API smoke test `backend/test/smoke.js` (`npm test`, 42 checks).
- README rewritten, screenshots added, `docs/api.md` with an Auth column.

## 2022 — Team project

Built in Winter 2022 by a team of five for the Advanced Computer Lab course: accounts for four roles, course catalogue with search and filters, course creation, Stripe payment, wallet and refunds, ratings, notes, quiz, certificates by email, reported problems, admin pages and promotions.

This version was deployed online on a hosting platform for the course submission, with Stripe payments, currency conversion and emails in use (the deployment has since been taken down).
