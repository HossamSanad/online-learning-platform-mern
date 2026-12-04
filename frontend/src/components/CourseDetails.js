import { Link } from "react-router-dom";
import { Stars } from "./ui";
import { discountOf, formatMoney, priceAfterDiscount, useCurrency } from "../currency";

// Price with the promotion applied; the list price is struck through when there is a discount.
export const Price = ({ course, big }) => {
    const money = useCurrency();
    const discount = discountOf(course);
    return (
        <span className={'price' + (big ? ' price-big' : '')}>
            {formatMoney(priceAfterDiscount(course), money)}
            {discount > 0 && <span className="price-old">{formatMoney(course.Price, money)}</span>}
        </span>
    );
};

// A fixed colour per subject, so cards of the same subject look related.
const THUMB_COLOURS = ['#2747d4', '#0f766e', '#7c3aed', '#b45309', '#be185d', '#0369a1', '#4d7c0f'];
const thumbColour = (text) => {
    let sum = 0;
    for (const ch of String(text || '')) sum += ch.charCodeAt(0);
    return THUMB_COLOURS[sum % THUMB_COLOURS.length];
};

// Course card used in the catalogue, on the landing page and in "My courses".
// hidePrice: corporate trainees do not see prices. to: where the title links.
// children: extra buttons in the card footer.
const CourseDetails = ({ res, hidePrice, to, children }) => {
    const discount = discountOf(res);
    const colour = thumbColour(res.Major);
    const link = to || '/course/' + res._id;
    return (
        <article className="card course-card">
            <div className="course-thumb" style={{ background: 'linear-gradient(135deg, ' + colour + ', ' + colour + 'cc)' }}>
                {res.Major}
                {!hidePrice && discount > 0 && <span className="sale-flag">{discount}% off</span>}
            </div>
            <div className="course-body">
                <Link to={link} className="course-title">{res.Title}</Link>
                {res.ShortSummary && <p className="course-summary">{res.ShortSummary}</p>}
                <div className="course-meta">
                    {res.username && res.username.length > 0 && <span>{res.username.join(', ')}</span>}
                    <span>{res.Hours} {Number(res.Hours) === 1 ? 'hour' : 'hours'}</span>
                </div>
                <Stars value={res.Rating} />
                <div className="course-foot">
                    {!hidePrice ? <Price course={res} /> : <span></span>}
                    <span className="row">
                        {children || <Link to={link} className="btn btn-secondary btn-sm">View course</Link>}
                    </span>
                </div>
            </div>
        </article>
    );
};
export default CourseDetails;
