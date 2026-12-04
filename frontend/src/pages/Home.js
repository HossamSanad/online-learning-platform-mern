import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";
import { ROLE_LABELS } from "../auth";
import Ads from "../components/Ads";
import CourseDetails from "../components/CourseDetails";
import { Page } from "../components/Layout";
import { Empty, Loading, Notice, PageHeader, Stars, useLoad } from "../components/ui";

const fetchCatalogue = () => api.get('/getCourses', { params: { filter: 'Title', k: '' } }).then((res) => res.data[0].Course);

// ---- guests: landing page ----
const Landing = () => {
    const navigate = useNavigate();
    const [q, setQ] = useState('');
    const { data: courses, loading, error } = useLoad(fetchCatalogue, []);
    const subjects = courses ? new Set(courses.map((c) => c.Major)).size : 0;
    // discounted courses first, then the best rated
    const featured = courses ? [...courses].sort((a, b) =>
        (Number(b.Discount) > 0) - (Number(a.Discount) > 0) || (b.Rating || 0) - (a.Rating || 0)).slice(0, 6) : [];

    return (
        <>
            <section className="hero">
                <div className="container">
                    <h1>Online courses for trainees, companies and instructors</h1>
                    <p>Browse the catalogue, watch a preview, enrol and follow each course with videos, exercises and notes.</p>
                    <form className="hero-search" role="search" onSubmit={(e) => { e.preventDefault(); navigate('/search?q=' + encodeURIComponent(q)); }}>
                        <input type="search" aria-label="Search courses" placeholder="Search by course title" value={q} onChange={(e) => setQ(e.target.value)} />
                        <button className="btn">Search courses</button>
                    </form>
                    {courses && courses.length > 0 && (
                        <div className="hero-facts">
                            <span><strong>{courses.length}</strong> courses</span>
                            <span><strong>{subjects}</strong> subjects</span>
                            <span>Prices in your local currency</span>
                        </div>
                    )}
                </div>
            </section>
            <Page>
                <div className="section-title">
                    <h2>Featured courses</h2>
                    <Link to="/search">See all courses</Link>
                </div>
                {loading && <Loading label="Loading courses…" />}
                <Notice type="error">{error}</Notice>
                {courses && courses.length === 0 && <Empty title="No courses yet">Courses appear here once an instructor publishes one.</Empty>}
                <div className="grid">
                    {featured.map((course) => <CourseDetails key={course._id} res={course} />)}
                </div>
                <div className="section">
                    <Ads />
                </div>
            </Page>
        </>
    );
};

const Action = ({ to, title, children }) => (
    <Link to={to} className="card action-card">
        <h3>{title}</h3>
        <p>{children}</p>
    </Link>
);
const Stat = ({ value, label }) => (
    <div className="card stat"><span className="stat-value">{value}</span><span className="stat-label">{label}</span></div>
);
const Welcome = ({ session, children }) => (
    <PageHeader title={'Welcome' + (session.name ? ', ' + session.name : '')} subtitle={ROLE_LABELS[session.role] + ' account'}>
        {children}
    </PageHeader>
);

// ---- trainees ----
const TraineeHome = ({ session }) => {
    const corporate = session.role === 'corporate';
    const path = corporate ? '/getcorporateTraineeCourses/' : '/getindividualTraineeCourses/';
    const { data: courses, loading, error } = useLoad(
        () => api.get(path + session.id).then((res) => (res.data[0] && res.data[0].Course) || []), [session.id]);
    return (
        <Page>
            <Welcome session={session}><Link to="/search" className="btn">Browse courses</Link></Welcome>
            <div className="section-title"><h2>Continue learning</h2>{courses && courses.length > 0 && <Link to="/mycourses">All my courses</Link>}</div>
            {loading && <Loading />}
            <Notice type="error">{error}</Notice>
            {courses && courses.length === 0 && (
                <Empty title="You have no courses yet">
                    {corporate ? 'Open a course in the catalogue and request access to it.' : 'Open a course in the catalogue to enrol.'}
                    <div><Link to="/search" className="btn">Browse courses</Link></div>
                </Empty>
            )}
            <div className="grid">
                {courses && courses.slice(0, 3).map((course) => (
                    <CourseDetails key={course._id} res={course} hidePrice to={'/mycourse/' + course._id}>
                        <Link to={'/mycourse/' + course._id} className="btn btn-sm">Open course</Link>
                    </CourseDetails>
                ))}
            </div>
            <div className="section grid-3">
                {!corporate && <Action to="/wallet" title="Wallet">See the balance from refunded courses.</Action>}
                <Action to={corporate ? '/corporateTraineeRP' : '/individualTraineeRP'} title="Report a problem">Report a problem and follow its status.</Action>
                <Action to="/P" title="Change password">Set a new password for your account.</Action>
            </div>
        </Page>
    );
};

