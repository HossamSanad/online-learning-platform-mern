require('dotenv').config()
const Routes = require('./routes/routes')
const express = require('express');
const stripe=require('stripe')(process.env.STRIPE_SECRET_KEY)
const uuid=require("uuid").v4
var compression = require('compression')
require('express-async-errors');
const mongoose = require('mongoose')
const Course = require('./models/Courses');
const Requestt=require('./models/Requestt');
var path = require('path');
const Corporate_trainee = require('./models/Corporate_trainee')
const Individual_trainee = require('./models/Individual_trainee')
const Instructor = require('./models/Instructor');
const fetch = require("node-fetch");
var fx = require("money");
const cors = require("cors");
const { hashPassword, checkPassword } = require('./utils/password');
const { discountedPrice, escapeRegex } = require('./utils/price');
const { findAccountByEmail, normalizeEmail, isValidEmail, MIN_PASSWORD_LENGTH } = require('./utils/accounts');
const { MODELS, signToken, secretProblem, requireRole, requireSelf } = require('./middleware/auth');
// key for the currency feature comes from the environment (see .env.example)
const EXCHANGE_RATES_URL = 'https://openexchangerates.org/api/latest.json?app_id=' + (process.env.OPENEXCHANGERATES_APP_ID || '');
// address of the React app, used in the password-reset mail
const APP_URL = process.env.APP_URL || 'http://localhost:3000';

// Exchange rates are fetched at most once an hour. Before, every price on every page
// triggered its own request to openexchangerates.org.
let ratesCache = { at: 0, data: null };
const getRates = async () => {
    if (!process.env.OPENEXCHANGERATES_APP_ID) return null;
    if (ratesCache.data && Date.now() - ratesCache.at < 60 * 60 * 1000) return ratesCache.data;
    try {
        const response = await fetch(EXCHANGE_RATES_URL);
        const data = await response.json();
        if (!data || !data.rates) throw new Error((data && data.description) || 'no rates in the answer');
        ratesCache = { at: Date.now(), data };
        return data;
    } catch (e) {
        console.log("currency conversion is not available:", e.message || e);
        return null;
    }
}
// amount converted between two currency codes, or null when no rates are available
const convertCurrency = async (amount, from, to) => {
    const exchange = await getRates();
    if (!exchange) return null;
    fx.base = exchange.base;
    fx.rates = exchange.rates;
    try {
        const value = fx(Number(amount)).from(from).to(to);
        return Number.isFinite(value) ? value : null;
    } catch (e) {
        return null;
    }
}
// A placeholder such as "<long random string>" or "changeme" is publicly known, so tokens
// signed with it could be forged by anyone. The server does not start with one.
if (secretProblem) {
    console.error(secretProblem)
    process.exit(1)
}
const app = express()
app.use(cors());
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(compression({ filter: shouldCompress }))
function shouldCompress(req, res) {
    if (req.headers['x-no-compression']) {
        // don't compress responses with this request header
        return false
    }

    // fallback to standard filter function
    return compression.filter(req, res)
}

//connect to db
mongoose.set('strictQuery', true) // the Mongoose 6 default, set explicitly to silence its start-up warning
mongoose.connect(process.env.MONG_URI)
    .then(() => {
        app.listen(process.env.PORT, () => {
            console.log("Listening on port ", process.env.PORT)
        })
    })
    .catch((error) => {
        console.log(error)
    })
app.use('/', Routes)

// select country: each account type stores the country chosen in the navbar
const setCountry = (Model) => async (req, res) => {
    const country = typeof req.body.dropdownitem === 'string' ? req.body.dropdownitem.trim() : '';
    if (!country) {
        return res.status(400).json({ error: "dropdownitem (the country) is required" })
    }
    const edit = await Model.findByIdAndUpdate(req.params.id, { Country: country }, { new: true }).select('-Password');
    res.status(200).json(edit)
}
app.patch('/Instructor/:id', requireRole('instructor'), requireSelf('id'), setCountry(Instructor))
app.patch('/CorporateTrainee/:id', requireRole('corporate'), requireSelf('id'), setCountry(Corporate_trainee))
app.patch('/IndividualTrainee/:id', requireRole('individual'), requireSelf('id'), setCountry(Individual_trainee))

