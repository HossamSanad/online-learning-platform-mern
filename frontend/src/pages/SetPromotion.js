import React, { useState } from 'react';
import api, { errorText } from '../api';
import { Price } from '../components/CourseDetails';
import { discountOf } from '../currency';
import { Page } from '../components/Layout';
import { Empty, Field, Loading, Notice, PageHeader, useLoad } from '../components/ui';

const validDiscount = (value) => value !== '' && Number(value) >= 0 && Number(value) <= 100;

// Admin promotions. A promotion is a discount in percent stored on the course; the list
// price is not changed, so a discount of 0 ends the promotion.
const SetPromotion = () => {
    const { data: courses, loading, error, reload } = useLoad(() => api.get('/viewAllCourses').then((res) => res.data), []);
    const [Price1, setPrice] = useState('');
    const [Discount, setDiscount] = useState('');
    const [Title, setTitle] = useState('');
    const [Discount2, setDiscount2] = useState('');
    const [byPrice, setByPrice] = useState(null);
    const [byTitle, setByTitle] = useState(null);

    const done = (count, discount) => ({
        type: count > 0 ? 'success' : 'warn',
        text: count > 0 ? 'Discount of ' + discount + '% set on ' + count + (count === 1 ? ' course.' : ' courses.') : 'No course was changed. Either nothing matched or the discount was already set.',
    });

    const setPromotion = async (e) => {
        e.preventDefault();
        if (Price1 === '' || !(Number(Price1) >= 0)) return setByPrice({ type: 'error', text: 'Enter the list price of the courses in USD.' });
        if (!validDiscount(Discount)) return setByPrice({ type: 'error', text: 'Enter a discount from 0 to 100.' });
        try {
            const res = await api.post('/setPromotion', null, { params: { Price: Price1, Discount } });
            setByPrice(done(res.data.modifiedCount, Discount));
            setPrice('');
            setDiscount('');
            reload();
        } catch (err) {
            setByPrice({ type: 'error', text: errorText(err, 'The promotion could not be set.') });
        }
    }

    const setSpecificPromotion = async (e) => {
        e.preventDefault();
        if (!Title) return setByTitle({ type: 'error', text: 'Choose a course.' });
        if (!validDiscount(Discount2)) return setByTitle({ type: 'error', text: 'Enter a discount from 0 to 100.' });
        try {
            const res = await api.post('/setSpecificPromotion', null, { params: { Title, Discount: Discount2 } });
            setByTitle(done(res.data.modifiedCount, Discount2));
            setTitle('');
            setDiscount2('');
            reload();
        } catch (err) {
            setByTitle({ type: 'error', text: errorText(err, 'The promotion could not be set.') });
        }
    }

    const titles = courses ? [...new Set(courses.map((c) => c.Title))].sort() : [];
    return (
        <Page>
            <PageHeader title="Promotions" subtitle="Set a discount on one course or on all courses with the same price. A discount of 0 ends a promotion." />
            <div className="grid-2">
                <form className="card form" onSubmit={setSpecificPromotion} noValidate>
                    <h2>One course</h2>
                    <Field label="Course" id="promo-title">
                        <select id="promo-title" value={Title} onChange={(e) => setTitle(e.target.value)}>
                            <option value="">Choose a course</option>
                            {titles.map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                    </Field>
                    <Field label="Discount (%)" id="promo-discount2">
                        <input id="promo-discount2" type="number" min="0" max="100" value={Discount2} onChange={(e) => setDiscount2(e.target.value)} />
                    </Field>
                    {byTitle && <Notice type={byTitle.type}>{byTitle.text}</Notice>}
                    <div><button className="btn">Set discount</button></div>
                </form>
                <form className="card form" onSubmit={setPromotion} noValidate>
                    <h2>All courses with one price</h2>
                    <Field label="List price (USD)" id="promo-price" hint="Every course with exactly this price gets the discount.">
                        <input id="promo-price" type="number" min="0" step="any" value={Price1} onChange={(e) => setPrice(e.target.value)} />
                    </Field>
                    <Field label="Discount (%)" id="promo-discount">
                        <input id="promo-discount" type="number" min="0" max="100" value={Discount} onChange={(e) => setDiscount(e.target.value)} />
                    </Field>
                    {byPrice && <Notice type={byPrice.type}>{byPrice.text}</Notice>}
                    <div><button className="btn">Set discount</button></div>
                </form>
            </div>
            <div className="section">
                <h2>Courses</h2>
                {loading && !courses && <Loading />}
                <Notice type="error">{error}</Notice>
                {courses && courses.length === 0 && <Empty title="No courses yet">Promotions can be set once instructors create courses.</Empty>}
                {courses && courses.length > 0 && (
                    <div className="table-wrap">
                        <table className="table">
                            <thead><tr><th>Course</th><th>Subject</th><th className="num">List price (USD)</th><th>Discount</th><th className="num">Price now</th></tr></thead>
                            <tbody>
                                {courses.map((course) => (
                                    <tr key={course._id}>
                                        <td><strong>{course.Title}</strong></td>
                                        <td>{course.Major}</td>
                                        <td className="num">{Number(course.Price).toFixed(2)}</td>
                                        <td>{discountOf(course) > 0 ? <span className="badge badge-sale">{discountOf(course)}% off</span> : <span className="muted">None</span>}</td>
                                        <td className="num"><Price course={course} /></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </Page>
    )
}

export default SetPromotion
