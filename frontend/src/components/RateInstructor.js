import React, { useState } from 'react';
import api, { errorText } from '../api';
import { Notice, StarInput } from './ui';

// Rating form used twice on the "Rate" page: once for the course (POST /rateCourse) and once
// for its instructor (POST /rateInstructor). Both take { id: course id, rate, review }.
const RatingForm = ({ courseId, endpoint, title, hint }) => {
    const [rate, setRate] = useState(0);
    const [review, setReview] = useState('');
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        if (!rate) {
            return setResult({ type: 'error', text: 'Choose between 1 and 5 stars.' });
        }
        setBusy(true);
        try {
            await api.post(endpoint, { id: courseId, rate, review });
            setResult({ type: 'success', text: 'Thank you. Your rating was saved.' });
            setReview('');
        } catch (err) {
            setResult({ type: 'error', text: errorText(err, 'The rating could not be saved.') });
        } finally {
            setBusy(false);
        }
    };

    return (
        <form className="card form" onSubmit={submit}>
            <div>
                <h2>{title}</h2>
                <p className="muted" style={{ margin: 0 }}>{hint}</p>
            </div>
            <StarInput value={rate} onChange={setRate} label={title} />
            <div className="field">
                <label htmlFor={'review-' + endpoint}>Review (optional)</label>
                <textarea id={'review-' + endpoint} value={review} maxLength={1000} onChange={(e) => setReview(e.target.value)}></textarea>
            </div>
            {result && <Notice type={result.type}>{result.text}</Notice>}
            <div><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save rating'}</button></div>
        </form>
    );
};

export default RatingForm;
