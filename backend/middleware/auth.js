// Authentication and authorisation for the API (added in the 2026 pass; the 2022 code
// issued a JWT at login but never checked it on the server).
//
// Flow:
//   1. POST /login checks the password and answers with a token signed by signToken().
//      The token carries the account id and its role: admin, instructor, individual or corporate.
//   2. The React app sends it back on every request as "Authorization: Bearer <token>".
//   3. requireAuth verifies the signature and expiry, checks that the account still exists,
//      and puts { id, role } on req.user. No valid token -> 401.
//   4. requireRole(...) and requireSelf(...) decide whether that user may use the route -> 403.
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const Instructor = require('../models/Instructor');
const Individual_trainee = require('../models/Individual_trainee');
const Corporate_trainee = require('../models/Corporate_trainee');

// One collection per role. The order is the order in which /login looks for an email.
const MODELS = {
    instructor: Instructor,
    admin: Admin,
    corporate: Corporate_trainee,
    individual: Individual_trainee,
};

// Without JWT_SECRET a random secret is used, so nobody can forge tokens with a known
// default. The price is that logins stop working when the server restarts.
// A value that is clearly a placeholder (copied from an example file or a tutorial) is
// refused: app.js prints secretProblem and exits instead of signing tokens with it.
let JWT_SECRET = process.env.JWT_SECRET;
const PLACEHOLDER = /^<.*>$|^(change[-_ ]?me|secret|jwt[-_ ]?secret|your[-_ ]?(jwt[-_ ]?)?secret([-_ ]?key)?|password|example|test|todo|xxx+)$/i;
let secretProblem = null;
if (JWT_SECRET && (PLACEHOLDER.test(JWT_SECRET.trim()) || JWT_SECRET.trim().length < 16)) {
    secretProblem = 'JWT_SECRET is a placeholder or shorter than 16 characters. Set a long random string, '
        + 'or leave it empty to get a random secret at each start (see .env.example).';
}
if (!JWT_SECRET) {
    JWT_SECRET = crypto.randomBytes(32).toString('hex');
    console.log('JWT_SECRET is not set: using a random secret, logins end when the server restarts.');
}

const signToken = (id, role) => jwt.sign({ id: String(id), role }, JWT_SECRET, { expiresIn: '10h' });

const requireAuth = async (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
        return res.status(401).json({ error: 'login required' });
    }
    let payload;
    try {
        payload = jwt.verify(token, JWT_SECRET);
    } catch (e) {
        return res.status(401).json({ error: 'invalid or expired token' });
    }
    const Model = MODELS[payload.role];
    // A deleted account must not keep working until its token expires.
    if (!Model || !mongoose.Types.ObjectId.isValid(payload.id) || !(await Model.exists({ _id: payload.id }))) {
        return res.status(401).json({ error: 'invalid or expired token' });
    }
    req.user = { id: String(payload.id), role: payload.role };
    next();
};

// requireRole('admin') or requireRole('individual', 'corporate'): login plus one of the roles.
const requireRole = (...roles) => [
    requireAuth,
    (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'not allowed for this account type' });
        }
        next();
    },
];

// Use after requireAuth/requireRole on routes like /money/:id, where the id in the URL is
// the account the data belongs to. A user may only pass their own id.
const requireSelf = (param = 'id') => (req, res, next) => {
    if (String(req.params[param]) !== req.user.id) {
        return res.status(403).json({ error: 'you can only access your own data' });
    }
    next();
};

module.exports = { MODELS, signToken, secretProblem, requireAuth, requireRole, requireSelf };
