const express = require('express')
const {createInstructor ,getInstructor,getInstructors, viewCourses, filterbySubject,filterbyPrice
    ,SearchforCoursebyName,SearchforCoursebySubjectandTitle,createCourse1,createCourse,editBiography
    ,editEmail,viewRatings,viewReviews, editDiscount,getSubtitle,AddURL,viewMyRatings,viewMyReviews,viewMySalary
    ,RequestAccess,viewRequestedCourses,GiveAccess
    ,GetCorporateProgress,GetIndividualProgress,reportAProblem,viewReportedProblems}= require('../controllers/Instructorcontroller')
const {createIndividualTrainee, reportITProblem, viewITReportedProblems} = require('../controllers/IndividualTraineeController')
const {createCorporateTrainee, reportCTProblem, viewCTReportedProblems} = require('../controllers/CorporateTraineeController')
const {createAdmin, viewAllReportedProblems, getProblem, resolveProblemTechnical, pendingProblemTechnical, deleteProblems
    ,setPromotion, setSpecificPromotion, viewAllCourses, viewRefundRequests, grantRefund} = require('../controllers/AdminController')
const {followUpProblem} = require('../controllers/ReportedProblemsController')
const {requireAuth, requireRole, requireSelf} = require('../middleware/auth')
const router = express.Router()

// Who may call what (see middleware/auth.js and docs/api.md):
//   instructor(...)  logged-in instructor, and the :id in the path must be their own id
//   individual, corporate, admin  the same idea for the other roles
const self = requireSelf('id')
const instructor = [requireRole('instructor'), self]
const individual = [requireRole('individual'), self]
const corporate = [requireRole('corporate'), self]
const admin = requireRole('admin')

// accounts: only an admin adds instructors and trainees here; everyone else uses POST /signup
router.post('/instructor', admin, createInstructor)
router.post('/individualTrainee', admin, createIndividualTrainee)
router.post('/corporateTrainee', admin, createCorporateTrainee)
// instructor profiles: ownership is not clear from the 2022 code, so any logged-in user may read them
router.get('/getinstructor/:id', requireAuth, getInstructor)
router.get('/getinstructors', requireAuth, getInstructors)

// instructor: own courses
router.post('/createcourse/:id', instructor, createCourse)
// creates a course without an instructor; not used by the React app
router.post('/createcourse1', requireRole('instructor', 'admin'), createCourse1)
router.get('/viewcourses/:id', instructor, viewCourses)
router.get('/filtercourse/:id', instructor, filterbySubject)
router.get('/filtercoursebyprice/:id', instructor, filterbyPrice)
router.get('/searchcourseName/:id', instructor, SearchforCoursebyName)
router.get('/searchcourseSubjectandTitle/:id', instructor, SearchforCoursebySubjectandTitle)
router.get('/viewRatings/:id', instructor, viewRatings)
router.get('/viewReviews/:id', instructor, viewReviews)
router.post("/editEmail/:id", instructor, editEmail);
router.post("/editBiography/:id", instructor, editBiography);
router.post("/editDiscount/:id", instructor, editDiscount);
router.post("/addurl/:id", instructor, AddURL);
router.get('/getSubtitle/:id', instructor, getSubtitle)

router.get('/viewMyRatings/:id', instructor, viewMyRatings)
router.get('/viewMyReviews/:id', instructor, viewMyReviews)
router.get('/viewMySalary/:id', instructor, viewMySalary)

// ---- merged from the second 2022 branch ----

// corporate course access requests and progress
// :id is the corporate trainee, :id1 the course
router.post("/Requestaccess/:id/:id1", corporate, RequestAccess);
// :id is the admin
router.get('/viewRequestedCourses/:id', admin, self, viewRequestedCourses)
router.post("/GiveAccess/:id", admin, self, GiveAccess);
router.get('/GetCorporateProgress/:id', corporate, GetCorporateProgress)
router.get('/GetIndividualProgress/:id', individual, GetIndividualProgress)

// 1) Instructor problems
router.post('/reportAProblem/:id', instructor, reportAProblem);
router.get('/viewReportedProblems/:id', instructor, viewReportedProblems);

// 2) IndividualTrainee problems
router.post('/reportITProblem/:id', individual, reportITProblem);
router.get('/viewITReportedProblems/:id', individual, viewITReportedProblems);

// 3) CorporateTrainee problems
router.post('/reportCTProblem/:id', corporate, reportCTProblem);
router.get('/viewCTReportedProblems/:id', corporate, viewCTReportedProblems);

// follow-up on an unresolved problem (:id is the problem; the controller checks that the caller reported it)
router.post('/followUpProblem/:id', requireRole('instructor', 'individual', 'corporate'), followUpProblem);

// 4) Admin
router.post('/addAdmin', admin, createAdmin);
router.get('/viewAllReportedProblems', admin, viewAllReportedProblems);
router.get('/getProblem', admin, getProblem);
router.post('/resolveProblem', admin, resolveProblemTechnical)
router.post('/pendingProblem', admin, pendingProblemTechnical)
router.post('/deleteProblems', admin, deleteProblems)
router.post('/setPromotion', admin, setPromotion)
router.post('/setSpecificPromotion', admin, setSpecificPromotion)
router.get('/viewAllCourses', admin, viewAllCourses)
router.get('/viewRefundRequests', admin, viewRefundRequests)
router.post('/grantRefund', admin, grantRefund)

module.exports = router
