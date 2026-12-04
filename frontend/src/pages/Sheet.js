import { Link } from "react-router-dom";
import { Page } from "../components/Layout";
import { PageHeader } from "../components/ui";

// Sample exercise sheet. Like the exam, its questions are fixed in the code.
const QUESTIONS = [
    "Explain in two sentences what an algorithm is.",
    "What does CS stand for?",
    "Write the steps to find the largest number in a list.",
    "What is the difference between a list and a set?",
];

const Sheet = () => (
    <Page narrow>
        <PageHeader title="Exercise sheet" subtitle="Answer on paper or in your notes, then take the exam." />
        <div className="card">
            <ol className="lesson-list">
                {QUESTIONS.map((question, index) => (
                    <li key={index}><span className="lesson-no">{index + 1}</span><span>{question}</span></li>
                ))}
            </ol>
        </div>
        <div className="row" style={{ marginTop: 24 }}>
            <Link to="/quiz" className="btn">Take the exam</Link>
            <Link to="/mycourses" className="btn btn-secondary">Back to my courses</Link>
        </div>
    </Page>
);
export default Sheet
