import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import StripeCheckOut from "react-stripe-checkout"
import ReactPlayer from "react-player";
import api, { errorText } from "../api";
import { currentSession } from "../auth";
import { Price } from "../components/CourseDetails";
import { discountOf, priceAfterDiscount } from "../currency";
import { Page } from "../components/Layout";
import { Empty, Loading, Notice, Stars, useLoad } from "../components/ui";

const STRIPE_KEY = process.env.REACT_APP_KEY;

// Public course page. What the box on the right offers depends on who is looking:
//   guest               -> log in to enrol
//   individual trainee  -> pay with a card (Stripe Checkout), or enrol directly when the course is free
//   corporate trainee   -> request access from an admin (no prices shown)
//   instructor, admin   -> nothing to buy
const Course = () => {
    const { id } = useParams();
    const session = currentSession();
    const role = session ? session.role : 'guest';
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(false);

    const { data: res, loading, error } = useLoad(() => api.get('/getCourse/' + id).then((r) => r.data), [id]);
    // courses of the logged-in trainee, to know whether this one is already theirs
    const owned = useLoad(async () => {
        if (role !== 'individual' && role !== 'corporate') return [];
        const path = role === 'corporate' ? '/getcorporateTraineeCourses/' : '/getindividualTraineeCourses/';
        const r = await api.get(path + session.id);
        return ((r.data[0] && r.data[0].Course) || []).map((c) => c._id);
    }, [id, role]);
    const hasCourse = owned.data && owned.data.includes(id);

    const RequestAccess = async () => {
        setBusy(true);
        try {
            await api.post(`/Requestaccess/${session.id}/${id}`);
            setResult({ type: 'success', text: 'Your request was sent. An admin will review it.' });
        } catch (e) {
            setResult({ type: 'error', text: errorText(e, 'The request could not be sent.') });
        } finally {
            setBusy(false);
        }
    }

    // token is the one-time card token from Stripe Checkout; it is undefined for a free course.
    // The server works out the amount itself from the course id.
    const makePayment = async (token) => {
        setBusy(true);
        try {
            await api.post("/payment", { product: { _id: id }, token });
            setResult({ type: 'success', text: 'You are enrolled. The course is now in "My courses".' });
            owned.reload();
        } catch (e) {
            setResult({ type: 'error', text: errorText(e, 'The payment failed. You were not charged.') });
        } finally {
            setBusy(false);
        }
    }

    if (loading) return <Page><Loading label="Loading the course…" /></Page>;
    if (error || !res) {
        return <Page><Empty title="Course not found">This course does not exist or was removed.<div><Link to="/search" className="btn">Browse courses</Link></div></Empty></Page>;
    }

    const discount = discountOf(res);
    const toPay = priceAfterDiscount(res);
    const instructors = (res.Instructor_id || []).filter(Boolean);
    const lessons = (res.Subtitles || []).filter(Boolean);
    const oldLessons = (res.Subtitle || []).filter((s) => s && s.name);

    return (
        <Page>
            <p className="small"><Link to="/search">Courses</Link> / {res.Major}</p>
            <div className="split">
                <div className="stack">
                    <div>
                        <span className="chip">{res.Major}</span>
                        <h1 style={{ marginTop: 12 }}>{res.Title}</h1>
                        <p className="muted" style={{ fontSize: '1.05rem' }}>{res.ShortSummary}</p>
                        <div className="row muted small">
                            <Stars value={res.Rating} count={res.Ratings ? res.Ratings.length : 0} />
                            <span>{res.Hours} hours</span>
                            {instructors.length > 0 && <span>Taught by {instructors.map((i) => i.Username).join(', ')}</span>}
                        </div>
                    </div>

                    {res.PreviewLink && (
                        <section>
                            <h2>Course preview</h2>
                            <div className="video-frame"><ReactPlayer url={res.PreviewLink} controls light width="100%" height="100%" /></div>
                        </section>
                    )}

                    <section className="card">
                        <h2>Course outline</h2>
                        {res.outline ? <p>{res.outline}</p> : !lessons.length && !oldLessons.length && <p className="muted">The instructor has not added an outline yet.</p>}
                        {(lessons.length > 0 || oldLessons.length > 0) && (
                            <ol className="lesson-list">
                                {lessons.map((name, index) => (
                                    <li key={index}><span className="lesson-no">{index + 1}</span><span>{name}</span></li>
                                ))}
                                {oldLessons.map((s, index) => (
                                    <li key={'old' + index}><span className="lesson-no">{lessons.length + index + 1}</span><span>{s.name}{s.Hour ? ' (' + s.Hour + ' hours)' : ''}</span></li>
                                ))}
                            </ol>
                        )}
                    </section>

                    {instructors.length > 0 && (
                        <section className="card">
                            <h2>{instructors.length === 1 ? 'Instructor' : 'Instructors'}</h2>
                            {instructors.map((i) => (
                                <div key={i._id} style={{ marginTop: 8 }}>
                                    <strong>{i.Username}</strong> <Stars value={i.Rating} />
                                    {i.Biography && <p className="muted" style={{ margin: '4px 0 0' }}>{i.Biography}</p>}
                                </div>
                            ))}
                        </section>
                    )}

                    {res.Reviews && res.Reviews.length > 0 && (
                        <section className="card">
                            <h2>Reviews</h2>
                            <ul className="followups">{res.Reviews.map((text, i) => <li key={i}>{text}</li>)}</ul>
                        </section>
                    )}
                </div>

                <aside className="card stack side-sticky">
                    {role !== 'corporate' && (
                        <div>
                            <Price course={res} big />
                            {discount > 0 && <div style={{ marginTop: 6 }}><span className="badge badge-sale">{discount}% off</span></div>}
                        </div>
                    )}
                    {role === 'corporate' && <div><h3>Company access</h3><p className="muted small" style={{ margin: 0 }}>Your company pays for your courses. Ask an admin to open this one for you.</p></div>}
                    <dl className="kv">
                        <dt>Length</dt><dd>{res.Hours} hours</dd>
                        <dt>Lessons</dt><dd>{lessons.length + oldLessons.length || '–'}</dd>
                        <dt>Subject</dt><dd>{res.Major}</dd>
                    </dl>

                    {result && <Notice type={result.type}>{result.text}</Notice>}

                    {role === 'guest' && (
                        <>
                            <Link to="/login" className="btn btn-block">Log in to enrol</Link>
                            <p className="muted small" style={{ margin: 0 }}>New here? <Link to="/signup">Create an account</Link>.</p>
                        </>
                    )}
                    {hasCourse && <Link to={'/mycourse/' + id} className="btn btn-block">Go to the course</Link>}
                    {role === 'corporate' && !hasCourse && (
                        <button type="button" className="btn btn-block" disabled={busy || (result && result.type === 'success')} onClick={RequestAccess}>Request access</button>
                    )}
                    {role === 'individual' && !hasCourse && toPay === 0 && (
                        <button type="button" className="btn btn-block" disabled={busy} onClick={() => makePayment()}>Enrol for free</button>
                    )}
                    {role === 'individual' && !hasCourse && toPay > 0 && (STRIPE_KEY ? (
                        <div className="stripe-wrap">
                            <StripeCheckOut stripeKey={STRIPE_KEY} token={makePayment} name="Anonymous Learning"
                                description={res.Title} amount={Math.round(toPay * 100)} currency="USD">
                                <button type="button" className="btn btn-block" disabled={busy}>Pay with card</button>
                            </StripeCheckOut>
                            <p className="muted small" style={{ margin: '8px 0 0' }}>The card is charged in USD through Stripe.</p>
                        </div>
                    ) : (
                        <>
                            <button type="button" className="btn btn-block" disabled>Pay with card</button>
                            <Notice type="warn">Card payments are not set up on this installation (no Stripe key).</Notice>
                        </>
                    ))}
                    {(role === 'instructor' || role === 'admin') && (
                        <p className="muted small" style={{ margin: 0 }}>Only trainees can enrol in courses.</p>
                    )}
                </aside>
            </div>
        </Page>
    );
}
export default Course
