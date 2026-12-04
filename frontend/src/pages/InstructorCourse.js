import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errorText } from '../api';
import { currentUserId } from '../auth';
import { Page } from '../components/Layout';
import { Field, Notice, PageHeader } from '../components/ui';

const EMPTY = { Title: '', Major: '', Hours: '', Price: '', Discount: '', ShortSummary: '', outline: '' };

// Instructor form for a new course. After saving, the instructor continues to the
// preview page to add a video.
const InstructorCourse = () => {
    const id = currentUserId();
    const navigate = useNavigate();
    const [form, setForm] = useState(EMPTY);
    const [subtitles, setSubtitles] = useState(['', '', '', '']);
    const [errors, setErrors] = useState({});
    const [failure, setFailure] = useState('');
    const [busy, setBusy] = useState(false);
    const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });
    const invalid = (name) => (errors[name] ? 'invalid' : '');

    const createCourse = async (e) => {
        e.preventDefault();
        const found = {};
        if (!form.Title.trim()) found.Title = 'Enter a title.';
        if (!form.Major.trim()) found.Major = 'Enter the subject.';
        if (form.Hours === '' || !(Number(form.Hours) > 0)) found.Hours = 'Enter the length in hours, above 0.';
        if (form.Price === '' || !(Number(form.Price) >= 0)) found.Price = 'Enter a price in USD, 0 or more.';
        if (form.Discount !== '' && !(Number(form.Discount) >= 0 && Number(form.Discount) <= 100)) found.Discount = 'Enter a percentage from 0 to 100.';
        if (!form.ShortSummary.trim()) found.ShortSummary = 'Describe the course in one or two sentences.';
        setErrors(found);
        setFailure('');
        if (Object.keys(found).length) return;

        // the API takes the course fields in the query string; Subtitles is repeated per lesson
        const params = new URLSearchParams({
            Title: form.Title.trim(), Major: form.Major.trim(), Hours: form.Hours, Price: form.Price,
            Discount: form.Discount === '' ? '0' : form.Discount, ShortSummary: form.ShortSummary.trim(), outline: form.outline.trim(),
        });
        subtitles.map((s) => s.trim()).filter(Boolean).forEach((s) => params.append('Subtitles', s));
        setBusy(true);
        try {
            const res = await api.post(`/createcourse/${id}?` + params.toString());
            navigate('/PreviewCourse?created=1&course=' + res.data.created._id);
        } catch (err) {
            setFailure(errorText(err, 'The course could not be created.'));
        } finally {
            setBusy(false);
        }
    }

    return (
        <Page narrow>
            <PageHeader title="Create a course" subtitle="The course appears in the catalogue as soon as you save it.">
                <Link to="/mycourses" className="btn btn-secondary">My courses</Link>
            </PageHeader>
            <form className="card form" onSubmit={createCourse} noValidate>
                <Field label="Title" id="course-title" error={errors.Title}>
                    <input id="course-title" type="text" className={invalid('Title')} value={form.Title} onChange={set('Title')} />
                </Field>
                <div className="form-row">
                    <Field label="Subject" id="course-major" error={errors.Major} hint="For example Web Development">
                        <input id="course-major" type="text" className={invalid('Major')} value={form.Major} onChange={set('Major')} />
                    </Field>
                    <Field label="Length (hours)" id="course-hours" error={errors.Hours}>
                        <input id="course-hours" type="number" min="0" step="any" className={invalid('Hours')} value={form.Hours} onChange={set('Hours')} />
                    </Field>
                </div>
                <div className="form-row">
                    <Field label="Price (USD)" id="course-price" error={errors.Price} hint="0 makes the course free">
                        <input id="course-price" type="number" min="0" step="any" className={invalid('Price')} value={form.Price} onChange={set('Price')} />
                    </Field>
                    <Field label="Discount (%)" id="course-discount" error={errors.Discount} hint="Optional. You can change it later.">
                        <input id="course-discount" type="number" min="0" max="100" className={invalid('Discount')} value={form.Discount} onChange={set('Discount')} />
                    </Field>
                </div>
                <Field label="Short summary" id="course-summary" error={errors.ShortSummary} hint="Shown on the course card">
                    <textarea id="course-summary" style={{ minHeight: 70 }} className={invalid('ShortSummary')} value={form.ShortSummary} onChange={set('ShortSummary')}></textarea>
                </Field>
                <Field label="Outline" id="course-outline" hint="Optional. A longer description for the course page.">
                    <textarea id="course-outline" value={form.outline} onChange={set('outline')}></textarea>
                </Field>
                <div className="field">
                    <span className="label">Subtitles (lessons)</span>
                    <div className="form-row">
                        {subtitles.map((value, index) => (
                            <input key={index} type="text" aria-label={'Subtitle ' + (index + 1)} placeholder={'Subtitle ' + (index + 1)} value={value}
                                onChange={(e) => setSubtitles(subtitles.map((s, i) => (i === index ? e.target.value : s)))} />
                        ))}
                    </div>
                    <div><button type="button" className="btn btn-ghost btn-sm" onClick={() => setSubtitles([...subtitles, ''])}>Add another subtitle</button></div>
                </div>
                <Notice type="error">{failure}</Notice>
                {Object.keys(errors).length > 0 && <Notice type="error">Please correct the marked fields.</Notice>}
                <div><button className="btn" disabled={busy}>{busy ? 'Creating…' : 'Create course'}</button></div>
            </form>
        </Page>
    )
}

export default InstructorCourse;