//view course price
const findCourseOr404 = async (req, res) => {
    const id = req.params.id;
    const data = mongoose.Types.ObjectId.isValid(id) ? await Course.findById(id).populate({
        path: 'Instructor_id',
        model: 'Instructor',
        select: 'Username Biography Rating'
    }) : null;
    if (!data) {
        res.status(404).json({ error: "no such course" });
    }
    return data;
}
app.get("/getCoursePrice/:id", async (req, res) => {
    const data = await findCourseOr404(req, res);
    if (data) res.status(200).json(data.Price);
});
app.get("/getCourse/:id", async (req, res) => {
    const data = await findCourseOr404(req, res);
    if (data) res.status(200).json(data);
});
// Refund flow:
//   1. An individual trainee asks for a refund of a course they are enrolled in (this route).
//      The request is stored as a [trainee id, course id] pair in the single Requestt document.
//   2. An admin sees the open requests (GET /viewRefundRequests) and grants one
//      (POST /grantRefund, AdminController). Granting removes the course from the trainee
//      and adds the course's current discounted price to the trainee's wallet.
// The card is never refunded through Stripe; the money only moves to the wallet.
app.post("/reqrefund", requireRole('individual'), async(req,res)=>{
    const {id} = req.body
    // the trainee is always the logged-in user; a myid in the body is ignored
    const myid = req.user.id
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({message: "course id is required"})
    }
    if (!(await Individual_trainee.exists({_id: myid, Course: id}))) {
        return res.status(400).json({message: "you are not enrolled in this course"})
    }

    // all refund requests live in one Requestt document; create it on first use
    let data=await Requestt.findOne({},' refund');
    if (!data) {
        data = await Requestt.create({refund: []});
    }
    var refundd=data.refund;
    if (refundd.some((pair) => String(pair[0]) === myid && String(pair[1]) === String(id))) {
        return res.status(400).json({message: "a refund for this course was already requested"})
    }
    const newrefund=[myid,id];
    refundd.push(newrefund);
    await Requestt.findByIdAndUpdate(data._id,{refund:refundd})
    return res.json({message: "request sent successfully"})
})
//view all the titles of the courses available including the total hours of the course and course rating
// Course catalogue, open to guests.
// filter = Title | Major | Price | Rating | Instructor (default), k = the search value:
//   Title, Major, Instructor: courses whose title / subject / instructor name contains k (any case)
//   Price:  courses that cost at most k, k given in currency c (converted to USD when rates are available)
//   Rating: courses rated at least k
// An empty k lists all courses. The answer keeps the 2022 shape: [{ Course: [...] }].
const COURSE_CARD_FIELDS = ' Title Hours Rating Major Price Discount ShortSummary ';
app.get('/getCourses', async (req, res) => {
    const Filter = req.query.filter + "";
    const k = req.query.k === undefined ? '' : String(req.query.k).trim();
    const c = req.query.c;
    // the search text is escaped: it is user input and must not be run as a regular expression
    const contains = { $regex: escapeRegex(k), $options: 'i' };
    let query = {};
    switch (Filter) {
        case "Title":
            query = { Title: contains };
            break;
        case "Major":
            query = { Major: contains };
            break;
        case "Price":
            if (k !== '' && !isNaN(Number(k))) {
                let max = Number(k);
                // without a working exchange-rate key the limit is taken as USD
                if (c && c !== 'USD') {
                    const usd = await convertCurrency(max, c, 'USD');
                    if (usd !== null) max = usd;
                }
                query = { Price: { $lte: max } };
            }
            break;
        case "Rating":
            if (k !== '' && !isNaN(Number(k))) {
                query = { Rating: { $gte: Number(k) } };
            }
            break;
        default:
            if (k !== '') {
                const instructors = await Instructor.find({ Username: contains }, '_id');
                query = { Instructor_id: { $in: instructors.map((i) => i._id) } };
            }
    }
    const result = await Course.find(query, COURSE_CARD_FIELDS).populate({
        path: 'Instructor_id',
        model: 'Instructor',
        select: 'Username'
    });
    const courses = result.map((item) => ({
        _id: item._id,
        Hours: item.Hours,
        Rating: item.Rating,
        Title: item.Title,
        Major: item.Major,
        Price: item.Price,
        Discount: item.Discount,
        ShortSummary: item.ShortSummary,
        username: (item.Instructor_id || []).filter(Boolean).map((s) => s.Username)
    }));
    res.status(200).json([{ Course: courses }]);
})
app.get('/getCourses/Subject', async (req, res) => {
    const result = await Course.find({}, ' Title Hours Rating ');

    res.status(200).json(result);

})
app.get('/FilterCourses', async (req, res) => {
    // only plain values on known fields: the body must not carry MongoDB operators
    const query = {};
    for (const field of ['Title', 'Major', 'Price', 'Hours', 'Rating']) {
        const value = (req.body || {})[field];
        if (typeof value === 'string' || typeof value === 'number') query[field] = value;
    }
    const result = await Course.find(query);

    res.status(200).json(result);


})

