import React from 'react';
import ReportProblems from '../components/ReportProblems';

// The page itself is shared (components/ReportProblems.js); only the endpoints differ per role.
const InstructorReportedProblem = () => (
    <ReportProblems reportPath="/reportAProblem" listPath="/viewReportedProblems" />
);

export default InstructorReportedProblem;
