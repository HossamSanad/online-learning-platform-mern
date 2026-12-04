const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const ProblemSchema =new Schema({
    MarkedAs:{
        type: String,
        default : "unseen",
        required: false
    },
    TypeOfProblem: {
        type: String,
        required: true
    },
    Problem: {
        type: String,
        required: true
    },
    Status: {
        type: String,
        default : "unresolved", 
        required: true
    },
    // follow-up messages added by the reporter while the problem is not resolved
    FollowUps: [{
        type: String,
        required: false
    }]

},
{ timestamps: false})

const ReportedProblems = mongoose.model('ReportedProblems', ProblemSchema);
module.exports = ReportedProblems;
