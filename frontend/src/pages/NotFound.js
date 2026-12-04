import { Link } from "react-router-dom";
import { Page } from "../components/Layout";
import { Empty } from "../components/ui";

// Shown for unknown addresses. Guests who open a page that needs an account are told to log in.
const NotFound = ({ session }) => (
    <Page narrow>
        {session ? (
            <Empty title="Page not found">This page does not exist or is not part of your account type.<div><Link to="/" className="btn">Go to home</Link></div></Empty>
        ) : (
            <Empty title="Log in to see this page">This page does not exist or needs an account.<div className="row" style={{ justifyContent: 'center' }}><Link to="/login" className="btn">Log in</Link><Link to="/" className="btn btn-secondary">Go to home</Link></div></Empty>
        )}
    </Page>
);
export default NotFound
