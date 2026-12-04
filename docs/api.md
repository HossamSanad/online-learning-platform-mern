# API

All endpoints are served by the Express app in `backend/` (default `http://localhost:4000`).
The list is taken from `backend/app.js` and `backend/routes/routes.js`.

Notes:

- Bodies are JSON unless stated otherwise. Several older endpoints read their input from the query string; this is marked with "query".
- `:id` is the MongoDB id of the user or document named in the purpose column.
- Express matches paths case-insensitively.
- Errors are JSON with the text in `error` or `message`. Unknown paths answer 404.

## Auth

`POST /login` returns a JWT that holds the account id and the role. Send it on later requests as `Authorization: Bearer <token>`. The checks are in `backend/middleware/auth.js`.

Values of the "Auth" column:

| Value | Meaning |
| --- | --- |
| public | No token needed. |
| login | Any logged-in account. |
| admin, instructor, individual, corporate | The token must have this role. Several roles are separated by commas. |
| ... (own id) | The role as above, and the `:id` in the path must be the id in the token. |

Answers: 401 without a token, with an invalid or expired token, or when the account no longer exists. 403 with the wrong role or with another user's id.

## Everyone

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/signup` | public | Create an instructor, individual trainee or corporate trainee account. Body: `Email`, `Username`, `Password` (8 characters or more), `type` (`instructor`, `individual`, `corporate`). 400 on invalid input, 409 when the email is taken. The password is stored hashed. |
| POST | `/login` | public | Log in with `email` and `password`. Returns `type`, the user (without password) and `token`. 401 with one message for an unknown email and a wrong password. |
| GET | `/getCourses` | public | Search the catalogue. Query: `filter` and `k`. `Title` and `Major` match part of the text in any case, `Price` is an upper limit in USD (or in currency `c`), `Rating` is a lower limit, `Instructor` matches part of the instructor name. Empty `k` returns all courses. Answer: `[{ Course: [...] }]`. |
| GET | `/getCourses/Subject` | public | Title, hours and rating of all courses. |
| GET | `/FilterCourses` | public | Courses matching `Title`, `Major`, `Price`, `Rating` or `Hours` in the request body. |
| GET | `/getCourse/:id` | public | One course with price, discount and instructor (name, biography, rating). 404 when it does not exist. |
| GET | `/getCoursePrice/:id` | public | Price of one course. |
| GET | `/currencyRate` | public | Exchange rate from USD. Query: `countryCode`. Answers rate 1 and USD when no exchange-rate key is set. |
| GET | `/currency` | public | Convert a USD price. Query: `price`, `countryCode`. Falls back to USD without an exchange-rate key. |
| POST | `/api/query`, `/api/query1`, `/api/query2` | public | Change password for any account type. Body: `username` (email), `oldPassword`, `newPassword`. The old password is the check. The answer is 200 with the result in `message`; an unknown email and a wrong old password get the same message. The three paths do the same. |
| POST | `/api/email`, `/api/email1`, `/api/email2` | public | Forgot password: mails a temporary password. Body: `email`. The answer is the same whether or not the email has an account. 503 when mail is not set up. |
| GET | `/` | public | Says that the API is up: `{ name, status: "ok" }`. |
| GET | `/getinstructors` | login | All instructors (without passwords). |
| GET | `/getinstructor/:id` | login | One instructor (without password). |

## Trainees

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/getindividualTraineeCourses/:id` | individual (own id) | Courses of the individual trainee. |
| GET | `/getcorporateTraineeCourses/:id` | corporate (own id) | Courses of the corporate trainee. |
| POST | `/payment` | individual | Buy a course. Body: `product` (`_id` of the course), `token` (Stripe token). Answers `{ message: "enrolled", courseId }`. The server takes the price and the discount from the database. A course that costs 0 is added without Stripe. 400 when already enrolled, 503 when Stripe is not set up. |
| POST | `/reqrefund` | individual | Ask for a refund of a course the trainee is enrolled in. Body: `id` (course id). 400 when not enrolled or already requested. |
| GET | `/money/:id` | individual (own id) | Wallet balance. |
| POST | `/Requestaccess/:id/:id1` | corporate (own id) | Corporate trainee `:id` asks the admins for access to course `:id1`. 400 when already enrolled or already requested. |
| POST | `/rateCourse` | individual, corporate | Rate a course the trainee is enrolled in. Body: `id` (course id), `rate` (1 to 5), optional `review`. The course rating is the average of all ratings. |
| POST | `/rateInstructor` | individual, corporate | Rate the instructor of a course the trainee is enrolled in. Body: `id` (course id), `rate` (1 to 5), optional `review`. |
| GET | `/certificate` | individual, corporate | Certificate text for download. |
| POST | `/api/congrats` | individual, corporate | Mail the certificate to the address of the logged-in trainee. 503 when mail is not set up. |
| GET | `/GetIndividualProgress/:id` | individual (own id) | Progress entries of the trainee. |
| GET | `/GetCorporateProgress/:id` | corporate (own id) | Progress entries of the trainee. |
| POST | `/reportITProblem/:id` | individual (own id) | Report a problem. Body: `TypeOfProblem`, `Problem`. |
| GET | `/viewITReportedProblems/:id` | individual (own id) | The trainee's reported problems with their status. |
| POST | `/reportCTProblem/:id` | corporate (own id) | Report a problem. Body: `TypeOfProblem`, `Problem`. |
| GET | `/viewCTReportedProblems/:id` | corporate (own id) | The trainee's reported problems with their status. |
| POST | `/followUpProblem/:id` | instructor, individual, corporate | Add a follow-up to an unresolved problem (`:id` is the problem id). Body: `FollowUp`. 403 when the caller did not report the problem. |
| PATCH | `/IndividualTrainee/:id` | individual (own id) | Set the trainee's country. Body: `dropdownitem`. |
| PATCH | `/CorporateTrainee/:id` | corporate (own id) | Set the trainee's country. Body: `dropdownitem`. |

