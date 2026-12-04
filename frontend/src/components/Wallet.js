import { Link } from "react-router-dom";
import api from "../api";
import { currentUserId } from "../auth";
import { formatMoney, useCurrency } from "../currency";
import { Page } from "./Layout";
import { Loading, Notice, PageHeader, useLoad } from "./ui";

// Wallet of an individual trainee. Money arrives here when an admin grants a refund.
const Wallet = () => {
    const myid = currentUserId();
    const money = useCurrency();
    const { data, loading, error } = useLoad(() => api.get('/money/' + myid).then((res) => res.data), [myid]);
    const balance = Number(data) || 0;

    return (
        <Page narrow>
            <PageHeader title="Wallet" subtitle="Refunds are paid into your wallet." />
            {loading && <Loading label="Loading your balance…" />}
            <Notice type="error">{error}</Notice>
            {!loading && !error && (
                <div className="stack">
                    <div className="card">
                        <div className="stat-label">Balance</div>
                        <div className="wallet-balance">{balance === 0 ? '0.00 ' + money.code : formatMoney(balance, money)}</div>
                        {money.code !== 'USD' && <p className="muted small">{balance.toFixed(2)} USD</p>}
                    </div>
                    <div className="card card-flat">
                        <h3>How the wallet works</h3>
                        <ul className="muted">
                            <li>Open one of <Link to="/mycourses">your courses</Link> and choose "Request a refund".</li>
                            <li>An admin reviews the request.</li>
                            <li>When it is granted, the course is removed and its price is added here.</li>
                        </ul>
                        <p className="muted small" style={{ margin: '12px 0 0' }}>Paying for a course from the wallet and withdrawing money are not part of this project.</p>
                    </div>
                </div>
            )}
        </Page>
    );
}
export default Wallet
