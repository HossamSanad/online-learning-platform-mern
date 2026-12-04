// Helpers for the four account collections (admin, instructor, individual and corporate trainee).
const { MODELS } = require('../middleware/auth');

const MIN_PASSWORD_LENGTH = 8;

// Emails are compared in lower case so "A@x.com" and "a@x.com" are one account.
const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ''));

// { role, Model, account } of the account with this email, or null.
// An email may exist only once across all four collections, because /login has to
// decide the role from the email alone.
const findAccountByEmail = async (email) => {
    const Email = normalizeEmail(email);
    if (!Email) return null;
    for (const [role, Model] of Object.entries(MODELS)) {
        const account = await Model.findOne({ Email });
        if (account) return { role, Model, account };
    }
    return null;
};

// Shared checks for the "create account" endpoints. Returns an error text or null.
const accountInputError = async ({ Username, Email, Password }) => {
    // the email is the login name, so an account without one could never log in
    if (!Username || !Email || !Password) return "Username, Email and Password are required";
    if (String(Password).length < MIN_PASSWORD_LENGTH) return "the password needs at least " + MIN_PASSWORD_LENGTH + " characters";
    if (!isValidEmail(normalizeEmail(Email))) return "please enter a valid email";
    if (await findAccountByEmail(Email)) return "this email is already used";
    return null;
};

module.exports = { MIN_PASSWORD_LENGTH, normalizeEmail, isValidEmail, findAccountByEmail, accountInputError };
