const Instructor = require("../models/Instructor");
const Admin = require("../models/Admin");
const Corporatetrainee = require("../models/Corporate_trainee");
const Course = require("../models/Courses");
const Individual_trainee = require("../models/Individual_trainee");
const ReportedProblems = require("../models/ReportedProblems");
const mongoose = require('mongoose');
const { hashPassword } = require("../utils/password");
const { accountInputError, normalizeEmail, isValidEmail, findAccountByEmail } = require("../utils/accounts");
const { parseDiscount } = require("../utils/price");

//create
const createInstructor = async (req, res) =>{
    const {Username, Password, Country ,Phonenumber,Course} = req.body
    const Email = normalizeEmail(req.body.Email) || undefined
    // add doc
    try{
        const problem = await accountInputError({Username, Email, Password})
        if(problem){
            return res.status(400).json({error: problem})
        }
        const instructor = await Instructor.create({Username, Password: await hashPassword(Password), Country ,Email ,Phonenumber,Course})
        instructor.Password = undefined
        res.status(200).json(instructor)
    }catch(error){
        res.status(400).json({error: error.message})
    }
}

//get
const getInstructor = async (req, res) =>{
    const { id } = req.params

    if(!mongoose.Types.ObjectId.isValid(id)){
        return res.status(404).json({error: 'No such instructor'})
    }

    const instructor1 = await Instructor.findById(id).select('-Password')

    if(!instructor1){
        return res.status(404).json({error: 'No such instructor'})
    }

    res.status(200).json(instructor1)
}

const getInstructors = async(req, res) =>{
    const instructors = await Instructor.find({}).select('-Password').sort({createdAt: -1})

    res.status(200).json(instructors)
}

const viewCourses = async(req,res) => {
    const id = req.params.id;
    const data = await Instructor.findById(id).populate('Course');
    const Title = []
   if(data){
     for (let index = 0; index <data.Course.length; index++){
        Title.push(data.Course[index].Title);
       }
       // Courses keeps the 2022 answer (titles only); CourseList has the full courses for the React page
       res.status(200).json({"Courses": Title, "CourseList": data.Course});

   }
   else {

    res.status(400).json({error:"no such instructor"});
   }
}

const filterbySubject= async(req,res) => {

    const Major = req.query.Major;
    const id = req.params.id;
    const data = await Instructor.findById(id).populate('Course');
    const courses = [];
    if(data){
    for (let index = 0 ; index <data.Course.length; index++){
        if(data.Course[index].Major === Major){
            courses.push(data.Course[index])
           }

    }
    res.status(200).json(courses)
    }
    else{
        res.status(400).json({error:"no such instructor"})
    }

}

const filterbyPrice= async(req,res) => {

    const Price = req.query.Price;
    const id = req.params.id;
    const data = await Instructor.findById(id).populate('Course');
    const courses = [];
    if(data){
    for (let index = 0 ; index <data.Course.length; index++){
        if(data.Course[index].Price == Price){
            courses.push(data.Course[index])
           }

    }

    res.status(200).json(courses)
}
else{
    res.status(400).json({error:"no such instructor"})
}
}

const createCourse1 = async (req, res) =>{
    const {Title, Discount, Rating,Hours,Price,Subtitle,ShortSummary,Major} = req.body
    // add doc
    try{
        const course = await Course.create({Title, Discount, Rating,Hours,Price,Subtitle,ShortSummary,Major})
        res.status(200).json(course)
    }catch(error){
        res.status(400).json({error: error.message})
    }
}

