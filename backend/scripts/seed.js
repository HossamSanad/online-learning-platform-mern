// Fills an empty database with demo data: one account per role, six courses, two
// enrolments, a few reported problems, an access request and a refund request.
//   npm run seed
// It refuses to run when the demo admin already exists. All accounts use the password below.
require('dotenv').config();
const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const Instructor = require('../models/Instructor');
const Individual_trainee = require('../models/Individual_trainee');
const Corporate_trainee = require('../models/Corporate_trainee');
const Course = require('../models/Courses');
const ReportedProblems = require('../models/ReportedProblems');
const Requestt = require('../models/Requestt');
const { hashPassword } = require('../utils/password');
const { findAccountByEmail } = require('../utils/accounts');

const PASSWORD = 'Demo#2026';

const COURSES = [
    ['nadia', 'Node.js and Express Fundamentals', 'Web Development', 24, 79, 20, 'Build REST APIs with Node.js, Express and MongoDB from the first route to deployment.', ['Node.js runtime and npm', 'Routing and middleware', 'MongoDB with Mongoose', 'Authentication with JWT']],
    ['nadia', 'React for Beginners', 'Web Development', 20, 69, 0, 'Components, state, effects and routing. Ends with a small single-page app.', ['JSX and components', 'State and effects', 'React Router', 'Forms and validation']],
    ['karim', 'Data Structures in Python', 'Computer Science', 36, 99, 0, 'Lists, stacks, queues, trees, graphs and hash tables with worked examples.', ['Arrays and linked lists', 'Stacks and queues', 'Trees and heaps', 'Graphs']],
    ['karim', 'Linear Algebra for Machine Learning', 'Mathematics', 30, 59, 0, 'Vectors, matrices, eigenvalues and the decompositions used in ML.', ['Vectors and spaces', 'Matrix operations', 'Eigenvalues', 'SVD and PCA']],
    ['karim', 'SQL for Data Analysis', 'Data', 18, 49, 50, 'Write queries that answer business questions: joins, grouping, window functions.', ['SELECT and filtering', 'Joins', 'Aggregation', 'Window functions']],
    ['nadia', 'Study Skills', 'General', 2, 0, 0, 'A short free course on planning your study time.', ['Planning a week', 'Taking notes']],
];

(async () => {
    if (!process.env.MONG_URI) {
        console.log('MONG_URI is not set (see .env.example)');
        process.exit(1);
    }
    mongoose.set('strictQuery', true);
    await mongoose.connect(process.env.MONG_URI);
    if (await findAccountByEmail('admin@example.com')) {
        console.log('The demo data is already there (admin@example.com exists). Nothing was changed.');
        await mongoose.disconnect();
        return;
    }
    const Password = await hashPassword(PASSWORD);
    const admin = await Admin.create({ Username: 'admin', Email: 'admin@example.com', Password });
    const instructors = {
        nadia: await Instructor.create({ Username: 'Nadia', Email: 'nadia@example.com', Password, Biography: 'Backend developer and part-time lecturer.', NetProfit: ['January: 420.00 USD', 'February: 515.50 USD'] }),
        karim: await Instructor.create({ Username: 'Karim', Email: 'karim@example.com', Password }),
    };
    const courses = {};
    for (const [who, Title, Major, Hours, Price, Discount, ShortSummary, Subtitles] of COURSES) {
        const course = await Course.create({
            Title, Major, Hours, Price, Discount: String(Discount), ShortSummary, Subtitles,
            outline: Subtitles.join('. ') + '.', Instructor_id: [instructors[who]._id],
        });
        await Instructor.findByIdAndUpdate(instructors[who]._id, { $push: { Course: course._id } });
        courses[Title] = course;
    }
    const node = courses['Node.js and Express Fundamentals'];
    const sql = courses['SQL for Data Analysis'];
    const react = courses['React for Beginners'];

    const problems = await ReportedProblems.create([
        { TypeOfProblem: 'Technical', Problem: 'The second video of the Node.js course does not load.' },
        { TypeOfProblem: 'Other', Problem: 'My company name is misspelled on the profile.' },
    ]);
    const laila = await Individual_trainee.create({
        Username: 'Laila', Email: 'laila@example.com', Password, Wallet: '0.00',
        Course: [node._id, sql._id], ReportedProblems: [problems[0]._id],
    });
    const yusuf = await Corporate_trainee.create({
        Username: 'Yusuf', Email: 'yusuf@example.com', Password,
        Course: [courses['Data Structures in Python']._id], ReportedProblems: [problems[1]._id],
    });

    await Course.findByIdAndUpdate(node._id, { Rating: 5, Ratings: [5], Reviews: ['Clear structure and useful exercises.'] });
    await Instructor.findByIdAndUpdate(instructors.nadia._id, { Rating: 4.5, Ratings: [5, 4], Reviews: ['Clear explanations and good pacing.'] });
    // an open course access request and an open refund request for the admin pages
    await Admin.findByIdAndUpdate(admin._id, { $push: { CourseRequests: { trainee: String(yusuf._id), course: String(react._id), text: 'Yusuf has requested access to React for Beginners Course' } } });
    await Requestt.create({ refund: [[laila._id, sql._id]] });

    console.log('Demo data created. Log in with the password ' + PASSWORD + ':');
    console.log('  admin@example.com (admin), nadia@example.com and karim@example.com (instructors),');
    console.log('  laila@example.com (individual trainee), yusuf@example.com (corporate trainee)');
    await mongoose.disconnect();
})().catch((e) => {
    console.log(e.message);
    process.exit(1);
});
