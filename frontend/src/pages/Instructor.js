import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorText } from '../api';
import { currentUserId } from '../auth';
import { Page } from '../components/Layout';
import { Empty, Field, Loading, Notice, PageHeader, Stars, isEmail, useLoad } from '../components/ui';

// Instructor profile: edit email and biography, see own ratings and reviews and those of the courses.
const Instructor = () => {
    const id = currentUserId();
    const [email, setEmail] = useState('');
    const [biography, setBiography] = useState('');
    const [emailResult, setEmailResult] = useState(null);
    const [bioResult, setBioResult] = useState(null);

    const { data, loading, error, reload } = useLoad(async () => {
        const [profile, courses, ratings, reviews] = await Promise.all([
            api.get(`/getinstructor/${id}`), api.get(`/viewcourses/${id}`),
            api.get(`/viewMyRatings/${id}`), api.get(`/viewMyReviews/${id}`)]);
        setEmail(profile.data.Email || '');
        setBiography(profile.data.Biography || '');
        return { profile: profile.data, courses: courses.data.CourseList || [], ratings: ratings.data.Rating || [], reviews: reviews.data.Reviews || [] };
    }, [id]);

    const editEmail = async (e) => {
        e.preventDefault();
        if (!isEmail(email)) {
            return setEmailResult({ type: 'error', text: 'Enter a valid email address.' });
        }
        try {
            await api.post(`/editEmail/${id}`, null, { params: { Email: email.trim() } });
            setEmailResult({ type: 'success', text: 'Email updated. Use it the next time you log in.' });
            reload();
        } catch (err) {
            setEmailResult({ type: 'error', text: errorText(err, 'The email could not be updated.') });
        }
    }
    const editBiography = async (e) => {
        e.preventDefault();
        try {
            await api.post(`/editBiography/${id}`, null, { params: { Biography: biography.trim() } });
            setBioResult({ type: 'success', text: 'Biography updated.' });
            reload();
        } catch (err) {
            setBioResult({ type: 'error', text: errorText(err, 'The biography could not be updated.') });
        }
    }

    if (loading && !data) return <Page><Loading label="Loading your profile…" /></Page>;
    if (error) return <Page><Notice type="error">{error}</Notice></Page>;
    const average = data.ratings.length ? data.ratings.reduce((a, b) => a + b, 0) / data.ratings.length : 0;
    const courseReviews = data.courses.flatMap((c) => (c.Reviews || []).map((text) => ({ course: c.Title, text })));

    return (
        <Page>
            <PageHeader title="Profile" subtitle={data.profile.Username}>
                <Link to="/P" className="btn btn-secondary">Change password</Link>
            </PageHeader>
            <div className="grid-2">
                <form className="card form" onSubmit={editEmail} noValidate>
                    <h2>Email</h2>
                    <Field label="Email address" id="profile-email" hint="This is the address you log in with.">
                        <input id="profile-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                    </Field>
                    {emailResult && <Notice type={emailResult.type}>{emailResult.text}</Notice>}
                    <div><button className="btn" disabled={email.trim() === (data.profile.Email || '')}>Save email</button></div>
                </form>
                <form className="card form" onSubmit={editBiography}>
                    <h2>Biography</h2>
                    <Field label="About you" id="profile-bio" hint="Shown on the pages of your courses.">
                        <textarea id="profile-bio" value={biography} maxLength={600} onChange={(e) => setBiography(e.target.value)}></textarea>
                    </Field>
                    {bioResult && <Notice type={bioResult.type}>{bioResult.text}</Notice>}
                    <div><button className="btn" disabled={biography.trim() === (data.profile.Biography || '')}>Save biography</button></div>
                </form>
            </div>

            <div className="section grid-2">
                <div className="card">
                    <h2>Your rating</h2>
                    {data.ratings.length === 0 ? <p className="muted">No trainee has rated you yet.</p> : (
                        <p><span className="stat-value">{average.toFixed(1)}</span> <Stars value={average} count={data.ratings.length} /></p>
                    )}
                    <h3 style={{ marginTop: 16 }}>Reviews about you</h3>
                    {data.reviews.length === 0 ? <p className="muted" style={{ margin: 0 }}>No reviews yet.</p> : (
                        <ul className="followups">{data.reviews.map((text, i) => <li key={i}>{text}</li>)}</ul>
                    )}
                </div>
                <div className="card">
                    <h2>Course ratings</h2>
                    {data.courses.length === 0 ? <p className="muted">You have no courses yet.</p> : (
                        <ul className="lesson-list">
                            {data.courses.map((c) => (
                                <li key={c._id} style={{ justifyContent: 'space-between' }}><Link to={'/course/' + c._id}>{c.Title}</Link><Stars value={c.Rating} count={c.Ratings ? c.Ratings.length : 0} /></li>
                            ))}
                        </ul>
                    )}
                    <h3 style={{ marginTop: 16 }}>Course reviews</h3>
                    {courseReviews.length === 0 ? <p className="muted" style={{ margin: 0 }}>No reviews yet.</p> : (
                        <ul className="followups">{courseReviews.map((r, i) => <li key={i}><strong>{r.course}:</strong> {r.text}</li>)}</ul>
                    )}
                </div>
            </div>
            {data.courses.length === 0 && (
                <div className="section"><Empty title="Create your first course">Ratings and reviews appear once trainees take your courses.<div><Link to="/InstructorCourse" className="btn">Create a course</Link></div></Empty></div>
            )}
        </Page>
    )
}

export default Instructor;