// The course fields arrive in the query string (kept from 2022), e.g.
// POST /createcourse/<instructor id>?Title=..&Major=..&Hours=..&Price=..&ShortSummary=..&Subtitles=a&Subtitles=b
const createCourse = async (req, res) =>{

    const id = req.params.id;

    const text = (value) => (typeof value === 'string' ? value.trim() : '')
    const Title = text(req.query.Title)
    const Hours = Number(req.query.Hours)
    const Price = Number(req.query.Price)
    const ShortSummary = text(req.query.ShortSummary)
    const Major = text(req.query.Major)
    const link = text(req.query.URL) || undefined
    const outline = text(req.query.outline) || undefined
    const PreviewLink = text(req.query.PreviewLink) || undefined
    // one Subtitles parameter arrives as a string, several as an array; empty ones are dropped
    const Subtitles = [].concat(req.query.Subtitles || []).map((s) => String(s).trim()).filter(Boolean);
    // an empty discount means no promotion
    const Discount = req.query.Discount === undefined || req.query.Discount === '' ? 0 : parseDiscount(req.query.Discount)

    if(!Title || !Major || !ShortSummary){
        return res.status(400).json({error:"Title, Major and ShortSummary are required"})
    }
    if(req.query.Hours === undefined || req.query.Hours === '' || !Number.isFinite(Hours) || Hours <= 0){
        return res.status(400).json({error:"Hours must be a number above 0"})
    }
    if(req.query.Price === undefined || req.query.Price === '' || !Number.isFinite(Price) || Price < 0){
        return res.status(400).json({error:"Price must be a number, 0 or more"})
    }
    if(Discount === null){
        return res.status(400).json({error:"Discount must be a number from 0 to 100"})
    }
    // add doc
    try{

        const inst1 = await Instructor.findById(id).populate('Course');
        if(!inst1){
            return res.status(400).json({error:"no such instructor"})
        }
        const course = await Course.create({ Hours,Title, Major,Discount: String(Discount), Subtitles,Price,URL: link,ShortSummary, outline, PreviewLink, Instructor_id: [inst1._id]})
        inst1.Course.push(course)
        await Instructor.findByIdAndUpdate(id,{Course : inst1.Course},{new:true}).populate('Course');
        res.status(200).json({"Course" : inst1.Course, "created": course});

    }catch(error){
        res.status(400).json({error: error.message})
    }
}

const SearchforCoursebyName= async(req,res) => {

    // the name is matched as plain text; an object from ?Name[$ne]=.. must not reach the filter
    const Name = typeof req.query.Name === 'string' ? req.query.Name : '';
    const id = req.params.id;
    const data = await Instructor.findById(id).populate('Course');
    const data1 = await Instructor.findOne({Username :Name}).populate('Course');
    const courses = [];
    if(!data1){
        return res.status(200).json(courses)
    }
    for (let index = 0 ; index < data1.Course.length; index++){

      if (data){
           if(data1.Username === Name){

                courses.push(data1.Course[index])

           }
        }

    }
    res.status(200).json(courses)
}

const SearchforCoursebySubjectandTitle= async(req,res) => {

    const Title = req.query.Title;
    const Major = req.query.Major;
    const id = req.params.id;
    const data = await Instructor.findById(id).populate('Course');
    const courses = [];
    if(data){
    for (let index = 0 ; index < data.Course.length; index++){
        if(data.Course[index].Title === Title){

            courses.push(data.Course[index])
           }
           if(data.Course[index].Major === Major){
            courses.push(data.Course[index])
           }

    }
}
    res.status(200).json(courses)
}

const viewRatings = async(req,res) => {
    const id = req.params.id;
    const data = await Instructor.findById(id).populate('Course');
    const ratings = []
   if(data){
     for (let index = 0; index <data.Course.length; index++){
        ratings.push(data.Course[index].Rating);
       }
       res.status(200).json({"Courses": ratings});

   }
   else {

    res.status(400).json({error:"no such instructor"});
   }
}

const viewReviews = async(req,res) => {
    const id = req.params.id;
    const data = await Instructor.findById(id).populate('Course');
    const reviews = []
   if(data){
     for (let index = 0; index <data.Course.length; index++){
        reviews.push(data.Course[index].Reviews);
       }
       res.status(200).json({"Courses": reviews});

   }
   else {

    res.status(400).json({error:"no such instructor"});
   }
}

const editEmail = async(req, res) => {

    const id = req.params.id;
    const Email = normalizeEmail(req.query.Email);
    if(!isValidEmail(Email)){
        return res.status(400).json({error:"please enter a valid email"})
    }
    // /login finds the account by email, so it has to stay unique
    const used = await findAccountByEmail(Email)
    if(used && String(used.account._id) !== String(id)){
        return res.status(409).json({error:"this email is already used"})
    }
    const email = await Instructor.findByIdAndUpdate(id, {Email}, {new:true}).select('-Password')
    res.status(200).json(email)

}

const editBiography = async(req, res) => {

    const id = req.params.id;
    const Biography = req.query.Biography;
    if(typeof Biography !== 'string'){
        return res.status(400).json({error:"Biography is required"})
    }
    const biography = await Instructor.findByIdAndUpdate(id, {Biography}, {new:true}).select('-Password')
    res.status(200).json(biography)

}

