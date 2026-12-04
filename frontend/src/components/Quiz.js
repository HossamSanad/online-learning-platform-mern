import React, { useState } from "react";
import { Link } from "react-router-dom";
import Option from "./Option";
import { Page } from "./Layout";
import { PageHeader } from "./ui";

// Sample exam. The questions are fixed in the code: the 2022 project had no question bank.
const questions = [
    { text: "What is Computer Science?", options: ["The study of algorithms", "The study of loops", "The study of equations", "The study of vectors"], correct: 0 },
    { text: "What is the GCD of 132 and 168?", options: ["17", "12", "15", "13"], correct: 1 },
    { text: "What is the length of the list A = {1, 2, 3, 4}?", options: ["4", "3", "2", "5"], correct: 0 },
    { text: "What is the element at position 2 of the list A = [0, 1, 9, 3]?", options: ["1", "9", "3", "0"], correct: 1 },
];

const Quiz = () => {
    const [currentQuestion, setCurrentQuestion] = useState(0);
    // answers[i] is the option picked for question i
    const [answers, setAnswers] = useState([]);

    const finished = currentQuestion >= questions.length;
    const score = answers.filter((picked, i) => picked === questions[i].correct).length;
    const picked = answers[currentQuestion];
    const answered = picked !== undefined;

    const pick = (option) => {
        if (answered) return;
        const next = [...answers];
        next[currentQuestion] = option;
        setAnswers(next);
    };
    const restart = () => {
        setAnswers([]);
        setCurrentQuestion(0);
    };

    return (
        <Page narrow>
            <PageHeader title="Sample exam" subtitle="Four multiple-choice questions. Each question can be answered once." />
            <div className="card">
                {finished ? (
                    <div className="stack">
                        <h2>Result</h2>
                        <p><span className="stat-value">{score} of {questions.length}</span> correct ({Math.round((score / questions.length) * 100)}%)</p>
                        <div className="row">
                            <button type="button" className="btn" onClick={restart}>Try again</button>
                            <Link to="/mycourses" className="btn btn-secondary">Back to my courses</Link>
                        </div>
                    </div>
                ) : (
                    <div className="stack">
                        <div className="row spread small muted">
                            <span>Question {currentQuestion + 1} of {questions.length}</span>
                            <span>Score: {score}</span>
                        </div>
                        <div className="progress"><span style={{ width: (currentQuestion / questions.length) * 100 + '%' }}></span></div>
                        <h2>{questions[currentQuestion].text}</h2>
                        <div>
                            {questions[currentQuestion].options.map((text, option) => {
                                let state = '';
                                if (answered && option === questions[currentQuestion].correct) state = 'correct';
                                else if (answered && option === picked) state = 'wrong';
                                return <Option key={option} text={text} state={state} disabled={answered} onPick={() => pick(option)} />;
                            })}
                        </div>
                        <div className="row">
                            <button type="button" className="btn" disabled={!answered} onClick={() => setCurrentQuestion(currentQuestion + 1)}>
                                {currentQuestion === questions.length - 1 ? 'Show result' : 'Next question'}
                            </button>
                            {!answered && <span className="muted small">Choose an answer to continue.</span>}
                        </div>
                    </div>
                )}
            </div>
        </Page>
    );
};

export default Quiz
