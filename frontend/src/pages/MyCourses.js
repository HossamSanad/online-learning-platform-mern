import { useState } from "react";
import { Link } from "react-router-dom";
import api, { errorText } from "../api";
import CourseDetails, { Price } from "../components/CourseDetails";
import { Page } from "../components/Layout";
import { Empty, Loading, Notice, PageHeader, Stars, useLoad } from "../components/ui";

// ---- trainees: the courses they have ----
const TraineeCourses = ({ session }) => {
    const corporate = session.role === 'corporate';
    const path = corporate ? '/getcorporateTraineeCourses/' : '/getindividualTraineeCourses/';
    const { data: courses, loading, error } = useLoad(
        () => api.get(path + session.id).then((res) => (res.data[0] && res.data[0].Course) || []), [session.id]);
    return (
        <Page>
            <PageHeader title="My courses" subtitle={corporate ? 'Courses your company opened for you.' : 'Courses you are enrolled in.'}>
                <Link to="/search" className="btn btn-secondary">Browse courses</Link>
            </PageHeader>
            {loading && <Loading label="Loading your courses…" />}
            <Notice type="error">{error}</Notice>
            {courses && courses.length === 0 && (
                <Empty title="You have no courses yet">
                    {corporate ? 'Open a course in the catalogue and request access to it.' : 'Open a course in the catalogue to enrol.'}
                    <div><Link to="/search" className="btn">Browse courses</Link></div>
                </Empty>
            )}
            <div className="grid">
                {courses && courses.map((course) => (
                    <CourseDetails key={course._id} res={course} hidePrice to={'/mycourse/' + course._id}>
                        <Link to={'/ratecourse/' + course._id} className="btn btn-secondary btn-sm">Rate</Link>
                        <Link to={'/mycourse/' + course._id} className="btn btn-sm">Open course</Link>
                    </CourseDetails>
                ))}
            </div>
        </Page>
    );
};

// ---- instructors: the courses they teach ----
const InstructorCourses = ({ session }) => {
    const id = session.id;
    // what the filter form holds, and what was applied last
    const [form, setForm] = useState({ Major: '', Price: '', Title: '' });
    const [applied, setApplied] = useState({ Major: '', Price: '', Title: '' });
    const [discounts, setDiscounts] = useState({});
    const [rowResult, setRowResult] = useState({});

    // One filter is sent to the server at a time, using the 2022 endpoints:
    // subject -> /filtercourse, price -> /filtercoursebyprice, title -> /searchcourseSubjectandTitle
    const { data: courses, loading, error, reload } = useLoad(async () => {
        if (applied.Major) return (await api.get(`/filtercourse/${id}`, { params: { Major: applied.Major } })).data;
        if (applied.Price) return (await api.get(`/filtercoursebyprice/${id}`, { params: { Price: applied.Price } })).data;
        if (applied.Title) return (await api.get(`/searchcourseSubjectandTitle/${id}`, { params: { Title: applied.Title } })).data;
        return (await api.get(`/viewcourses/${id}`)).data.CourseList || [];
    }, [id, applied]);
    const filtered = applied.Major || applied.Price || applied.Title;

    const saveDiscount = async (e, course) => {
        e.preventDefault();
        const value = discounts[course._id];
        if (value === undefined || value === '' || isNaN(Number(value)) || Number(value) < 0 || Number(value) > 100) {
            return setRowResult({ ...rowResult, [course._id]: { type: 'error', text: 'Enter a number from 0 to 100.' } });
        }
        try {
            await api.post(`/editDiscount/${id}`, null, { params: { Discount: value, courseId: course._id } });
            setRowResult({ ...rowResult, [course._id]: { type: 'success', text: 'Discount saved.' } });
            setDiscounts({ ...discounts, [course._id]: undefined });
            reload();
        } catch (err) {
            setRowResult({ ...rowResult, [course._id]: { type: 'error', text: errorText(err, 'The discount could not be saved.') } });
        }
    };

    return (
        <Page>
            <PageHeader title="My courses" subtitle="Courses you teach. Set a discount or add a preview video.">
                <Link to="/InstructorCourse" className="btn">Create a course</Link>
            </PageHeader>
            <form className="card card-flat inline-form" onSubmit={(e) => { e.preventDefault(); setApplied(form); }}>
                <input type="text" aria-label="Filter by subject" placeholder="Subject (exact)" value={form.Major}
                    onChange={(e) => setForm({ Major: e.target.value, Price: '', Title: '' })} />
                <input type="number" min="0" step="any" aria-label="Filter by price" placeholder="Price in USD (exact)" value={form.Price}
                    onChange={(e) => setForm({ Major: '', Price: e.target.value, Title: '' })} />
                <input type="text" aria-label="Search by title" placeholder="Title (exact)" value={form.Title}
                    onChange={(e) => setForm({ Major: '', Price: '', Title: e.target.value })} />
                <button className="btn btn-secondary">Filter</button>
                {filtered && <button type="button" className="btn btn-ghost" onClick={() => { const none = { Major: '', Price: '', Title: '' }; setForm(none); setApplied(none); }}>Show all</button>}
            </form>
            <div style={{ height: 16 }}></div>
            {loading && !courses && <Loading label="Loading your courses…" />}
            <Notice type="error">{error}</Notice>
            {courses && courses.length === 0 && (filtered ? (
                <Empty title="No course matches this filter">Subject, price and title have to match exactly.</Empty>
            ) : (
                <Empty title="You have no courses yet">Create your first course to see it here.<div><Link to="/InstructorCourse" className="btn">Create a course</Link></div></Empty>
            ))}
            {courses && courses.length > 0 && (
                <div className="table-wrap">
                    <table className="table">
                        <thead>
                            <tr><th>Course</th><th>Subject</th><th className="num">Hours</th><th>Rating</th><th className="num">Price</th><th>Discount (%)</th><th></th></tr>
                        </thead>
                        <tbody>
                            {courses.map((course) => (
                                <tr key={course._id}>
                                    <td><Link to={'/course/' + course._id}><strong>{course.Title}</strong></Link><div className="muted small">{course.ShortSummary}</div></td>
                                    <td>{course.Major}</td>
                                    <td className="num">{course.Hours}</td>
                                    <td><Stars value={course.Rating} /></td>
                                    <td className="num"><Price course={course} /></td>
                                    <td>
                                        <form className="inline-form" onSubmit={(e) => saveDiscount(e, course)}>
                                            <input className="input-xs" type="number" min="0" max="100" aria-label={'Discount for ' + course.Title}
                                                value={discounts[course._id] !== undefined ? discounts[course._id] : (Number(course.Discount) || 0)}
                                                onChange={(e) => setDiscounts({ ...discounts, [course._id]: e.target.value })} />
                                            <button className="btn btn-secondary btn-sm" disabled={discounts[course._id] === undefined}>Save</button>
                                        </form>
                                        {rowResult[course._id] && <div className="small" style={{ marginTop: 4, color: rowResult[course._id].type === 'error' ? 'var(--danger)' : 'var(--ok)' }}>{rowResult[course._id].text}</div>}
                                    </td>
                                    <td className="actions"><Link to={'/PreviewCourse?course=' + course._id} className="btn btn-secondary btn-sm">{course.PreviewLink ? 'Edit video' : 'Add video'}</Link></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </Page>
    );
};

const MyCourses = ({ session }) => (
    session.role === 'instructor' ? <InstructorCourses session={session} /> : <TraineeCourses session={session} />
);
export default MyCourses
