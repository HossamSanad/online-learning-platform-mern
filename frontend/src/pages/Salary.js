import React from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { currentUserId } from '../auth';
import { Page } from '../components/Layout';
import { Empty, Loading, Notice, PageHeader, useLoad } from '../components/ui';

// Instructor salary: the NetProfit entries stored on the instructor account.
// Each entry is a line of text (for example "January: 420.00 USD"); the 2022 project
// never filled them automatically from payments.
const Salary = () => {
    const id = currentUserId();
    const { data: salary, loading, error } = useLoad(() => api.get(`/viewMySalary/${id}`).then((res) => res.data.NetProfit || []), [id]);
    return (
        <Page narrow>
            <PageHeader title="Salary" subtitle="Your share of the profit from your courses, per month." />
            {loading && <Loading />}
            <Notice type="error">{error}</Notice>
            {salary && salary.length === 0 && (
                <Empty title="No salary entries yet">Entries appear here once the platform records a payout for you.<div><Link to="/contract" className="btn btn-secondary">Read the contract</Link></div></Empty>
            )}
            {salary && salary.length > 0 && (
                <div className="table-wrap">
                    <table className="table">
                        <thead><tr><th>#</th><th>Entry</th></tr></thead>
                        <tbody>
                            {salary.map((item, index) => {
                                // "Month: amount" entries are split into two parts for readability
                                const parts = String(item).split(':');
                                return (
                                    <tr key={index}>
                                        <td>{index + 1}</td>
                                        <td>{parts.length === 2 ? <><strong>{parts[0]}</strong><span className="muted"> · </span>{parts[1].trim()}</> : item}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
            <p className="muted small" style={{ marginTop: 16 }}>Instructors receive 50% of the profit of their courses, see the <Link to="/contract">contract</Link>.</p>
        </Page>
    );
};

export default Salary;
