import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ReactPlayer from 'react-player';
import api, { errorText } from '../api';
import { currentUserId } from '../auth';
import { Page } from '../components/Layout';
import { Empty, Field, Loading, Notice, PageHeader, useLoad } from '../components/ui';

// Preview video of one of the instructor's courses.
// ?course=<id> picks the course; without it the course created last is used.
const PreviewCourse = () => {
    const id = currentUserId();
    const [params] = useSearchParams();
    const wanted = params.get('course');
    const [url, seturl] = useState('');
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(false);

    const { data: course, loading, error, reload } = useLoad(async () => {
        const list = (await api.get(`/viewcourses/${id}`)).data.CourseList || [];
        const found = wanted ? list.find((c) => c._id === wanted) : list[list.length - 1];
        if (found) seturl(found.PreviewLink || found.URL || '');
        return found || null;
    }, [id, wanted]);

    const AddURL = async (e) => {
        e.preventDefault();
        if (!/^https?:\/\/\S+$/i.test(url.trim())) {
            return setResult({ type: 'error', text: 'Enter a full video address that starts with http:// or https://.' });
        }
        setBusy(true);
        try {
            await api.post(`/addurl/${id}`, null, { params: { URL: url.trim(), courseId: course._id } });
            setResult({ type: 'success', text: 'The preview video was saved.' });
            reload();
        } catch (err) {
            setResult({ type: 'error', text: errorText(err, 'The video could not be saved.') });
        } finally {
            setBusy(false);
        }
    }

    if (loading && !course) return <Page><Loading /></Page>;
    if (error) return <Page><Notice type="error">{error}</Notice></Page>;
    if (!course) {
        return <Page narrow><Empty title="No course to preview">Create a course first, then add its preview video here.<div><Link to="/InstructorCourse" className="btn">Create a course</Link></div></Empty></Page>;
    }
    const subtitles = (course.Subtitles || []).filter(Boolean);
    const saved = course.PreviewLink || course.URL;

    return (
        <Page narrow>
            <PageHeader title="Preview video" subtitle={course.Title}>
                <Link to="/mycourses" className="btn btn-secondary">My courses</Link>
                <Link to={'/course/' + course._id} className="btn btn-secondary">Open course page</Link>
            </PageHeader>
            <div className="stack">
                {params.get('created') && <Notice type="success">The course was created. Add a preview video, or do it later from "My courses".</Notice>}
                <form className="card form" onSubmit={AddURL} noValidate>
                    <Field label="Video address" id="preview-url" hint="A YouTube link or a link to a video file. Guests see this video on the course page.">
                        <input id="preview-url" type="url" placeholder="https://www.youtube.com/watch?v=..." value={url} onChange={(e) => seturl(e.target.value)} />
                    </Field>
                    {result && <Notice type={result.type}>{result.text}</Notice>}
                    <div><button className="btn" disabled={busy || !url.trim()}>{busy ? 'Saving…' : 'Save video'}</button></div>
                </form>
                {saved ? (
                    <div className="video-frame"><ReactPlayer url={saved} controls light width="100%" height="100%" /></div>
                ) : (
                    <Empty title="No preview video yet">Save a video address to see the player here.</Empty>
                )}
                <div className="card">
                    <h2>Subtitles</h2>
                    {subtitles.length === 0 ? <p className="muted" style={{ margin: 0 }}>This course has no subtitles.</p> : (
                        <ol className="lesson-list">
                            {subtitles.map((subtitle, index) => <li key={index}><span className="lesson-no">{index + 1}</span><span>{subtitle}</span></li>)}
                        </ol>
                    )}
                </div>
            </div>
        </Page>
    )
}

export default PreviewCourse
