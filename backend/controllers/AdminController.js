const ReportedProblems = require("../models/ReportedProblems");
const Admin = require("../models/Admin");
const Course = require("../models/Courses");
const CorporateTrainee = require("../models/Corporate_trainee");
const IndividualTrainee = require("../models/Individual_trainee");
const Requestt = require("../models/Requestt");
const Instructor = require("../models/Instructor");
const mongoose = require('mongoose');
const { discountedPrice, parseDiscount } = require("../utils/price");
const { hashPassword } = require("../utils/password");
const { accountInputError, normalizeEmail } = require("../utils/accounts");

const createAdmin = async (req, res) =>{
    const {Username, Password} = req.body
    const Email = normalizeEmail(req.body.Email) || undefined
    // add doc 
    try{
        const problem = await accountInputError({Username, Email, Password})
        if(problem){
            return res.status(400).json({error: problem})
        }
        const admin = await Admin.create({Username, Email, Password: await hashPassword(Password)})
        admin.Password = undefined
        res.status(200).json(admin)
    }catch(error){
        res.status(400).json({error: error.message})
    }
}

const viewAllReportedProblems = async (req, res) =>{
    const rp= await ReportedProblems.find();
    await Admin.updateMany({}, {ReportedProblems: rp});
    // A problem does not store who reported it; the reporter keeps the problem id.
    // Look the reporters up so the admin page can show a name and account type.
    const reporters = {};
    const sources = [[Instructor, 'instructor'], [IndividualTrainee, 'individual trainee'], [CorporateTrainee, 'corporate trainee']];
    for (const [Model, role] of sources){
        const accounts = await Model.find({'ReportedProblems.0': {$exists: true}}, 'Username ReportedProblems');
        for (const account of accounts){
            for (const problemId of account.ReportedProblems){
                reporters[String(problemId)] = {Username: account.Username, role};
            }
        }
    }
    res.status(200).json(rp.map((problem) => ({...problem.toObject(), reporter: reporters[String(problem._id)] || null})));
}


const getProblem = async (req, res) => {
    const data = await ReportedProblems.find();
    res.status(200).json(data);
}

// With an id (body or query) only that problem is resolved.
// Without an id the original behaviour is kept: all Technical and Other problems are resolved.
const resolveProblemTechnical = async (req, res) =>{
    // ids arrive as text; anything else (an object from ?id[$ne]=..) is not an id
    const id = [req.body.id, req.query.id].find((v) => typeof v === 'string' && v);
    if(id){
        if(!mongoose.Types.ObjectId.isValid(id)){
            return res.status(400).json({error: "no such problem"})
        }
        const one = await ReportedProblems.findByIdAndUpdate(id, {Status: "Resolved", MarkedAs: "Seen"}, {new:true});
        if(!one){
            return res.status(400).json({error: "no such problem"})
        }
        return res.status(200).json(one);
    }
    const data = await ReportedProblems.updateMany({ "TypeOfProblem": "Technical"}, { "Status": "Resolved", "MarkedAs":"Seen"})
    await ReportedProblems.updateMany({"TypeOfProblem": "Other"}, { "Status": "Resolved", "MarkedAs":"Seen"});
    res.status(200).json(data);
}

// With an id only that problem is marked pending.
// Without an id the original behaviour is kept: all Financial problems are marked pending.
const pendingProblemTechnical = async (req, res) =>{
    // ids arrive as text; anything else (an object from ?id[$ne]=..) is not an id
    const id = [req.body.id, req.query.id].find((v) => typeof v === 'string' && v);
    if(id){
        if(!mongoose.Types.ObjectId.isValid(id)){
            return res.status(400).json({error: "no such problem"})
        }
        const one = await ReportedProblems.findByIdAndUpdate(id, {Status: "Pending", MarkedAs: "Seen"}, {new:true});
        if(!one){
            return res.status(400).json({error: "no such problem"})
        }
        return res.status(200).json(one);
    }
    const data = await ReportedProblems.updateMany({ "TypeOfProblem": "Financial"}, { "Status": "Pending", "MarkedAs":"Seen"});
    res.status(200).json(data);
}