// Ratings. Only trainees who have the course can rate it or its instructors.
// The course keeps every rating in Ratings and their average in Rating
// (the 2022 code overwrote Rating with the latest value).
const average = (numbers) => Math.round((numbers.reduce((a, b) => a + b, 0) / numbers.length) * 10) / 10;
const parseRating = async (req, res) => {
    const { id } = req.body;
    const rate = Number(req.body.rate);
    if (!(rate >= 1 && rate <= 5)) {
        res.status(400).json({ message: "please choose a rate" });
        return null;
    }
    const course = mongoose.Types.ObjectId.isValid(id) ? await Course.findById(id) : null;
    if (!course) {
        res.status(404).json({ message: "no such course" });
        return null;
    }
    if (!(await MODELS[req.user.role].exists({ _id: req.user.id, Course: course._id }))) {
        res.status(403).json({ message: "you can only rate a course you are enrolled in" });
        return null;
    }
    const review = typeof req.body.review === 'string' ? req.body.review.trim().slice(0, 1000) : '';
    return { course, rate, review };
}
app.post('/rateCourse', requireRole('individual', 'corporate'), async (req, res) => {
    const input = await parseRating(req, res);
    if (!input) return;
    const { course, rate, review } = input;
    const ratings = [...(course.Ratings || []), rate];
    const update = { $push: { Ratings: rate }, $set: { Rating: average(ratings) } };
    if (review) update.$push.Reviews = review;
    await Course.findByIdAndUpdate(course._id, update);
    res.json({ message: "rating has changed successfully", Rating: average(ratings) });
})
// same body as /rateCourse: { id: course id, rate: 1..5, review: optional text }
app.post('/rateInstructor', requireRole('individual', 'corporate'), async (req, res) => {
    const input = await parseRating(req, res);
    if (!input) return;
    const { course, rate, review } = input;
    const instructors = await Instructor.find({ _id: { $in: course.Instructor_id } });
    for (const instructor of instructors) {
        const ratings = [...(instructor.Ratings || []), rate];
        const update = { $push: { Ratings: rate }, $set: { Rating: average(ratings) } };
        if (review) update.$push.Reviews = review;
        await Instructor.findByIdAndUpdate(instructor._id, update);
    }
    res.json({ message: "rating has changed successfully", instructors: instructors.length });
})

const traineeCourses = (Model) => async (req, res) => {
    const result = await Model.findById(req.params.id, 'Course').populate({
        path: 'Course',
        model: 'Courses',
        select: COURSE_CARD_FIELDS
    });
    res.status(200).json([result]);
}
app.get('/getindividualTraineeCourses/:id', requireRole('individual'), requireSelf('id'), traineeCourses(Individual_trainee))
app.get('/getcorporateTraineeCourses/:id', requireRole('corporate'), requireSelf('id'), traineeCourses(Corporate_trainee))

// Change password: the user gives the email, the current password and the new one.
// No login is needed: the current password is the proof, and the page is also reached
// from the password-reset mail with the temporary password.
// The three paths are kept from 2022 (instructor, individual, corporate); each now
// accepts any account type.
const changePassword = async (req, res) => {
    const {username, oldPassword, newPassword} = req.body
    if (!newPassword || String(newPassword).length < MIN_PASSWORD_LENGTH) {
        return res.send({message: 'the new password needs at least ' + MIN_PASSWORD_LENGTH + ' characters'})
    }
    // one answer for an unknown email and a wrong password (see /login)
    const found = await findAccountByEmail(username)
    if (!found || !(await checkPassword(oldPassword, found.account.Password))) {
        return res.send({message: 'the email or the current password is incorrect'})
    }
    await found.Model.updateOne({_id: found.account._id}, {Password: await hashPassword(newPassword)})
    res.send({message: 'it is changed correctly'})
}
app.post('/api/query', changePassword)
app.post('/api/query1', changePassword)
app.post('/api/query2', changePassword)

