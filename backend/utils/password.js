// Password hashing helpers (added in the 2026 consolidation; the 2022 code stored plain text).
const bcrypt = require('bcryptjs');

const hashPassword = async (plain) => bcrypt.hash(String(plain), 10);

// true when the plain password matches the stored bcrypt hash
const checkPassword = async (plain, hash) => {
    if (!plain || !hash) return false;
    return bcrypt.compare(String(plain), String(hash));
};

module.exports = { hashPassword, checkPassword };
