import React, { useState } from 'react';
import api, { errorText } from '../api';
import { currentUserId } from '../auth';
import { Page } from './Layout';
import { Empty, Loading, Notice, PageHeader, StatusBadge, useLoad } from './ui';

const TYPES = ['Technical', 'Financial', 'Other'];

// "Report a problem" page shared by instructors and both kinds of trainee.
// reportPath and listPath are the role's endpoints; the user's id is appended.
const ReportProblems = ({ reportPath, listPath }) => {
    const id = currentUserId();
    const [TypeOfProblem, setTypeOfProblem] = useState('Technical');
    const [Problem, setProblem] = useState('');
    const [fieldError, setFieldError] = useState('');
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(false);
    const [FollowUps, setFollowUps] = useState({});
    const [followResult, setFollowResult] = useState({});
    const { data: problems, loading, error, reload } = useLoad(
        () => api.get(listPath + '/' + id).then((res) => res.data.ReportedProblems), [id, listPath]);

    const report = async (e) => {
        e.preventDefault();
        setResult(null);
        if (Problem.trim().length < 10) {
            return setFieldError('Describe the problem in at least 10 characters.');
        }
        setFieldError('');
        setBusy(true);
        try {
            await api.post(reportPath + '/' + id, { TypeOfProblem, Problem: Problem.trim() });
            setResult({ type: 'success', text: 'Your problem was recorded. An admin will look at it.' });
            setProblem('');
            reload();
        } catch (err) {
            setResult({ type: 'error', text: errorText(err, 'Your problem could not be recorded.') });
        } finally {
            setBusy(false);
        }
    };

    const followUp = async (e, problemId) => {
        e.preventDefault();
        const FollowUp = (FollowUps[problemId] || '').trim();
        if (!FollowUp) {
            return setFollowResult({ ...followResult, [problemId]: 'Write your follow-up first.' });
        }
        try {
            await api.post('/followUpProblem/' + problemId, { FollowUp });
            setFollowUps({ ...FollowUps, [problemId]: '' });
            setFollowResult({ ...followResult, [problemId]: '' });
            reload();
        } catch (err) {
            setFollowResult({ ...followResult, [problemId]: errorText(err, 'Your follow-up could not be recorded.') });
        }
    };

    return (
        <Page>
            <PageHeader title="Report a problem" subtitle="Tell the admins what went wrong and follow the status of your reports." />
            <div className="split">
                <section>
                    <h2>Your reports</h2>
                    {loading && !problems && <Loading />}
                    <Notice type="error">{error}</Notice>
                    {problems && problems.length === 0 && (
                        <Empty title="No reports yet">Problems you report appear here with their status.</Empty>
                    )}
                    {problems && [...problems].reverse().map((problem) => (
                        <div className="problem" key={problem._id}>
                            <div className="problem-head">
                                <span className="chip">{problem.TypeOfProblem}</span>
                                <StatusBadge status={problem.Status} />
                            </div>
                            <p style={{ margin: 0 }}>{problem.Problem}</p>
                            {problem.FollowUps && problem.FollowUps.length > 0 && (
                                <ul className="followups">
                                    {problem.FollowUps.map((text, i) => <li key={i}><strong>Follow-up:</strong> {text}</li>)}
                                </ul>
                            )}
                            {problem.Status !== 'Resolved' && (
                                <form className="inline-form" style={{ marginTop: 12 }} onSubmit={(e) => followUp(e, problem._id)}>
                                    <input type="text" aria-label="Follow-up" placeholder="Add a follow-up"
                                        value={FollowUps[problem._id] || ''}
                                        onChange={(e) => setFollowUps({ ...FollowUps, [problem._id]: e.target.value })} />
                                    <button className="btn btn-secondary btn-sm">Send follow-up</button>
                                </form>
                            )}
                            {followResult[problem._id] && <p className="small" style={{ color: 'var(--danger)', margin: '6px 0 0' }}>{followResult[problem._id]}</p>}
                        </div>
                    ))}
                </section>
                <aside>
                    <form className="card form" onSubmit={report} noValidate>
                        <h2>New report</h2>
                        <div className="field">
                            <label htmlFor="problem-type">Type of problem</label>
                            <select id="problem-type" value={TypeOfProblem} onChange={(e) => setTypeOfProblem(e.target.value)}>
                                {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <div className="field">
                            <label htmlFor="problem-text">What happened?</label>
                            <textarea id="problem-text" value={Problem} className={fieldError ? 'invalid' : ''}
                                onChange={(e) => setProblem(e.target.value)}></textarea>
                            {fieldError && <span className="error" role="alert">{fieldError}</span>}
                        </div>
                        {result && <Notice type={result.type}>{result.text}</Notice>}
                        <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send report'}</button>
                    </form>
                </aside>
            </div>
        </Page>
    );
};

export default ReportProblems;
