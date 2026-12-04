import { Page } from "../components/Layout";
import { PageHeader } from "../components/ui";

const Policiy = () => (
    <Page narrow>
        <PageHeader title="Terms and refund policy" />
        <div className="stack">
            <div className="card">
                <h2>Terms and conditions</h2>
                <p>These terms describe the rules for using Anonymous Learning. By using the website you accept them. Do not continue to use the website if you do not agree with them.</p>
                <p style={{ margin: 0 }}>Course materials belong to their instructors and may not be shared outside the platform.</p>
            </div>
            <div className="card">
                <h2>Refund policy</h2>
                <p>You can ask for a refund of a course as long as you have completed less than 50% of it.</p>
                <p style={{ margin: 0 }}>An admin reviews the request. A granted refund is paid into your wallet on the platform, not back to your card.</p>
            </div>
            <p className="muted small">Sample text written for the university project. It is not a legal document.</p>
        </div>
    </Page>
);
export default Policiy;