// Rate from USD to one currency, so the React app converts all prices itself with one request.
// rate is 1 and code is USD when no exchange-rate key is configured.
app.get('/currencyRate', async (req, res) => {
    const code = String(req.query.countryCode || 'USD').toUpperCase();
    const rate = code === 'USD' ? 1 : await convertCurrency(1, 'USD', code);
    if (rate === null) {
        return res.status(200).json({ code: 'USD', rate: 1, converted: false });
    }
    res.status(200).json({ code, rate, converted: true });
})
app.get('/currency',async(req,res)=>{
    const price = req.query.price;
    const countryCode=req.query.countryCode;
    let result=0;
    if (price != "FREE") {
        // without a working exchange-rate key the price is shown in USD
        const converted = await convertCurrency(price, 'USD', countryCode);
        result = converted === null ? price + 'USD' : converted.toFixed(2) + '' + countryCode;
    }
    res.status(200).json(result);
})

// Login. The email is looked up in the four account collections. The token carries the
// account id and role and is checked on later requests by middleware/auth.js.
const LOGIN_FAILED = "email or password is incorrect";
const LOGIN_KEYS = { instructor: 'instructor', admin: 'admin', corporate: 'Corporate', individual: 'individual' };
app.post("/login", async (req, res) => {
    const {email, password} = req.body
    // one answer for an unknown email and a wrong password, so the login form
    // does not tell a visitor which emails have an account
    const found = email && password ? await findAccountByEmail(email) : null
    if (!found || !(await checkPassword(password, found.account.Password))) {
        return res.status(401).json({message: LOGIN_FAILED})
    }
    const token = signToken(found.account.id, found.role)
    found.account.Password = undefined
    const send = {[LOGIN_KEYS[found.role]]: found.account, token: token}
    return res.json({message: "login is completed successfully", type: found.role, send})
})

// Public sign-up for instructors and trainees. Admins are only created by another admin
// (POST /addAdmin) or with "npm run create-admin".
app.post('/signup', async(req, res) => {
    const {Username, type} = req.body
    const Email = normalizeEmail(req.body.Email)
    if (!Email || !Username || !req.body.Password) {
        return res.status(400).json({message: "please fill the required data"})
    }
    if (!isValidEmail(Email)) {
        return res.status(400).json({message: "please enter a valid email"})
    }
    if (String(req.body.Password).length < MIN_PASSWORD_LENGTH) {
        return res.status(400).json({message: "the password needs at least " + MIN_PASSWORD_LENGTH + " characters"})
    }
    const SIGNUP_MODELS = { instructor: Instructor, corporate: Corporate_trainee, individual: Individual_trainee }
    if (!SIGNUP_MODELS[type]) {
        return res.status(400).json({message: "please choose an account type"})
    }
    if (await findAccountByEmail(Email)) {
        return res.status(409).json({message: "this email is already used"})
    }
    const Password = await hashPassword(req.body.Password)
    await SIGNUP_MODELS[type].create({Email, Username, Password,});
    return res.json({message: "you have signed up successfully"});
})

app.get('/money/:id', requireRole('individual'), requireSelf('id'), async(req, res) => {
    const data = await Individual_trainee.findById(req.params.id,'-_id Wallet')
    res.status(200).json(data.Wallet || "0.00");
})

const nodemailer = require('nodemailer')

let mailTransporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_TEST_APP_PSWO
    }
})
const mailConfigured = () => Boolean(process.env.EMAIL_USER && process.env.EMAIL_TEST_APP_PSWO)


// Forgot password. Passwords are stored hashed, so the old one cannot be mailed.
// A temporary password is generated, stored (hashed) and mailed with the link to the change-password page.
// The three paths are kept from 2022; each now accepts any account type.
// The answer is the same whether or not the email belongs to an account, so the form
// cannot be used to find out who is registered. Without mail settings it answers 503.
const RESET_ANSWER = 'if an account with this email exists, a temporary password was sent to it';
const sendPasswordReset = async (req, res) => {
    const {email} = req.body
    if (!mailConfigured()) {
        return res.status(503).send({message: 'the email could not be sent'})
    }
    const found = await findAccountByEmail(email)
    if (!found) {
        return res.send({message: RESET_ANSWER})
    }
    const pass = require('crypto').randomBytes(6).toString('hex')

    const message = 'your temporary password is ' + pass + '. follow the link to change your password ' + APP_URL + '/P'
    let details = {
        from : process.env.EMAIL_USER,
        to: found.account.Email,
        subject: "password reset",
        text: message
    }

    mailTransporter.sendMail(details, async (err) => {
        if(err) {
            // the failure is only logged: answering differently here would again reveal
            // that the email has an account. The password stays unchanged.
            console.error('password reset mail failed: ' + err.message)
        }
        else
        {
            // only replace the password once the mail has really been sent
            await found.Model.updateOne({_id: found.account._id}, {Password: await hashPassword(pass)})
        }
        res.send({message: RESET_ANSWER})
    })
}
app.post('/api/email', sendPasswordReset)
app.post('/api/email1', sendPasswordReset)
app.post('/api/email2', sendPasswordReset)

