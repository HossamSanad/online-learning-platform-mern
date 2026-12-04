import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import ReactPlayer from "react-player";
import FileDownload from "js-file-download";
import api, { errorText } from "../api";
import { currentSession } from "../auth";
import Notes from "../components/Notes";
import { Page } from "../components/Layout";
import { Empty, Loading, Notice, Stars, useLoad } from "../components/ui";

// A course the trainee has: video, lessons, exercises, notes, certificate and refund.
const MyCourse = () => {
    const { id } = useParams();
    const session = currentSession();
    const corporate = session.role === 'corporate';
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(false);

    const { data: res, loading, error } = useLoad(async () => {
        const path = corporate ? '/getcorporateTraineeCourses/' : '/getindividualTraineeCourses/';
        const mine = await api.get(path + session.id);
        const has = ((mine.data[0] && mine.data[0].Course) || []).some((c) => c._id === id);
        if (!has) return null;
        return (await api.get('/getCourse/' + id)).data;
    }, [id]);

    const act = async (work, failText) => {
        setBusy(true);
        setResult(null);
        try {
            setResult({ type: 'success', text: await work() });
        } catch (e) {
            setResult({ type: 'error', text: errorText(e, failText) });
        } finally {
            setBusy(false);
        }
    };
    const download = () => act(async () => {
        const response = await api.get('/certificate', { responseType: 'blob' });
        FileDownload(response.data, "Certificate.txt");
        return 'The certificate was downloaded.';
    }, 'The certificate could not be downloaded.');
    const mailCertificate = () => act(async () => {
        await api.post('/api/congrats');
        return 'The certificate was sent to your email address.';
    }, 'The email could not be sent.');
    const refund = () => act(async () => {
        await api.post("/reqrefund", { id });
        return 'Your refund request was sent. An admin will review it.';
    }, 'The refund could not be requested.');

    if (loading) return <Page><Loading label="Loading the course…" /></Page>;
    if (error) return <Page><Notice type="error">{error}</Notice></Page>;
    if (!res) {
        return <Page><Empty title="This course is not in your courses">You can open it from the catalogue.<div><Link to={'/course/' + id} className="btn">View the course page</Link></div></Empty></Page>;
    }

    const lessons = (res.Subtitles || []).filter(Boolean);
    const video = res.URL || res.PreviewLink;
    const mailNote = result && result.type === 'error' && result.text === 'the email could not be sent'
        ? 'The email could not be sent. The mail service of this server may not be set up.' : null;

    return (
        <Page>
            <p className="small"><Link to="/mycourses">My courses</Link> / {res.Title}</p>
            <div className="split">
                <div className="stack">
                    <div>
                        <span className="chip">{res.Major}</span>
                        <h1 style={{ marginTop: 12 }}>{res.Title}</h1>
                        <div className="row muted small"><Stars value={res.Rating} /><span>{res.Hours} hours</span></div>
                    </div>

                    <section>
                        <h2>Video</h2>
                        {video ? (
                            <div className="video-frame"><ReactPlayer url={video} controls light width="100%" height="100%" /></div>
                        ) : (
                            <Empty title="No video yet">The instructor has not added a video to this course.</Empty>
                        )}
                    </section>

                    <section className="card">
                        <h2>Lessons</h2>
                        {lessons.length === 0 ? <p className="muted">The instructor has not listed any lessons.</p> : (
                            <ol className="lesson-list">
                                {lessons.map((name, index) => <li key={index}><span className="lesson-no">{index + 1}</span><span>{name}</span></li>)}
                            </ol>
                        )}
                    </section>

                    <section className="card">
                        <h2>Exercises</h2>
                        <p className="muted">Practise with the exercise sheet, then take the exam.</p>
                        <div className="row">
                            <Link to="/sheet" className="btn btn-secondary">Exercise sheet</Link>
                            <Link to="/quiz" className="btn">Take the exam</Link>
                        </div>
                    </section>

                    <section className="card">
                        <h2>Notes</h2>
                        <Notes courseId={id} courseTitle={res.Title} />
                    </section>
                </div>

                <aside className="card stack side-sticky">
                    <h3>Course actions</h3>
                    {result && <Notice type={result.type}>{mailNote || result.text}</Notice>}
                    <Link to={'/ratecourse/' + id} className="btn btn-block">Rate course and instructor</Link>
                    <button type="button" className="btn btn-secondary btn-block" disabled={busy} onClick={download}>Download certificate</button>
                    <button type="button" className="btn btn-secondary btn-block" disabled={busy} onClick={mailCertificate}>Email me the certificate</button>
                    {!corporate && (
                        <>
                            <button type="button" className="btn btn-danger btn-block" disabled={busy} onClick={refund}>Request a refund</button>
                            <p className="muted small" style={{ margin: 0 }}>A granted refund goes to your <Link to="/wallet">wallet</Link>. See the <Link to="/policy">refund policy</Link>.</p>
                        </>
                    )}
                </aside>
            </div>
        </Page>
    );
}
export default MyCourse