// The three handlers below work on one course of the instructor (:id).
// Without ?courseId= they keep the 2022 behaviour and use the course created last;
// with it they use that course, which has to belong to the instructor.
const pickOwnCourse = async (req, res) => {
    const data = await Instructor.findById(req.params.id, 'Course');
    if(!data){
        res.status(400).json({error:"Id is wrong"})
        return null
    }
    if(data.Course.length === 0){
        res.status(400).json({error:"you have no courses yet"})
        return null
    }
    const wanted = req.query.courseId;
    if(!wanted){
        return data.Course[data.Course.length - 1]
    }
    const own = data.Course.find((courseId) => String(courseId) === String(wanted))
    if(!own){
        res.status(403).json({error:"this is not one of your courses"})
        return null
    }
    return own
}

// Discount logic: a discount is a percentage from 0 to 100 kept in the course's Discount
// field. Price stays the list price; pages and the payment route compute
// Price - Price * Discount / 100 (utils/price.js). Admin promotions write the same field.
const editDiscount = async(req, res) => {

    const Discount = parseDiscount(req.query.Discount);
    if(Discount === null){
        return res.status(400).json({error:"Discount must be a number from 0 to 100"})
    }
    const courseId = await pickOwnCourse(req, res);
    if(!courseId) return;
    const discount = await Course.findByIdAndUpdate(courseId, {Discount: String(Discount)}, {new:true})
    res.status(200).json(discount)

}

const getSubtitle = async(req, res) => {

    const courseId = await pickOwnCourse(req, res);
    if(!courseId) return;
    const course = await Course.findById(courseId)
    res.status(200).json(course.Subtitles)

}

const AddURL = async(req, res) => {

    const URL = req.query.URL;
    if(typeof URL !== 'string' || !/^https?:\/\//i.test(URL)){
        return res.status(400).json({error:"URL must start with http:// or https://"})
    }
    const courseId = await pickOwnCourse(req, res);
    if(!courseId) return;
    // URL is kept from 2022; PreviewLink is what the public course page shows
    const link = await Course.findByIdAndUpdate(courseId, {URL, PreviewLink: URL}, {new:true})
    res.status(200).json(link)
}

const viewMyRatings = async(req,res) => {
    const id = req.params.id;
    const data = await Instructor.findById(id);
    const ratings = [];
    if(data){
        for (let index = 0; index <data.Ratings.length; index++){
           ratings.push(data.Ratings[index]);
          }
          res.status(200).json({"Rating":ratings});

      }
      else {

       res.status(400).json({error:"no such instructor"});
      }
   }

   const viewMyReviews = async(req,res) => {
    const id = req.params.id;
    const data = await Instructor.findById(id);
    const reviews = [];
    if(data){
        for (let index = 0; index <data.Reviews.length; index++){
           reviews.push(data.Reviews[index]);
          }
          res.status(200).json({"Reviews":reviews});

      }
      else {

       res.status(400).json({error:"no such instructor"});
      }
   }

// ---- merged from the second 2022 branch: salary, corporate access requests, progress, reported problems ----

   const viewMySalary = async(req,res) => {
    const id = req.params.id;
    const data = await Instructor.findById(id);

    if(data){

          res.status(200).json({"NetProfit":data.NetProfit});

      }
      else {
       res.status(400).json({error:"no such Salary"});
      }
   }

// A corporate trainee (:id) asks for access to a course (:id1).
// The request is stored on every admin so any admin can grant it.
const RequestAccess = async(req, res) => {

    const id = req.params.id;
    const id1 = req.params.id1;
    if(!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(id1)){
        return res.status(400).json({error:"Id is wrong"})
    }
    const data = await Corporatetrainee.findById(id);
    const courses = await Course.findById(id1);

    if(data && courses){
        if(data.Course.some((c) => String(c) === String(courses._id))){
            return res.status(400).json({error:"you already have access to this course"})
        }
        if(await Admin.exists({CourseRequests: {$elemMatch: {trainee: String(data._id), course: String(courses._id)}}})){
            return res.status(400).json({error:"access to this course was already requested"})
        }
        const data2 = data.Username
        const data3 = courses.Title
        const request = {
            trainee: String(data._id),
            course: String(courses._id),
            text: data2 + " " + "has requested access to " + data3 +" " + "Course"
        }
        const access = await Admin.updateMany({},{$push:{CourseRequests:request}})
        res.status(200).json(access)

    }

     else{
        res.status(400).json({error:"Id is wrong"})
     }
}

