// Follow-up on a reported problem. Added in the 2026 consolidation: neither 2022 branch
// had a follow-up endpoint. Used by the instructor and both trainee "Report a problem" pages.
const ReportedProblems = require("../models/ReportedProblems");
const mongoose = require('mongoose');
const { MODELS } = require('../middleware/auth');

const followUpProblem = async (req, res) => {
    const id = req.params.id;
    const FollowUp = req.body.FollowUp;
    if(!mongoose.Types.ObjectId.isValid(id)){
        return res.status(400).json({error: "no such problem"});
    }
    if(!FollowUp){
        return res.status(400).json({error: "FollowUp is required"});
    }
    // only the account that reported the problem may follow up on it
    if(!(await MODELS[req.user.role].exists({_id: req.user.id, ReportedProblems: id}))){
        return res.status(403).json({error: "this is not one of your reported problems"});
    }
    const problem = await ReportedProblems.findById(id);
    if(!problem){
        return res.status(400).json({error: "no such problem"});
    }
    if(problem.Status === "Resolved"){
        return res.status(400).json({error: "this problem is already resolved"});
    }
    problem.FollowUps.push(FollowUp);
    problem.MarkedAs = "unseen";
    await problem.save();
    res.status(200).json(problem);
}

module.exports = {followUpProblem}
