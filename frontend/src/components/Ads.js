import { Link } from "react-router-dom";

// Two information blocks on the guest landing page: one for companies, one for instructors.
const Ads = () => (
    <div className="promo">
        <div className="card">
            <h3>For companies</h3>
            <p className="muted">Corporate trainees learn without paying per course.</p>
            <ul>
                <li>An admin creates the accounts of your employees</li>
                <li>Employees request access to the courses they need</li>
                <li>An admin grants the request and the course opens</li>
            </ul>
            <Link to="/signup" className="btn btn-secondary btn-sm">Create a corporate account</Link>
        </div>
        <div className="card">
            <h3>Teach on the platform</h3>
            <p className="muted">Instructors publish courses and follow how they are rated.</p>
            <ul>
                <li>Create a course with subtitles, a summary and a preview video</li>
                <li>Set a discount for a promotion</li>
                <li>See ratings, reviews and your monthly earnings</li>
            </ul>
            <Link to="/signup" className="btn btn-secondary btn-sm">Become an instructor</Link>
        </div>
    </div>
);
export default Ads;