const viewRequestedCourses = async(req,res) => {
    const id = req.params.id;
    if(!mongoose.Types.ObjectId.isValid(id)){
        return res.status(400).json({error:"no such Courses"});
    }
    const data = await Admin.findById(id);
    const Courses = []
   if(data){
     for (let index = 0; index <data.CourseRequests.length; index++){
        Courses.push(data.CourseRequests[index]);
       }
       res.status(200).json(Courses);

   }
   else {

    res.status(400).json({error:"no such Courses"});
   }
}

// The admin (:id) grants the request at position req.body.index (default: the first one).
// The course is added to the corporate trainee and the request is removed from all admins.
const GiveAccess = async(req,res)  => {

       const id = req.params.id;
       if(!mongoose.Types.ObjectId.isValid(id)){
           return res.status(400).json({error:"Id is wrong"})
       }
       const data = await Admin.findById(id);
       const index = Number(req.body.index) || 0;

       if(data && data.CourseRequests[index]){

           const request = data.CourseRequests[index];
           if(request.trainee && request.course){
               await Corporatetrainee.findByIdAndUpdate(request.trainee, {$addToSet:{Course: request.course}})
           }
           const access = await Admin.updateMany({},{$pull:{CourseRequests:request}})

           res.status(200).json(access)

       }

        else{
           res.status(400).json({error:"Id is wrong"})
        }
   }

   const GetCorporateProgress = async(req,res) => {
    const id = req.params.id;
    const data = await Corporatetrainee.findById(id);
    const Title = []
   if(data){
     for (let index = 0; index <data.Progress.length; index++){
        Title.push(data.Progress[index]);
       }
       res.status(200).json(Title);

   }
   else {

    res.status(400).json({error:"no such corporate trainee"});
   }
}

const GetIndividualProgress = async(req,res) => {
    const id = req.params.id;
    const data = await Individual_trainee.findById(id);
    const Title = []
   if(data){
     for (let index = 0; index <data.Progress.length; index++){
        Title.push(data.Progress[index]);
       }
       res.status(200).json(Title);

   }
   else {

    res.status(400).json({error:"no such individual trainee"});
   }
}

const reportAProblem = async(req,res) => {
    const id = req.params.id;

    const TypeOfProblem = req.body.TypeOfProblem
    const Problem = req.body.Problem

    try{
        const inst1 = await Instructor.findById(id).populate('ReportedProblems');
        if(!inst1){
            return res.status(400).json({error:"no such instructor"});
        }
        const prob = await ReportedProblems.create({TypeOfProblem, Problem});
        inst1.ReportedProblems.push(prob);
        await Instructor.findByIdAndUpdate(id,{ReportedProblems : inst1.ReportedProblems},{new:true}).populate('ReportedProblems');
        res.status(200).json({"ReportedProblems" : inst1.ReportedProblems});
    }

    catch(error){
        res.status(400).json({error: error.message})
    }

   }

const viewReportedProblems = async(req,res) => {
    const id = req.params.id;
    if(!mongoose.Types.ObjectId.isValid(id)){
        return res.status(400).json({error:"no such instructor"});
    }
    const data = await Instructor.findById(id).populate('ReportedProblems');
    const reportedProblems = []
   if(data){
     for (let index = 0; index <data.ReportedProblems.length; index++){
        reportedProblems.push(data.ReportedProblems[index]);
       }
       res.status(200).json({"ReportedProblems": reportedProblems});

   }
   else {

    res.status(400).json({error:"no such instructor"});
   }
}

module.exports = {createInstructor, getInstructor, getInstructors,viewCourses, filterbySubject,filterbyPrice
    ,createCourse1, SearchforCoursebyName,SearchforCoursebySubjectandTitle,createCourse,editBiography
    ,editEmail,viewRatings,viewReviews,editDiscount,getSubtitle,AddURL,viewMyRatings,viewMyReviews,viewMySalary
    ,RequestAccess,viewRequestedCourses,GiveAccess,GetCorporateProgress,GetIndividualProgress,reportAProblem,viewReportedProblems}