// Certificate by mail. It always goes to the address of the logged-in trainee;
// before, any caller could have the server mail any address.
app.post('/api/congrats', requireRole('individual', 'corporate'), async (req, res) => {
    const account = await MODELS[req.user.role].findById(req.user.id, 'Email')
    if (!account || !account.Email) {
        return res.status(400).json({message: "your account has no email address"})
    }
    if (!mailConfigured()) {
        return res.status(503).json({message: "the email could not be sent"})
    }
    let details = {
        from : process.env.EMAIL_USER,
        to: account.Email,
        subject: "Your course certificate",
        cc: process.env.EMAIL_CC || undefined,
        text: "Congratulations on completing the course. Your certificate is attached.",
        attachments: [
            { filename: 'certificate.jpg', path: path.join(__dirname, 'picture.jpg')}
        ]
    }

    mailTransporter.sendMail(details, (err) => {
        if(err) {
            console.log(err.message)
            return res.status(502).json({message: "the email could not be sent"})
        }
        res.json({message: "email is sent"})
    })
})

// Payment flow (individual trainees):
//   1. The course page opens Stripe Checkout with the publishable key. Stripe returns a
//      one-time card token to the browser; card numbers never reach this server.
//   2. The browser posts that token and the course id here.
//   3. The amount is computed here from the course in the database (price minus promotion).
//      The price sent by the browser is ignored, otherwise a user could choose what to pay.
//   4. After Stripe confirms the charge the course is added to the trainee.
// A course that costs 0 after the promotion is added without contacting Stripe.
app.post('/payment', requireRole('individual'), async (req,res)=>{
    const {product,token}=req.body;
    const courseId = (product && product._id) || req.body.courseId;
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
        return res.status(400).json("a course is required")
    }
    const course = await Course.findById(courseId);
    if (!course) {
        return res.status(404).json("no such course")
    }
    const myid = req.user.id;
    if (await Individual_trainee.exists({_id: myid, Course: course._id})) {
        return res.status(400).json("you already have this course")
    }
    const amount = Math.round(discountedPrice(course) * 100); // in cents
    if (amount > 0) {
        if (!token || !token.id) {
            return res.status(400).json("a card token is required")
        }
        if (!process.env.STRIPE_SECRET_KEY) {
            return res.status(503).json("card payments are not configured")
        }
        try {
            const customer = await stripe.customers.create({
                email:token.email,
                source:token.id
            });
            await stripe.charges.create({
                amount,
                currency:'usd',
                customer:customer.id,
                description:course.Title,
            //the key lets Stripe drop a repeated request instead of charging twice
            },{idempotencyKey:uuid()});
        } catch (err) {
            console.log(err.message)
            return res.status(500).json("payment failed")
        }
    }
    // enrol the paying individual trainee in the course
    await Individual_trainee.findByIdAndUpdate(myid, {$addToSet: {Course: course._id}})
    res.status(200).json({message: "enrolled", courseId: String(course._id)})
})

const fs = require("fs")
// text of the completion certificate that trainees download from the course page
const Certificate = fs.readFileSync(path.join(__dirname, 'Course_Certificate.txt'), 'utf8');

app.get('/certificate', requireRole('individual', 'corporate'), (req, res) => {
    res.type('text/plain').send(Certificate)
})
// the root path only says that the API is up (until 2026 it answered with the certificate text)
app.get('/',(req, res)  => {
    res.json({ name: 'online-learning-platform API', status: 'ok' })
})

// unknown paths and errors answer with JSON instead of Express' HTML pages
app.use((req, res) => {
    res.status(404).json({ error: 'not found' })
})
app.use((err, req, res, next) => {
    if (err.name === 'CastError' || err.name === 'ValidationError') {
        return res.status(400).json({ error: err.message })
    }
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'invalid JSON body' })
    }
    console.error(err)
    res.status(500).json({ error: 'internal server error' })
})
