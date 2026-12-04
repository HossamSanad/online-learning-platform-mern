import React, { useState } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import api, { errorText } from '../api';
import { currentUserId } from '../auth';
import { Price } from '../components/CourseDetails';
import { Page } from '../components/Layout';
import { Empty, Field, Loading, Notice, PageHeader, StatusBadge, isEmail, useLoad, MIN_PASSWORD_LENGTH } from '../components/ui';

// ---- accounts ----
const ACCOUNT_PATHS = { admin: '/addAdmin', instructor: '/instructor', corporate: '/corporateTrainee' };
const ACCOUNT_LABELS = { admin: 'Admin', instructor: 'Instructor', corporate: 'Corporate trainee' };

const Accounts = () => {
    const [accountType, setAccountType] = useState('admin');
    const [Username, setUsername] = useState('');
    const [Email, setEmail] = useState('');
    const [Password, setPassword] = useState('');
    const [errors, setErrors] = useState({});
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(false);

    const addAccount = async (e) => {
        e.preventDefault();
        const found = {};
        if (!Username.trim()) found.Username = 'Enter a username.';
        if (!isEmail(Email)) found.Email = 'Enter a valid email address.';
        if (Password.length < MIN_PASSWORD_LENGTH) found.Password = 'Use at least ' + MIN_PASSWORD_LENGTH + ' characters.';
        setErrors(found);
        setResult(null);
        if (Object.keys(found).length) return;
        setBusy(true);
        try {
            await api.post(ACCOUNT_PATHS[accountType], { Username: Username.trim(), Email: Email.trim(), Password });
            setResult({ type: 'success', text: ACCOUNT_LABELS[accountType] + ' account for ' + Email.trim() + ' was added.' });
            setUsername('');
            setEmail('');
            setPassword('');
        } catch (err) {
            setResult({ type: 'error', text: errorText(err, 'The account could not be added.') });
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="page-narrow">
            <form className="card form" onSubmit={addAccount} noValidate>
                <div>
                    <h2>Add an account</h2>
                    <p className="muted" style={{ margin: 0 }}>Individual trainees and instructors can also sign up themselves. Admin accounts are only created here.</p>
                </div>
                <div className="field">
                    <span className="label" id="account-type">Account type</span>
                    <div className="choice-group" role="radiogroup" aria-labelledby="account-type">
                        {Object.keys(ACCOUNT_PATHS).map((type) => (
                            <label key={type} className={'choice' + (accountType === type ? ' selected' : '')}>
                                <input type="radio" name="accountType" value={type} checked={accountType === type} onChange={() => setAccountType(type)} />
                                {ACCOUNT_LABELS[type]}
                            </label>
                        ))}
                    </div>
                </div>
                <div className="form-row">
                    <Field label="Username" id="account-username" error={errors.Username}>
                        <input id="account-username" type="text" autoComplete="off" className={errors.Username ? 'invalid' : ''} value={Username} onChange={(e) => setUsername(e.target.value)} />
                    </Field>
                    <Field label="Email" id="account-email" error={errors.Email}>
                        <input id="account-email" type="email" autoComplete="off" className={errors.Email ? 'invalid' : ''} value={Email} onChange={(e) => setEmail(e.target.value)} />
                    </Field>
                </div>
                <Field label="Password" id="account-password" error={errors.Password} hint={'At least ' + MIN_PASSWORD_LENGTH + ' characters. Give it to the user; they can change it later.'}>
                    <input id="account-password" type="password" autoComplete="new-password" className={errors.Password ? 'invalid' : ''} value={Password} onChange={(e) => setPassword(e.target.value)} />
                </Field>
                {result && <Notice type={result.type}>{result.text}</Notice>}
                <div><button className="btn" disabled={busy}>{busy ? 'Adding…' : 'Add account'}</button></div>
            </form>
        </div>
    );
};

// ---- reported problems ----
const Problems = () => {
    const { data: problems, loading, error, reload } = useLoad(() => api.get('/viewAllReportedProblems').then((res) => res.data), []);
    const [result, setResult] = useState(null);
    const [show, setShow] = useState('open');

    const change = async (path, problem, text) => {
        try {
            await api.post(path, { id: problem._id });
            setResult({ type: 'success', text });
            reload();
        } catch (err) {
            setResult({ type: 'error', text: errorText(err, 'The problem could not be updated.') });
        }
    };
    const visible = (problems || []).filter((p) => show === 'all' || p.Status !== 'Resolved');

    return (
        <>
            <div className="row spread" style={{ marginBottom: 16 }}>
                <div className="choice-group">
                    <label className={'choice' + (show === 'open' ? ' selected' : '')}><input type="radio" name="show" checked={show === 'open'} onChange={() => setShow('open')} />Open</label>
                    <label className={'choice' + (show === 'all' ? ' selected' : '')}><input type="radio" name="show" checked={show === 'all'} onChange={() => setShow('all')} />All</label>
                </div>
                {result && <Notice type={result.type}>{result.text}</Notice>}
            </div>
            {loading && !problems && <Loading />}
            <Notice type="error">{error}</Notice>
            {problems && visible.length === 0 && <Empty title={show === 'open' ? 'No open problems' : 'No reported problems'}>Problems reported by instructors and trainees appear here.</Empty>}
            {visible.length > 0 && (
                <div className="table-wrap">
                    <table className="table">
                        <thead><tr><th>Type</th><th>Problem</th><th>Reported by</th><th>Status</th><th></th></tr></thead>
                        <tbody>
                            {visible.map((problem) => (
                                <tr key={problem._id}>
                                    <td><span className="chip">{problem.TypeOfProblem}</span></td>
                                    <td>
                                        {problem.Problem}
                                        {problem.FollowUps && problem.FollowUps.length > 0 && (
                                            <ul className="followups">{problem.FollowUps.map((text, i) => <li key={i}><strong>Follow-up:</strong> {text}</li>)}</ul>
                                        )}
                                    </td>
                                    <td>{problem.reporter ? <>{problem.reporter.Username}<div className="muted small">{problem.reporter.role}</div></> : <span className="muted">Unknown</span>}</td>
                                    <td><StatusBadge status={problem.Status} />{problem.MarkedAs === 'unseen' && <div className="muted small">New</div>}</td>
                                    <td className="actions">
                                        {problem.Status === 'unresolved' && <button type="button" className="btn btn-secondary btn-sm" onClick={() => change('/pendingProblem', problem, 'The problem was marked as pending.')}>Mark pending</button>}
                                        {problem.Status !== 'Resolved' && <button type="button" className="btn btn-sm" onClick={() => change('/resolveProblem', problem, 'The problem was marked as resolved.')}>Resolve</button>}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </>
    );
};

// ---- corporate course access requests ----
const Requests = () => {
    const id = currentUserId();
    const { data: requests, loading, error, reload } = useLoad(() => api.get(`/viewRequestedCourses/${id}`).then((res) => res.data), [id]);
    const [result, setResult] = useState(null);

    const GiveAccess = async (index) => {
        try {
            await api.post(`/GiveAccess/${id}`, { index });
            setResult({ type: 'success', text: 'Access was given. The course is now in the trainee\'s courses.' });
            reload();
        } catch (err) {
            setResult({ type: 'error', text: errorText(err, 'Access could not be given.') });
        }
    }

    return (
        <>
            {result && <div style={{ marginBottom: 16 }}><Notice type={result.type}>{result.text}</Notice></div>}
            {loading && !requests && <Loading />}
            <Notice type="error">{error}</Notice>
            {requests && requests.length === 0 && <Empty title="No access requests">Requests from corporate trainees appear here.</Empty>}
            {requests && requests.length > 0 && (
                <div className="table-wrap">
                    <table className="table">
                        <thead><tr><th>#</th><th>Request</th><th></th></tr></thead>
                        <tbody>
                            {requests.map((request, index) => (
                                <tr key={index}>
                                    <td>{index + 1}</td>
                                    <td>{request.text ? request.text : String(request)}</td>
                                    <td className="actions"><button type="button" className="btn btn-sm" onClick={() => GiveAccess(index)}>Give access</button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </>
    );
};

// ---- refund requests ----
const Refunds = () => {
    const { data: refunds, loading, error, reload } = useLoad(() => api.get('/viewRefundRequests').then((res) => res.data), []);
    const [result, setResult] = useState(null);

    const grantRefund = async (request) => {
        try {
            const res = await api.post(`/grantRefund`, { index: request.index });
            setResult(res.data.Wallet === null
                ? { type: 'warn', text: 'The request was removed: the trainee no longer has this course.' }
                : { type: 'success', text: 'Refund granted. The wallet of ' + (request.trainee ? request.trainee.Username : 'the trainee') + ' now holds ' + res.data.Wallet + ' USD.' });
            reload();
        } catch (err) {
            setResult({ type: 'error', text: errorText(err, 'The refund could not be granted.') });
        }
    }

    return (
        <>
            {result && <div style={{ marginBottom: 16 }}><Notice type={result.type}>{result.text}</Notice></div>}
            {loading && !refunds && <Loading />}
            <Notice type="error">{error}</Notice>
            {refunds && refunds.length === 0 && <Empty title="No refund requests">Refund requests from individual trainees appear here.</Empty>}
            {refunds && refunds.length > 0 && (
                <div className="table-wrap">
                    <table className="table">
                        <thead><tr><th>Trainee</th><th>Course</th><th className="num">Refund amount</th><th></th></tr></thead>
                        <tbody>
                            {refunds.map((request) => (
                                <tr key={request.index}>
                                    <td>{request.trainee ? <>{request.trainee.Username}<div className="muted small">{request.trainee.Email}</div></> : <span className="muted">Deleted account</span>}</td>
                                    <td>{request.course ? request.course.Title : <span className="muted">Deleted course</span>}</td>
                                    <td className="num">{request.course ? <Price course={request.course} /> : '–'}</td>
                                    <td className="actions"><button type="button" className="btn btn-sm" onClick={() => grantRefund(request)}>Refund to wallet</button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </>
    );
};

const TABS = [
    { key: 'accounts', label: 'Accounts', title: 'Accounts', subtitle: 'Add admins, instructors and corporate trainees.', view: Accounts },
    { key: 'problems', label: 'Reported problems', title: 'Reported problems', subtitle: 'Problems reported by instructors and trainees.', view: Problems },
    { key: 'requests', label: 'Access requests', title: 'Course access requests', subtitle: 'Corporate trainees ask for access to courses.', view: Requests },
    { key: 'refunds', label: 'Refunds', title: 'Refund requests', subtitle: 'A granted refund removes the course and pays its price into the trainee\'s wallet.', view: Refunds },
];

// Admin area: one page with four sections, each with its own address (/Admin/problems ...).
const Admin = () => {
    const { tab } = useParams();
    const current = TABS.find((t) => t.key === tab) || TABS[0];
    const View = current.view;
    return (
        <Page>
            <PageHeader title={current.title} subtitle={current.subtitle} />
            <nav className="tabs" aria-label="Admin sections">
                {TABS.map((t) => (
                    <NavLink key={t.key} to={'/Admin/' + t.key} className={'tab' + (t.key === current.key ? ' active' : '')}>{t.label}</NavLink>
                ))}
            </nav>
            <View />
        </Page>
    )
}

export default Admin;
