const ReportedProblems = require("../models/ReportedProblems");
const IndividualTrainee = require("../models/Individual_trainee");
const mongoose = require('mongoose');
const { hashPassword } = require("../utils/password");
const { accountInputError, normalizeEmail } = require("../utils/accounts");


const createIndividualTrainee = async (req, res) =>{
    const {Username, Password, Age , Experience_years,Phonenumber,Country, Faculty, Id} = req.body
    const Email = normalizeEmail(req.body.Email) || undefined
    // add doc 
    try{
        const problem = await accountInputError({Username, Email, Password})
        if(problem){
            return res.status(400).json({error: problem})
        }
        const IT = await IndividualTrainee.create({Username, Password: await hashPassword(Password), Age, Experience_years, Phonenumber, Country , Faculty, Id, Email})
        IT.Password = undefined
        res.status(200).json(IT)
    }catch(error){
        res.status(400).json({error: error.message})
    }
}


const reportITProblem = async(req,res) => {
    const id = req.params.id;

    const TypeOfProblem = req.body.TypeOfProblem
    const Problem = req.body.Problem
   

    try{
        const IT = await IndividualTrainee.findById(id).populate('ReportedProblems');
        if(!IT){
            return res.status(400).json({error:"no such individual trainee"});
        }
        const prob = await ReportedProblems.create({TypeOfProblem, Problem});
        IT.ReportedProblems.push(prob);
        await IndividualTrainee.findByIdAndUpdate(id,{ReportedProblems : IT.ReportedProblems},{new:true}).populate('ReportedProblems'); 
        res.status(200).json({"ReportedProblems" : IT.ReportedProblems});
    }
    
    catch(error){
        res.status(400).json({error: error.message})
    }

   }

   const viewITReportedProblems = async(req,res) => {
    const id = req.params.id;
    if(!mongoose.Types.ObjectId.isValid(id)){
        return res.status(400).json({error:"no such individual trainee"});
    }
    const data = await IndividualTrainee.findById(id).populate('ReportedProblems');
    const reportedProblems = []
   if(data){
     for (let index = 0; index <data.ReportedProblems.length; index++){
        reportedProblems.push(data.ReportedProblems[index]);
       }
       res.status(200).json({"ReportedProblems": reportedProblems});

   }
   else {

    res.status(400).json({error:"no such individual trainee"});
   }
}

module.exports = {createIndividualTrainee ,reportITProblem, viewITReportedProblems}
