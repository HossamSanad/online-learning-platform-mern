import { useState } from "react";
import { Link } from "react-router-dom";
import api, { errorText } from "../api";
import { Page } from "./Layout";
import { Field, Notice, isEmail } from "./ui";

// Forgot password: the server mails a temporary password (needs the mail settings in backend/.env).
function PasswordForget() {
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(false);

    const submitHandler = async (event) => {
        event.preventDefault();
        setResult(null);
        if (!isEmail(email)) {
            return setError('Enter the email address of your account.');
        }
        setError('');
        setBusy(true);
        try {
            // The server answers the same for every email, so this page cannot be used to
            // find out which emails have an account.
            await api.post('/api/email', { email });
            setResult({ type: 'success', text: 'If ' + email + ' has an account, a temporary password was sent to it. Use it on the change password page.' });
        } catch (err) {
            const text = errorText(err);
            setResult({ type: 'error', text: text === 'the email could not be sent'
                ? 'The email could not be sent. The mail service of this server is not set up.' : text });
        } finally {
            setBusy(false);
        }
    }

    return (
        <Page>
            <div className="auth-wrap">
                <div className="card">
                    <h1>Forgot password</h1>
                    <p className="muted">We send a temporary password to your email address.</p>
                    <form className="form" onSubmit={submitHandler} noValidate>
                        {result && <Notice type={result.type}>{result.text}</Notice>}
                        <Field label="Email" id="forgot-email" error={error}>
                            <input id="forgot-email" type="email" autoComplete="email" value={email}
                                className={error ? 'invalid' : ''} onChange={(e) => setEmail(e.target.value)} />
                        </Field>
                        <button type="submit" className="btn btn-block" disabled={busy}>{busy ? 'Sending…' : 'Send temporary password'}</button>
                    </form>
                    <p className="small" style={{ margin: '16px 0 0' }}><Link to="/P">Change password</Link></p>
                </div>
            </div>
        </Page>
    )
}

export default PasswordForget