// ---- instructors ----
const InstructorHome = ({ session }) => {
    const { data, loading, error } = useLoad(async () => {
        const [courses, ratings] = await Promise.all([
            api.get('/viewcourses/' + session.id), api.get('/viewMyRatings/' + session.id)]);
        return { courses: courses.data.CourseList || [], ratings: ratings.data.Rating || [] };
    }, [session.id]);
    const average = data && data.ratings.length ? data.ratings.reduce((a, b) => a + b, 0) / data.ratings.length : 0;
    return (
        <Page>
            <Welcome session={session}><Link to="/InstructorCourse" className="btn">Create a course</Link></Welcome>
            {loading && <Loading />}
            <Notice type="error">{error}</Notice>
            {data && (
                <div className="grid-3">
                    <Stat value={data.courses.length} label="Courses you teach" />
                    <div className="card stat"><span className="stat-value">{average ? average.toFixed(1) : '–'}</span><span className="stat-label">Your rating <Stars value={average} count={data.ratings.length} /></span></div>
                    <Stat value={data.courses.filter((c) => Number(c.Discount) > 0).length} label="Courses with a discount" />
                </div>
            )}
            <div className="section grid-3">
                <Action to="/mycourses" title="My courses">Filter your courses, set discounts and add preview videos.</Action>
                <Action to="/Instructor" title="Profile">Edit your email and biography, read ratings and reviews.</Action>
                <Action to="/salary" title="Salary">See what you earned per month.</Action>
                <Action to="/instructorRP" title="Report a problem">Report a problem and follow its status.</Action>
                <Action to="/contract" title="Contract">Read the instructor contract.</Action>
                <Action to="/P" title="Change password">Set a new password for your account.</Action>
            </div>
        </Page>
    );
};

// ---- admins ----
const AdminHome = ({ session }) => {
    const { data, loading, error } = useLoad(async () => {
        const [problems, requests, refunds, courses] = await Promise.all([
            api.get('/viewAllReportedProblems'), api.get('/viewRequestedCourses/' + session.id),
            api.get('/viewRefundRequests'), api.get('/viewAllCourses')]);
        return {
            problems: problems.data.filter((p) => p.Status !== 'Resolved').length,
            requests: requests.data.length, refunds: refunds.data.length, courses: courses.data.length,
        };
    }, [session.id]);
    return (
        <Page>
            <Welcome session={session} />
            {loading && <Loading />}
            <Notice type="error">{error}</Notice>
            {data && (
                <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
                    <Stat value={data.problems} label="Open reported problems" />
                    <Stat value={data.requests} label="Course access requests" />
                    <Stat value={data.refunds} label="Refund requests" />
                    <Stat value={data.courses} label="Courses" />
                </div>
            )}
            <div className="section grid-3">
                <Action to="/Admin/problems" title="Reported problems">Mark problems as pending or resolved.</Action>
                <Action to="/Admin/requests" title="Access requests">Give corporate trainees access to courses.</Action>
                <Action to="/Admin/refunds" title="Refunds">Refund a course to a trainee's wallet.</Action>
                <Action to="/Admin/accounts" title="Accounts">Add admins, instructors and corporate trainees.</Action>
                <Action to="/SetPromotion" title="Promotions">Set a discount on one or several courses.</Action>
                <Action to="/P" title="Change password">Set a new password for your account.</Action>
            </div>
        </Page>
    );
};

const Home = ({ session }) => {
    if (!session) return <Landing />;
    if (session.role === 'admin') return <AdminHome session={session} />;
    if (session.role === 'instructor') return <InstructorHome session={session} />;
    return <TraineeHome session={session} />;
}
export default Home
