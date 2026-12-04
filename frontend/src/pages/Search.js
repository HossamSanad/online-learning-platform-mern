import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api";
import { currentSession } from "../auth";
import CourseDetails from "../components/CourseDetails";
import { useCurrency } from "../currency";
import { Page } from "../components/Layout";
import { Empty, Loading, Notice, PageHeader, useLoad } from "../components/ui";

// value = the filter name the API understands (GET /getCourses?filter=..&k=..)
const FILTERS = [
    { value: 'Title', label: 'Title', placeholder: 'Part of the course title', type: 'search' },
    { value: 'Major', label: 'Subject', placeholder: 'For example Mathematics', type: 'search' },
    { value: 'Instructor', label: 'Instructor', placeholder: 'Name of the instructor', type: 'search' },
    { value: 'Price', label: 'Maximum price', placeholder: 'For example 50', type: 'number' },
    { value: 'Rating', label: 'Minimum rating', placeholder: '1 to 5', type: 'number' },
];

// Course catalogue with search and filters. Open to guests.
const Search = () => {
    const [params, setParams] = useSearchParams();
    const session = currentSession();
    const { wanted, code } = useCurrency();
    const filter = FILTERS.find((f) => f.value === params.get('filter')) || FILTERS[0];
    const q = params.get('q') || '';
    const [text, setText] = useState(q);

    // keep the box in step with the address bar (back button, links from the landing page)
    useEffect(() => { setText(q); }, [q]);
    // wait until typing pauses before searching
    useEffect(() => {
        if (text === q) return;
        const timer = setTimeout(() => setParams({ filter: filter.value, q: text }, { replace: true }), 300);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [text]);

    const { data: courses, loading, error } = useLoad(
        () => api.get('/getCourses', { params: { filter: filter.value, k: q, c: wanted } }).then((res) => res.data[0].Course),
        [filter.value, q, wanted]);

    const hidePrice = session && session.role === 'corporate';
    const filters = hidePrice ? FILTERS.filter((f) => f.value !== 'Price') : FILTERS;

    return (
        <Page>
            <PageHeader title="Courses" subtitle="Search the catalogue by title, subject, instructor, price or rating." />
            <form className="card card-flat inline-form" role="search" onSubmit={(e) => { e.preventDefault(); setParams({ filter: filter.value, q: text }); }}>
                <select aria-label="Search by" style={{ flex: 'none' }} value={filter.value}
                    onChange={(e) => { setText(''); setParams({ filter: e.target.value, q: '' }); }}>
                    {filters.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>
                <input type={filter.type} min={filter.type === 'number' ? 0 : undefined} step="any" aria-label={filter.label}
                    placeholder={filter.placeholder} value={text} onChange={(e) => setText(e.target.value)} />
                {filter.value === 'Price' && <span className="muted small">in {code}</span>}
                {text && <button type="button" className="btn btn-secondary" onClick={() => setText('')}>Clear</button>}
            </form>
            <p className="muted small" style={{ margin: '16px 0' }} aria-live="polite">
                {courses && !loading && (courses.length + (courses.length === 1 ? ' course' : ' courses') + (q ? ' for "' + q + '"' : ''))}&nbsp;
            </p>
            {loading && !courses && <Loading label="Loading courses…" />}
            <Notice type="error">{error}</Notice>
            {courses && courses.length === 0 && (
                <Empty title="No courses found">{q ? 'Try another search term or another filter.' : 'There are no courses in the catalogue yet.'}</Empty>
            )}
            <div className="grid">
                {courses && courses.map((course) => <CourseDetails key={course._id} res={course} hidePrice={hidePrice} />)}
            </div>
        </Page>
    );
}
export default Search
