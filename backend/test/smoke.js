// API smoke test: starts the server against a throwaway database and walks through the
// main flows of every role, including the 401/403 checks of the auth middleware.
//
//   MONG_URI=mongodb://127.0.0.1:27017 npm test
//
// A database named smoke_<timestamp> is created on that MongoDB server and dropped at the
// end, so the database in MONG_URI itself is not touched. Stripe and mail are not
// configured in the test; it only checks that those routes fail cleanly.
// Needs Node 18 or newer (global fetch).
require('dotenv').config();
const assert = require('assert');
const path = require('path');
const { spawn } = require('child_process');
const mongoose = require('mongoose');

const PORT = process.env.SMOKE_PORT || 4055;
const BASE = 'http://127.0.0.1:' + PORT;
const DB_NAME = 'smoke_' + Date.now();
const PASSWORD = 'smoke-pass-1';

let passed = 0;
const failures = [];
const check = async (name, fn) => {
    try {
        await fn();
        passed++;
        console.log('PASS  ' + name);
    } catch (e) {
        failures.push(name);
        console.log('FAIL  ' + name + '\n      ' + String(e.message).split('\n')[0]);
    }
};

// call(method, path, { token, body }) -> { status, data }
const call = async (method, urlPath, { token, body } = {}) => {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = 'Bearer ' + token;
    const response = await fetch(BASE + urlPath, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await response.text();
    let data;
    try { data = JSON.parse(text); } catch (e) { data = text; }
    return { status: response.status, data };
};
const get = (urlPath, token) => call('GET', urlPath, { token });
const post = (urlPath, body, token) => call('POST', urlPath, { token, body: body === undefined ? {} : body });
const query = (params) => new URLSearchParams(params).toString();

const login = async (email, password = PASSWORD) => {
    const r = await post('/login', { email, password });
    assert.strictEqual(r.status, 200, 'login of ' + email + ' answered ' + r.status);
    const token = r.data.send.token;
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
    return { token, id: payload.id, role: payload.role, type: r.data.type };
};

const waitForServer = async () => {
    for (let i = 0; i < 60; i++) {
        try {
            await fetch(BASE + '/getCourses?filter=Title&k=');
            return;
        } catch (e) {
            await new Promise((r) => setTimeout(r, 250));
        }
    }
    throw new Error('the server did not start on port ' + PORT);
};

const main = async () => {
    if (!process.env.MONG_URI) {
        console.log('MONG_URI is not set. Example: MONG_URI=mongodb://127.0.0.1:27017 npm test');
        process.exit(1);
    }
    // same server, separate database
    const uri = new URL(process.env.MONG_URI);
    uri.pathname = '/' + DB_NAME;
    const MONG_URI = uri.toString();

    const server = spawn(process.execPath, ['app.js'], {
        cwd: path.join(__dirname, '..'),
        env: {
            ...process.env, PORT: String(PORT), MONG_URI, JWT_SECRET: 'smoke-test-secret',
            STRIPE_SECRET_KEY: '', EMAIL_USER: '', EMAIL_TEST_APP_PSWO: '', OPENEXCHANGERATES_APP_ID: '',
        },
        stdio: ['ignore', 'ignore', 'inherit'],
    });
    mongoose.set('strictQuery', true);
    await mongoose.connect(MONG_URI);
    const db = mongoose.connection.db;

    try {
        await waitForServer();
        await run(db);
    } finally {
        server.kill();
        await db.dropDatabase();
        await mongoose.disconnect();
    }
    console.log('\npassed=' + passed + ' failed=' + failures.length);
    if (failures.length) {
        console.log('failed: ' + failures.join('; '));
        process.exit(1);
    }
};

const run = async (db) => {
    const { hashPassword } = require('../utils/password');
    let admin, instructor, instructor2, individual, individual2, corporate;
    let nodeCourse, algebraCourse, freeCourse;

    console.log('== sign up and log in');
    for (const type of ['instructor', 'individual', 'corporate']) {
        await check('sign up ' + type, async () => {
            const r = await post('/signup', { Email: type + '@example.test', Username: type + '-user', Password: PASSWORD, type });
            assert.strictEqual(r.data.message, 'you have signed up successfully');
        });
    }
    await check('sign up: duplicate email is rejected, also in another case', async () => {
        const r = await post('/signup', { Email: 'Individual@Example.test', Username: 'x', Password: PASSWORD, type: 'individual' });
        assert.strictEqual(r.status, 409);
        assert.strictEqual(r.data.message, 'this email is already used');
    });
    await check('sign up: short password, bad email and admin type are rejected', async () => {
        assert.strictEqual((await post('/signup', { Email: 'a@example.test', Username: 'a', Password: 'short', type: 'individual' })).status, 400);
        assert.strictEqual((await post('/signup', { Email: 'not-an-email', Username: 'a', Password: PASSWORD, type: 'individual' })).status, 400);
        assert.strictEqual((await post('/signup', { Email: 'b@example.test', Username: 'b', Password: PASSWORD, type: 'admin' })).status, 400);
    });
    await check('log in as instructor, individual and corporate trainee; token carries the role', async () => {
        instructor = await login('instructor@example.test');
        individual = await login('individual@example.test');
        corporate = await login('corporate@example.test');
        assert.deepStrictEqual([instructor.role, individual.role, corporate.role], ['instructor', 'individual', 'corporate']);
    });
    await check('log in: wrong password and unknown email answer 401 with the same message', async () => {
        const wrong = await post('/login', { email: 'individual@example.test', password: 'wrong-password' });
        assert.strictEqual(wrong.status, 401);
        assert.strictEqual(wrong.data.message, 'email or password is incorrect');
        const unknown = await post('/login', { email: 'nobody@example.test', password: PASSWORD });
        assert.strictEqual(unknown.status, 401);
        assert.strictEqual(unknown.data.message, wrong.data.message, 'unknown email and wrong password get the same answer');
    });
    await check('log in answer and stored account: no plain password', async () => {
        const r = await post('/login', { email: 'individual@example.test', password: PASSWORD });
        assert.ok(!('Password' in r.data.send.individual));
        const stored = await db.collection('individual_trainees').findOne({ Email: 'individual@example.test' });
        assert.ok(stored.Password.startsWith('$2'), 'the stored password is a bcrypt hash');
    });

    console.log('== auth middleware');
    await check('no token: protected routes answer 401', async () => {
        for (const [method, p] of [['GET', '/viewAllReportedProblems'], ['POST', '/addAdmin'], ['GET', '/viewcourses/' + instructor.id],
            ['GET', '/money/' + individual.id], ['POST', '/payment'], ['POST', '/reqrefund'], ['POST', '/setPromotion?Price=1&Discount=1'],
            ['GET', '/getinstructors'], ['POST', '/rateCourse'], ['GET', '/certificate']]) {
            const r = await call(method, p, { body: method === 'POST' ? {} : undefined });
            assert.strictEqual(r.status, 401, method + ' ' + p + ' answered ' + r.status);
        }
    });
    await check('bad or forged token answers 401', async () => {
        assert.strictEqual((await get('/money/' + individual.id, 'not-a-token')).status, 401);
        const forged = require('jsonwebtoken').sign({ id: individual.id, role: 'admin' }, 'another-secret');
        assert.strictEqual((await get('/viewAllReportedProblems', forged)).status, 401);
    });
    await check('wrong role answers 403', async () => {
        assert.strictEqual((await get('/viewAllReportedProblems', individual.token)).status, 403);
        assert.strictEqual((await post('/addAdmin', { Username: 'x', Email: 'x@example.test', Password: PASSWORD }, instructor.token)).status, 403);
        assert.strictEqual((await post('/instructor', { Username: 'x', Email: 'x@example.test', Password: PASSWORD }, individual.token)).status, 403);
        assert.strictEqual((await post('/createcourse/' + individual.id + '?' + query({ Title: 'x', Major: 'x', Hours: 1, Price: 1, ShortSummary: 'x' }), {}, individual.token)).status, 403);
        assert.strictEqual((await post('/setSpecificPromotion?Title=x&Discount=5', {}, corporate.token)).status, 403);
        assert.strictEqual((await post('/grantRefund', { index: 0 }, individual.token)).status, 403);
        assert.strictEqual((await post('/payment', {}, corporate.token)).status, 403);
    });
    await check('right role but another user\'s id answers 403', async () => {
        await post('/signup', { Email: 'individual2@example.test', Username: 'second', Password: PASSWORD, type: 'individual' });
        individual2 = await login('individual2@example.test');
        assert.strictEqual((await get('/money/' + individual.id, individual2.token)).status, 403);
        assert.strictEqual((await get('/getindividualTraineeCourses/' + individual.id, individual2.token)).status, 403);
        assert.strictEqual((await post('/reportITProblem/' + individual.id, { TypeOfProblem: 'Other', Problem: 'x' }, individual2.token)).status, 403);
    });
    await check('public routes need no token', async () => {
        assert.strictEqual((await get('/getCourses?filter=Title&k=')).status, 200);
        assert.strictEqual((await get('/currencyRate?countryCode=EGP')).status, 200);
        const root = await get('/');
        assert.strictEqual(root.status, 200);
        assert.strictEqual(root.data.status, 'ok');
    });

    console.log('== admin accounts');
    await check('first admin is created in the database; POST /addAdmin needs an admin', async () => {
        await db.collection('admins').insertOne({ Username: 'root', Email: 'admin@example.test', Password: await hashPassword(PASSWORD), CourseRequests: [], ReportedProblems: [] });
        admin = await login('admin@example.test');
        assert.strictEqual(admin.type, 'admin');
    });
    await check('admin adds an admin, an instructor and a corporate trainee, and they can log in', async () => {
        const a = await post('/addAdmin', { Username: 'admin2', Email: 'admin2@example.test', Password: PASSWORD }, admin.token);
        assert.strictEqual(a.status, 200);
        assert.ok(!('Password' in a.data));
        assert.strictEqual((await post('/instructor', { Username: 'inst2', Email: 'inst2@example.test', Password: PASSWORD }, admin.token)).status, 200);
        assert.strictEqual((await post('/corporateTrainee', { Username: 'corp2', Email: 'corp2@example.test', Password: PASSWORD }, admin.token)).status, 200);
        assert.strictEqual((await login('admin2@example.test')).type, 'admin');
        instructor2 = await login('inst2@example.test');
        assert.strictEqual(instructor2.type, 'instructor');
        assert.strictEqual((await login('corp2@example.test')).type, 'corporate');
    });
    await check('admin cannot add an account with a used email or without one', async () => {
        assert.strictEqual((await post('/instructor', { Username: 'dup', Email: 'individual@example.test', Password: PASSWORD }, admin.token)).status, 400);
        assert.strictEqual((await post('/addAdmin', { Username: 'nomail', Password: PASSWORD }, admin.token)).status, 400);
    });

    console.log('== passwords');
    await check('change password: wrong old password is refused, right one works', async () => {
        const body = { username: 'individual2@example.test', oldPassword: 'bad', newPassword: 'new-smoke-pass-2' };
        const wrong = await post('/api/query1', body);
        assert.strictEqual(wrong.data.message, 'the email or the current password is incorrect');
        const unknown = await post('/api/query1', { ...body, username: 'nobody@example.test' });
        assert.strictEqual(unknown.data.message, wrong.data.message, 'an unknown email gets the same answer');
        assert.strictEqual((await post('/api/query1', { ...body, oldPassword: PASSWORD })).data.message, 'it is changed correctly');
        assert.strictEqual((await post('/login', { email: 'individual2@example.test', password: PASSWORD })).status, 401);
        assert.strictEqual((await login('individual2@example.test', 'new-smoke-pass-2')).type, 'individual');
    });
    await check('forgot password without mail settings answers 503 for known and unknown emails and keeps the password', async () => {
        const known = await post('/api/email', { email: 'individual@example.test' });
        const unknown = await post('/api/email', { email: 'nobody@example.test' });
        assert.strictEqual(known.status, 503);
        assert.strictEqual(known.data.message, 'the email could not be sent');
        assert.deepStrictEqual([unknown.status, unknown.data], [known.status, known.data], 'the answer does not depend on the email');
        assert.strictEqual((await login('individual@example.test')).type, 'individual');
    });

    console.log('== courses');
    const createCourse = (who, fields, subtitles = []) => {
        const q = new URLSearchParams(fields);
        subtitles.forEach((s) => q.append('Subtitles', s));
        return post('/createcourse/' + who.id + '?' + q, {}, who.token);
    };
    await check('instructor creates courses', async () => {
        const a = await createCourse(instructor2, { Title: 'Intro to Node', Major: 'CS', Hours: 10, Price: 100, Discount: 0, ShortSummary: 'Node basics' }, ['Basics', 'Express']);
        assert.strictEqual(a.status, 200);
        assert.strictEqual(a.data.Course.length, 1);
        const b = await createCourse(instructor2, { Title: 'Algebra', Major: 'Math', Hours: 5, Price: 40, ShortSummary: 'Algebra basics' });
        assert.strictEqual(b.data.Course.length, 2);
        assert.strictEqual(b.data.created.Discount, '0');
        const c = await createCourse(instructor, { Title: 'Study Skills', Major: 'General', Hours: 2, Price: 0, ShortSummary: 'A free course' });
        assert.strictEqual(c.status, 200);
    });
    await check('create course: missing or invalid fields answer 400', async () => {
        assert.strictEqual((await createCourse(instructor2, { Title: 'No price', Major: 'CS', Hours: 3, ShortSummary: 'x' })).status, 400);
        assert.strictEqual((await createCourse(instructor2, { Title: 'Bad discount', Major: 'CS', Hours: 3, Price: 5, Discount: 150, ShortSummary: 'x' })).status, 400);
        assert.strictEqual((await createCourse(instructor2, { Major: 'CS', Hours: 3, Price: 5, ShortSummary: 'x' })).status, 400);
    });
    await check('instructor cannot create a course for another instructor', async () => {
        const r = await post('/createcourse/' + instructor2.id + '?' + query({ Title: 'x', Major: 'x', Hours: 1, Price: 1, ShortSummary: 'x' }), {}, instructor.token);
        assert.strictEqual(r.status, 403);
    });
    await check('instructor views and filters own courses', async () => {
        const own = await get('/viewcourses/' + instructor2.id, instructor2.token);
        assert.deepStrictEqual([...own.data.Courses].sort(), ['Algebra', 'Intro to Node']);
        assert.strictEqual(own.data.CourseList.length, 2);
        const bySubject = await get('/filtercourse/' + instructor2.id + '?Major=CS', instructor2.token);
        assert.deepStrictEqual(bySubject.data.map((c) => c.Title), ['Intro to Node']);
        const byPrice = await get('/filtercoursebyprice/' + instructor2.id + '?Price=40', instructor2.token);
        assert.deepStrictEqual(byPrice.data.map((c) => c.Title), ['Algebra']);
    });
    await check('catalogue search: title (any case), subject, instructor, price, special characters', async () => {
        const titles = async (q) => (await get('/getCourses?' + query(q))).data[0].Course.map((c) => c.Title).sort();
        const byTitle = await get('/getCourses?filter=Title&k=node');
        assert.deepStrictEqual(byTitle.data[0].Course.map((c) => c.Title), ['Intro to Node']);
        assert.deepStrictEqual(byTitle.data[0].Course[0].username, ['inst2']);
        nodeCourse = byTitle.data[0].Course[0]._id;
        algebraCourse = (await get('/getCourses?filter=Title&k=Algebra')).data[0].Course[0]._id;
        freeCourse = (await get('/getCourses?filter=Title&k=Study')).data[0].Course[0]._id;
        assert.deepStrictEqual(await titles({ filter: 'Major', k: 'Math' }), ['Algebra']);
        assert.deepStrictEqual(await titles({ filter: 'Instructor', k: 'inst2' }), ['Algebra', 'Intro to Node']);
        assert.deepStrictEqual(await titles({ filter: 'Price', k: '50' }), ['Algebra', 'Study Skills']);
        assert.strictEqual((await titles({ filter: 'Title', k: '' })).length, 3);
        assert.deepStrictEqual(await titles({ filter: 'Title', k: '(((' }), []);
    });
    await check('course details; unknown course answers 404', async () => {
        const r = await get('/getCourse/' + nodeCourse);
        assert.strictEqual(r.data.Title, 'Intro to Node');
        assert.strictEqual(r.data.Price, 100);
        assert.deepStrictEqual(r.data.Subtitles, ['Basics', 'Express']);
        assert.strictEqual((await get('/getCourse/000000000000000000000000')).status, 404);
        assert.strictEqual((await get('/getCourse/nonsense')).status, 404);
    });
    await check('instructor edits discount and preview video of own courses only', async () => {
        const latest = await post('/editDiscount/' + instructor2.id + '?Discount=10', {}, instructor2.token);
        assert.strictEqual(latest.data.Title, 'Algebra');
        assert.strictEqual(latest.data.Discount, '10');
        const chosen = await post('/editDiscount/' + instructor2.id + '?Discount=5&courseId=' + nodeCourse, {}, instructor2.token);
        assert.strictEqual(chosen.data.Title, 'Intro to Node');
        assert.strictEqual((await post('/editDiscount/' + instructor.id + '?Discount=5&courseId=' + nodeCourse, {}, instructor.token)).status, 403);
        assert.strictEqual((await post('/editDiscount/' + instructor2.id + '?Discount=500', {}, instructor2.token)).status, 400);
        const video = await post('/addurl/' + instructor2.id + '?' + query({ URL: 'https://example.test/video', courseId: nodeCourse }), {}, instructor2.token);
        assert.strictEqual(video.data.PreviewLink, 'https://example.test/video');
        assert.deepStrictEqual((await get('/getSubtitle/' + instructor2.id + '?courseId=' + nodeCourse, instructor2.token)).data, ['Basics', 'Express']);
    });
    await check('instructor edits email and biography; answer has no password', async () => {
        const bio = await post('/editBiography/' + instructor2.id + '?Biography=' + encodeURIComponent('Teaches CS'), {}, instructor2.token);
        assert.strictEqual(bio.data.Biography, 'Teaches CS');
        assert.ok(!('Password' in bio.data));
        assert.strictEqual((await post('/editEmail/' + instructor2.id + '?Email=individual@example.test', {}, instructor2.token)).status, 409);
        const mail = await post('/editEmail/' + instructor2.id + '?Email=inst2-new@example.test', {}, instructor2.token);
        assert.strictEqual(mail.data.Email, 'inst2-new@example.test');
        assert.strictEqual((await login('inst2-new@example.test')).type, 'instructor');
    });

    console.log('== promotions (admin)');
    await check('admin sets a promotion on one course and by price', async () => {
        const one = await post('/setSpecificPromotion?' + query({ Title: 'Intro to Node', Discount: 25 }), {}, admin.token);
        assert.strictEqual(one.data.modifiedCount, 1);
        const course = (await get('/getCourse/' + nodeCourse)).data;
        assert.deepStrictEqual([course.Price, course.Discount], [100, '25']);
        const many = await post('/setPromotion?Price=40&Discount=50', {}, admin.token);
        assert.strictEqual(many.data.modifiedCount, 1);
        assert.strictEqual((await get('/getCourse/' + algebraCourse)).data.Discount, '50');
        assert.strictEqual((await post('/setPromotion?Price=40&Discount=101', {}, admin.token)).status, 400);
        assert.strictEqual((await get('/viewAllCourses', admin.token)).data.length, 3);
    });
    await check('MongoDB operators in query or body values are refused (no operator injection)', async () => {
        const before = (await get('/viewAllCourses', admin.token)).data.map((c) => c.Discount);
        // Express parses ?Title[$ne]=x into { $ne: 'x' }, which would match every course
        assert.strictEqual((await post('/setSpecificPromotion?Title[$ne]=x&Discount=5', {}, admin.token)).status, 400);
        assert.strictEqual((await post('/setPromotion?Price[$gt]=0&Discount=5', {}, admin.token)).status, 400);
        assert.deepStrictEqual((await get('/viewAllCourses', admin.token)).data.map((c) => c.Discount), before, 'no discount changed');
        const byName = await get('/searchcourseName/' + instructor2.id + '?Name[$ne]=x', instructor2.token);
        assert.deepStrictEqual([byName.status, byName.data], [200, []]);
        // the same in JSON bodies: an object is never accepted as email, password or id
        assert.strictEqual((await post('/login', { email: { $ne: '' }, password: { $ne: '' } })).status, 401);
    });

    console.log('== payment and enrolment (individual trainee)');
    await check('paid course without Stripe settings fails cleanly and does not enrol', async () => {
        const r = await post('/payment', { product: { _id: nodeCourse, Price: 0.01 }, token: { id: 'tok_x', email: 'a@example.test' } }, individual.token);
        assert.strictEqual(r.status, 503);
        const mine = await get('/getindividualTraineeCourses/' + individual.id, individual.token);
        assert.deepStrictEqual(mine.data[0].Course, []);
    });
    await check('a course that costs 0 is added without a card', async () => {
        assert.strictEqual((await post('/payment', { courseId: freeCourse }, individual.token)).status, 200);
        assert.strictEqual((await post('/payment', { courseId: freeCourse }, individual.token)).status, 400, 'second enrolment is refused');
        const mine = await get('/getindividualTraineeCourses/' + individual.id, individual.token);
        assert.deepStrictEqual(mine.data[0].Course.map((c) => c.Title), ['Study Skills']);
    });
    await check('(test setup) enrol the trainee in a paid course directly in the database', async () => {
        await db.collection('individual_trainees').updateOne({ Email: 'individual@example.test' }, { $push: { Course: new mongoose.Types.ObjectId(nodeCourse) } });
        const mine = await get('/getindividualTraineeCourses/' + individual.id, individual.token);
        assert.strictEqual(mine.data[0].Course.length, 2);
    });

    console.log('== ratings');
    await check('only enrolled trainees rate; the course keeps the average', async () => {
        assert.strictEqual((await post('/rateCourse', { id: nodeCourse, rate: 5 }, individual2.token)).status, 403);
        assert.strictEqual((await post('/rateCourse', { id: nodeCourse, rate: 9 }, individual.token)).status, 400);
        assert.strictEqual((await post('/rateCourse', { id: nodeCourse, rate: 5, review: 'Clear and short' }, individual.token)).status, 200);
        const second = await post('/rateCourse', { id: nodeCourse, rate: 4 }, individual.token);
        assert.strictEqual(second.data.Rating, 4.5);
        const rated = (await get('/getCourses?filter=Rating&k=4')).data[0].Course.map((c) => c.Title);
        assert.deepStrictEqual(rated, ['Intro to Node']);
    });
    await check('trainee rates the instructor; instructor sees ratings and reviews', async () => {
        assert.strictEqual((await post('/rateInstructor', { id: nodeCourse, rate: 4, review: 'Helpful' }, individual.token)).data.instructors, 1);
        assert.deepStrictEqual((await get('/viewMyRatings/' + instructor2.id, instructor2.token)).data.Rating, [4]);
        assert.deepStrictEqual((await get('/viewMyReviews/' + instructor2.id, instructor2.token)).data.Reviews, ['Helpful']);
        assert.deepStrictEqual((await get('/viewMySalary/' + instructor2.id, instructor2.token)).data.NetProfit, []);
    });

    console.log('== reported problems');
    let problemId, corporateProblemId;
    await check('each role reports a problem and sees its status', async () => {
        const it = await post('/reportITProblem/' + individual.id, { TypeOfProblem: 'Technical', Problem: 'video does not load' }, individual.token);
        assert.strictEqual(it.data.ReportedProblems.length, 1);
        assert.strictEqual((await post('/reportCTProblem/' + corporate.id, { TypeOfProblem: 'Financial', Problem: 'wrong invoice' }, corporate.token)).status, 200);
        assert.strictEqual((await post('/reportAProblem/' + instructor.id, { TypeOfProblem: 'Other', Problem: 'cannot edit bio' }, instructor.token)).status, 200);
        const mine = (await get('/viewITReportedProblems/' + individual.id, individual.token)).data.ReportedProblems;
        assert.deepStrictEqual([mine[0].Status, mine[0].MarkedAs], ['unresolved', 'unseen']);
        problemId = mine[0]._id;
        corporateProblemId = (await get('/viewCTReportedProblems/' + corporate.id, corporate.token)).data.ReportedProblems[0]._id;
        assert.strictEqual((await get('/viewReportedProblems/' + instructor.id, instructor.token)).data.ReportedProblems[0].Status, 'unresolved');
    });
    await check('only the reporter can follow up', async () => {
        assert.strictEqual((await post('/followUpProblem/' + problemId, { FollowUp: 'not mine' }, corporate.token)).status, 403);
        const r = await post('/followUpProblem/' + problemId, { FollowUp: 'still broken' }, individual.token);
        assert.deepStrictEqual(r.data.FollowUps, ['still broken']);
    });
    await check('admin sees all problems with the reporter, marks one pending and resolves one', async () => {
        const all = await get('/viewAllReportedProblems', admin.token);
        assert.strictEqual(all.data.length, 3);
        assert.strictEqual(all.data.find((p) => p._id === problemId).reporter.Username, 'individual-user');
        assert.strictEqual((await post('/pendingProblem', { id: corporateProblemId }, admin.token)).data.Status, 'Pending');
        const resolved = await post('/resolveProblem', { id: problemId }, admin.token);
        assert.deepStrictEqual([resolved.data.Status, resolved.data.MarkedAs], ['Resolved', 'Seen']);
        const after = (await get('/viewAllReportedProblems', admin.token)).data.map((p) => p.Status).sort();
        assert.deepStrictEqual(after, ['Pending', 'Resolved', 'unresolved']);
        assert.strictEqual((await get('/viewITReportedProblems/' + individual.id, individual.token)).data.ReportedProblems[0].Status, 'Resolved');
        assert.strictEqual((await post('/followUpProblem/' + problemId, { FollowUp: 'again' }, individual.token)).status, 400);
    });

    console.log('== corporate access requests');
    await check('corporate trainee requests access once; admin grants it', async () => {
        const first = await post('/Requestaccess/' + corporate.id + '/' + nodeCourse, {}, corporate.token);
        assert.strictEqual(first.data.modifiedCount, 2, 'stored on both admins');
        assert.strictEqual((await post('/Requestaccess/' + corporate.id + '/' + nodeCourse, {}, corporate.token)).status, 400);
        assert.strictEqual((await post('/Requestaccess/' + corporate.id + '/' + nodeCourse, {}, individual.token)).status, 403);
        const requests = await get('/viewRequestedCourses/' + admin.id, admin.token);
        assert.deepStrictEqual(requests.data.map((x) => x.text), ['corporate-user has requested access to Intro to Node Course']);
        assert.strictEqual((await post('/GiveAccess/' + admin.id, { index: 0 }, admin.token)).status, 200);
        assert.strictEqual((await get('/viewRequestedCourses/' + admin.id, admin.token)).data.length, 0);
        const mine = await get('/getcorporateTraineeCourses/' + corporate.id, corporate.token);
        assert.deepStrictEqual(mine.data[0].Course.map((c) => c.Title), ['Intro to Node']);
    });

    console.log('== refunds and wallet');
    await check('refund only for a course the trainee has, and only once', async () => {
        assert.strictEqual((await post('/reqrefund', { id: algebraCourse }, individual.token)).status, 400);
        assert.strictEqual((await post('/reqrefund', { id: nodeCourse }, individual.token)).data.message, 'request sent successfully');
        assert.strictEqual((await post('/reqrefund', { id: nodeCourse }, individual.token)).status, 400);
    });
    await check('admin grants the refund: discounted price goes to the wallet, course is removed', async () => {
        const list = await get('/viewRefundRequests', admin.token);
        assert.strictEqual(list.data.length, 1);
        assert.deepStrictEqual([list.data[0].course.Title, list.data[0].trainee.Email], ['Intro to Node', 'individual@example.test']);
        const granted = await post('/grantRefund', { index: 0 }, admin.token);
        assert.strictEqual(granted.data.Wallet, '75.00', 'price 100 with the 25% promotion');
        assert.strictEqual((await get('/money/' + individual.id, individual.token)).data, '75.00');
        assert.strictEqual((await get('/viewRefundRequests', admin.token)).data.length, 0);
        const mine = await get('/getindividualTraineeCourses/' + individual.id, individual.token);
        assert.deepStrictEqual(mine.data[0].Course.map((c) => c.Title), ['Study Skills']);
        assert.strictEqual((await post('/grantRefund', { index: 0 }, admin.token)).status, 400);
    });

    console.log('== certificates and leftovers');
    await check('trainee downloads the certificate text; mail without settings fails cleanly', async () => {
        const text = await get('/certificate', individual.token);
        assert.strictEqual(text.status, 200);
        assert.ok(String(text.data).includes('Certificate of Completion'));
        assert.strictEqual((await post('/api/congrats', {}, individual.token)).status, 503);
        assert.strictEqual((await get('/certificate', instructor.token)).status, 403);
    });
    await check('deleted account: its token stops working', async () => {
        await db.collection('individual_trainees').deleteOne({ Email: 'individual2@example.test' });
        assert.strictEqual((await get('/money/' + individual2.id, individual2.token)).status, 401);
    });
    await check('unknown path answers 404 JSON; server still answers', async () => {
        const r = await get('/no-such-route');
        assert.strictEqual(r.status, 404);
        assert.strictEqual(r.data.error, 'not found');
        assert.strictEqual((await get('/getCourses?filter=Title&k=Node')).status, 200);
    });
};

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