const deleteProblems = async (req, res) =>{
    const data = await Admin.updateMany({}, {ReportedProblems: []})
    res.status(200).json(data);
}

// Promotions are stored in the course Discount field (percent), which the course page
// already uses to show the price after discount. The original Price is not overwritten.
const setPromotion = async (req, res) =>{
    // Query values are only used as plain text or numbers. Express turns ?Price[$gt]=0 into
    // an object, which MongoDB would read as an operator, so anything but a string is refused.
    const price = req.query.Price;
    const discount = req.query.Discount;
    if(typeof price !== 'string' || price.trim() === '' || !Number.isFinite(Number(price))){
        return res.status(400).json({error: "Price and Discount are required"})
    }
    if(parseDiscount(discount) === null){
        return res.status(400).json({error: "Discount must be a number from 0 to 100"})
    }
    const data = await Course.updateMany({Price: Number(price)}, {Discount: String(parseDiscount(discount))})
    res.status(200).json(data);
}

const setSpecificPromotion = async (req, res) =>{
    const title = req.query.Title;
    const discount = req.query.Discount;
    if(typeof title !== 'string' || !title){
        return res.status(400).json({error: "Title and Discount are required"})
    }
    if(parseDiscount(discount) === null){
        return res.status(400).json({error: "Discount must be a number from 0 to 100"})
    }
    const data = await Course.updateMany({Title: title}, {Discount: String(parseDiscount(discount))})
    res.status(200).json(data);
}

const viewAllCourses  = async (req, res) =>{
    const data = await Course.find();
    res.status(200).json(data);
}

// Refund requests are stored by POST /reqrefund (app.js) as [trainee id, course id] pairs.
// The two handlers below were added in the 2026 consolidation so the admin can act on them.
const viewRefundRequests = async (req, res) =>{
    const doc = await Requestt.findOne();
    const requests = [];
    if(doc){
        for (let index = 0; index < doc.refund.length; index++){
            const traineeId = doc.refund[index][0];
            const courseId = doc.refund[index][1];
            const trainee = await IndividualTrainee.findById(traineeId, 'Username Email');
            const course = await Course.findById(courseId, 'Title Price Discount');
            requests.push({index, traineeId, courseId, trainee, course});
        }
    }
    res.status(200).json(requests);
}

// Grant one request, identified by its position in the list from viewRefundRequests.
// The trainee loses the course and the amount goes to the wallet (a string with two decimals).
// The amount is the course's price after the current discount: what the trainee really
// paid is not stored, so a promotion that changed since the purchase changes the refund.
// The wallet is only credited while the trainee still has the course, so a request that
// was somehow stored twice cannot pay out twice.
const grantRefund = async (req, res) =>{
    const index = Number(req.body.index);
    const doc = await Requestt.findOne();
    if(!doc || req.body.index === undefined || !Number.isInteger(index) || index < 0 || index >= doc.refund.length){
        return res.status(400).json({error: "no such refund request"})
    }
    const traineeId = doc.refund[index][0];
    const courseId = doc.refund[index][1];
    const trainee = await IndividualTrainee.findById(traineeId);
    const course = await Course.findById(courseId);
    let wallet = null;
    if(trainee && course && trainee.Course.some((c) => String(c) === String(course._id))){
        wallet = ((Number(trainee.Wallet) || 0) + discountedPrice(course)).toFixed(2);
        await IndividualTrainee.findByIdAndUpdate(traineeId, {Wallet: wallet, $pull: {Course: course._id}});
    }
    doc.refund.splice(index, 1);
    doc.markModified('refund');
    await doc.save();
    if(wallet === null){
        return res.status(200).json({message: "request removed: the trainee no longer has this course", Wallet: null});
    }
    res.status(200).json({message: "refund granted", Wallet: wallet});
}


module.exports = {createAdmin, viewAllReportedProblems, getProblem, resolveProblemTechnical,pendingProblemTechnical, deleteProblems, 
    setPromotion, viewAllCourses, setSpecificPromotion, viewRefundRequests, grantRefund};
