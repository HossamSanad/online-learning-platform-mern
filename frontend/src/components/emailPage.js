import { useState } from "react";
import { Link } from "react-router-dom";
import api, { errorText } from "../api";
import { Page } from "./Layout";
import { Field, Notice, isEmail, MIN_PASSWORD_LENGTH } from "./ui";

// Change password with the current (or temporary) password. Works with and without login.
function PasswordReset() {
    const [username, setusername] = useState('');
    const [oldPassword, setoldPassword] = useState('');
    const [newPassword, setnewPassword] = useState('');
    const [errors, setErrors] = useState({});
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(false);

    const confirmHandler = async (event) => {
        event.preventDefault();
        const found = {};
        if (!isEmail(username)) found.username = 'Enter the email address of your account.';
        if (!oldPassword) found.oldPassword = 'Enter your current or temporary password.';
        if (newPassword.length < MIN_PASSWORD_LENGTH) found.newPassword = 'Use at least ' + MIN_PASSWORD_LENGTH + ' characters.';
        setErrors(found);
        setResult(null);
        if (Object.keys(found).length) return;

        setBusy(true);
        try {
            const response = await api.post('/api/query', { username, oldPassword, newPassword });
            const message = response.data.message;
            if (message === 'it is changed correctly') {
                setResult({ type: 'success', text: 'Your password was changed.' });
                setoldPassword('');
                setnewPassword('');
            } else if (message === 'the email or the current password is incorrect') {
                setResult({ type: 'error', text: 'The email or the current password is not correct.' });
            } else {
                setResult({ type: 'error', text: message });
            }
        } catch (err) {
            setResult({ type: 'error', text: errorText(err) });
        } finally {
            setBusy(false);
        }
    }

    return (
        <Page>
            <div className="auth-wrap">
                <div className="card">
                    <h1>Change password</h1>
                    <p className="muted">After a password reset, enter the temporary password from the email as the current password.</p>
                    <form className="form" onSubmit={confirmHandler} noValidate>
                        {result && <Notice type={result.type}>{result.text}</Notice>}
                        <Field label="Email" id="change-email" error={errors.username}>
                            <input id="change-email" type="email" autoComplete="email" value={username}
                                className={errors.username ? 'invalid' : ''} onChange={(e) => setusername(e.target.value)} />
                        </Field>
                        <Field label="Current password" id="change-old" error={errors.oldPassword}>
                            <input id="change-old" type="password" autoComplete="current-password" value={oldPassword}
                                className={errors.oldPassword ? 'invalid' : ''} onChange={(e) => setoldPassword(e.target.value)} />
                        </Field>
                        <Field label="New password" id="change-new" error={errors.newPassword} hint={'At least ' + MIN_PASSWORD_LENGTH + ' characters'}>
                            <input id="change-new" type="password" autoComplete="new-password" value={newPassword}
                                className={errors.newPassword ? 'invalid' : ''} onChange={(e) => setnewPassword(e.target.value)} />
                        </Field>
                        <button type="submit" className="btn btn-block" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
                    </form>
                    <p className="small" style={{ margin: '16px 0 0' }}><Link to="/F">Forgot your password?</Link></p>
                </div>
            </div>
        </Page>
    )
}

export default PasswordReset
