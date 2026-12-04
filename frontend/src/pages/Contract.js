import { Link } from "react-router-dom";
import { Page } from "../components/Layout";
import { PageHeader } from "../components/ui";

// Text of the instructor contract. Accepting it is not stored anywhere in this project.
const Contract = () => (
    <Page narrow>
        <PageHeader title="Instructor contract" subtitle="The terms for publishing courses on the platform." />
        <div className="card stack">
            <p>By publishing a course you give the platform the right to show the materials and videos you upload on this website.</p>
            <p>In return you receive 50% of the profit made from your courses. The amounts appear on your salary page.</p>
            <p>You agree not to take legal action against the platform for using these materials as described above.</p>
            <p className="muted small">Sample text written for the university project. It is not a legal document.</p>
            <div className="row">
                <Link to="/salary" className="btn btn-secondary">Go to salary</Link>
                <Link to="/" className="btn btn-ghost">Back to home</Link>
            </div>
        </div>
    </Page>
);
export default Contract
