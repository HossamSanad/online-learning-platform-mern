const ReportedProblems = require("../models/ReportedProblems");
const CorporateTrainee = require("../models/Corporate_trainee");
const mongoose = require('mongoose');
const { hashPassword } = require("../utils/password");
const { accountInputError, normalizeEmail } = require("../utils/accounts");


const createCorporateTrainee = async (req, res) =>{
    const {Username, Password} = req.body
    const Email = normalizeEmail(req.body.Email) || undefined
    // add doc 
    try{
        const problem = await accountInputError({Username, Email, Password})
        if(problem){
            return res.status(400).json({error: problem})
        }
        const CT = await CorporateTrainee.create({Username, Email, Password: await hashPassword(Password)})
        CT.Password = undefined
        res.status(200).json(CT)
    }catch(error){
        res.status(400).json({error: error.message})
    }
}

const reportCTProblem = async(req,res) => {
    const id = req.params.id;
    const TypeOfProblem = req.body.TypeOfProblem
    const Problem = req.body.Problem
    try{
        const CT = await CorporateTrainee.findById(id).populate('ReportedProblems');
        if(!CT){
            return res.status(400).json({error:"no such corporate trainee"});
        }
        const prob = await ReportedProblems.create({TypeOfProblem, Problem});
        CT.ReportedProblems.push(prob);
        await CorporateTrainee.findByIdAndUpdate(id,{ReportedProblems : CT.ReportedProblems},{new:true}).populate('ReportedProblems'); 
        res.status(200).json({"ReportedProblems" : CT.ReportedProblems});
    }
    
    catch(error){
        res.status(400).json({error: error.message})
    }

   }

   const viewCTReportedProblems = async(req,res) => {
    const id = req.params.id;
    if(!mongoose.Types.ObjectId.isValid(id)){
        return res.status(400).json({error:"no such corporate trainee"});
    }
    const data = await CorporateTrainee.findById(id).populate('ReportedProblems');
    const reportedProblems = []
   if(data){
     for (let index = 0; index <data.ReportedProblems.length; index++){
        reportedProblems.push(data.ReportedProblems[index]);
       }
       res.status(200).json({"ReportedProblems": reportedProblems});

   }
   else {

    res.status(400).json({error:"no such corporate trainee"});
   }
}

module.exports = {createCorporateTrainee ,reportCTProblem, viewCTReportedProblems}
