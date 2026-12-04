// Creates an admin account directly in the database.
// Admins cannot sign up and POST /addAdmin needs an admin token, so the first admin is made here.
//   npm run create-admin -- <username> <email> <password>
require('dotenv').config();
const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const { hashPassword } = require('../utils/password');
const { accountInputError, normalizeEmail } = require('../utils/accounts');

const [Username, emailArg, Password] = process.argv.slice(2);

(async () => {
    if (!Username || !emailArg || !Password) {
        console.log('usage: npm run create-admin -- <username> <email> <password>');
        process.exit(1);
    }
    if (!process.env.MONG_URI) {
        console.log('MONG_URI is not set (see .env.example)');
        process.exit(1);
    }
    mongoose.set('strictQuery', true);
    await mongoose.connect(process.env.MONG_URI);
    const Email = normalizeEmail(emailArg);
    const problem = await accountInputError({ Username, Email, Password });
    if (problem) {
        console.log('not created: ' + problem);
        await mongoose.disconnect();
        process.exit(1);
    }
    await Admin.create({ Username, Email, Password: await hashPassword(Password) });
    console.log('admin created: ' + Email);
    await mongoose.disconnect();
})().catch((e) => {
    console.log(e.message);
    process.exit(1);
});