## Instructor

All paths with `:id` take the instructor's own id.

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/createcourse/:id` | instructor (own id) | Create a course. Query: `Title`, `Hours`, `Major`, `Price`, `Discount`, `Subtitles` (repeatable), `ShortSummary`, `outline`, `URL`. 400 on invalid input. |
| POST | `/createcourse1` | instructor, admin | Create a course without an instructor. Body: course fields. Not used by the React app. |
| GET | `/viewcourses/:id` | instructor (own id) | The instructor's courses. |
| GET | `/filtercourse/:id` | instructor (own id) | The instructor's courses in one subject. Query: `Major`. |
| GET | `/filtercoursebyprice/:id` | instructor (own id) | The instructor's courses with one price. Query: `Price`. |
| GET | `/searchcourseName/:id` | instructor (own id) | Courses of the instructor with the given username. Query: `Name`. |
| GET | `/searchcourseSubjectandTitle/:id` | instructor (own id) | The instructor's courses by title or subject. Query: `Title`, `Major`. |
| POST | `/editDiscount/:id` | instructor (own id) | Set the discount (0 to 100 percent). Query: `Discount`, optional `courseId`. Without `courseId` the latest course is changed. |
| POST | `/addurl/:id` | instructor (own id) | Set the video URL. Query: `URL`, optional `courseId`. |
| GET | `/getSubtitle/:id` | instructor (own id) | Subtitles of one course. Query: optional `courseId`. |
| GET | `/viewRatings/:id`, `/viewReviews/:id` | instructor (own id) | Ratings and reviews of the instructor's courses. |
| GET | `/viewMyRatings/:id`, `/viewMyReviews/:id` | instructor (own id) | Ratings and reviews of the instructor. |
| GET | `/viewMySalary/:id` | instructor (own id) | Net profit entries of the instructor. |
| POST | `/editEmail/:id` | instructor (own id) | Change the email. Query: `Email`. 400 when invalid, 409 when taken. |
| POST | `/editBiography/:id` | instructor (own id) | Change the biography. Query: `Biography`. |
| PATCH | `/Instructor/:id` | instructor (own id) | Set the country. Body: `dropdownitem`. |
| POST | `/reportAProblem/:id` | instructor (own id) | Report a problem. Body: `TypeOfProblem`, `Problem`. |
| GET | `/viewReportedProblems/:id` | instructor (own id) | The instructor's reported problems with their status. |

## Admin

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/addAdmin` | admin | Add an admin. Body: `Username`, `Email`, `Password`. |
| POST | `/instructor` | admin | Add an instructor. Body: `Username`, `Email`, `Password` and optional profile fields. |
| POST | `/corporateTrainee` | admin | Add a corporate trainee. Body: `Username`, `Email`, `Password`. |
| POST | `/individualTrainee` | admin | Add an individual trainee. Body: `Username`, `Email`, `Password`. |
| GET | `/viewAllReportedProblems` | admin | All reported problems with the reporter's name and role. |
| GET | `/getProblem` | admin | All reported problems (plain list). |
| POST | `/resolveProblem` | admin | Mark a problem as resolved. Body: `id` (problem id). Without `id`, all technical and other problems are resolved. |
| POST | `/pendingProblem` | admin | Mark a problem as pending. Body: `id` (problem id). Without `id`, all financial problems are marked pending. |
| POST | `/deleteProblems` | admin | Clear the problem list kept on the admin accounts. |
| GET | `/viewRequestedCourses/:id` | admin (own id) | Corporate course access requests. |
| POST | `/GiveAccess/:id` | admin (own id) | Grant an access request. Body: `index` (position in the list). The course is added to the corporate trainee. |
| GET | `/viewRefundRequests` | admin | Refund requests with trainee and course. |
| POST | `/grantRefund` | admin | Grant a refund. Body: `index`. The discounted price goes to the trainee's wallet and the course is removed from the trainee. Nothing is credited when the trainee is no longer enrolled. |
| POST | `/setPromotion` | admin | Set a discount (0 to 100 percent) on all courses with a given price. Query: `Price`, `Discount`. 400 when a value is not plain text or a number. |
| POST | `/setSpecificPromotion` | admin | Set a discount on the course with a given title. Query: `Title`, `Discount`. 400 when a value is not plain text or a number. |
| GET | `/viewAllCourses` | admin | All courses. |

The first admin is made with `npm run create-admin` in `backend/`, because `/addAdmin` needs an admin token.

## Removed

Removed in 2026 as unfinished or unused: `PUT /Instructor/:id`, `PATCH /upd`, `POST /individualNotes`, `POST /corporateNotes` and the old country form handlers.

Also removed in 2026: the server-rendered pages from the first sprint, which predated the React frontend and were not used by it (`GET /Admin`, `POST /Admin`, `GET /Instructor`, `GET /Instructorshtml`, `GET /corporateTrainee`, `GET /individualTrainee`, `GET` and `POST /search`, `GET /Searchresults`, `GET /tennis`). The course-rating route was renamed to `POST /rateCourse`.
