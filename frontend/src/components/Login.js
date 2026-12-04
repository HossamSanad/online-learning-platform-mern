import React, { useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import api, { errorText } from "../api"
import { saveSession } from "../auth"
import { Page } from "./Layout"
import { Field, Notice, isEmail } from "./ui"

// onLogin tells App.js that a session exists, so it switches to the navbar of that role.
export default function Login({ onLogin }) {
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [errors, setErrors] = useState({})
    const [failure, setFailure] = useState("")
    const [busy, setBusy] = useState(false)
    const navigate = useNavigate();
    const [params] = useSearchParams();

    async function handleLogin(e) {
        e.preventDefault();
        const found = {}
        if (!isEmail(email)) found.email = "Enter your email address."
        if (!password) found.password = "Enter your password."
        setErrors(found)
        setFailure("")
        if (Object.keys(found).length) return

        setBusy(true)
        try {
            const response = await api.post("/login", { email, password })
            const account = Object.values(response.data.send).find((v) => v && typeof v === 'object') || {}
            saveSession(response.data.send.token, account.Username)
            onLogin()
            navigate('/')
        } catch (err) {
            const message = errorText(err, "Login failed.")
            // the server gives one answer for an unknown email and a wrong password
            setFailure(message === "email or password is incorrect" ? "The email or the password is not correct." : message)
        } finally {
            setBusy(false)
        }
    }

    return (
        <Page>
            <div className="auth-wrap">
                <div className="card">
                    <h1>Log in</h1>
                    <p className="muted">Use the email and password of your account.</p>
                    <form className="form" onSubmit={handleLogin} noValidate>
                        {params.get('expired') && !failure && <Notice type="warn">Your session ended. Please log in again.</Notice>}
                        {params.get('registered') && !failure && <Notice type="success">Your account was created. You can log in now.</Notice>}
                        <Notice type="error">{failure}</Notice>
                        <Field label="Email" id="login-email" error={errors.email}>
                            <input id="login-email" type="email" autoComplete="email" value={email}
                                className={errors.email ? 'invalid' : ''} onChange={(e) => setEmail(e.target.value)} />
                        </Field>
                        <Field label="Password" id="login-password" error={errors.password}>
                            <input id="login-password" type="password" autoComplete="current-password" value={password}
                                className={errors.password ? 'invalid' : ''} onChange={(e) => setPassword(e.target.value)} />
                        </Field>
                        <button className="btn btn-block" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
                    </form>
                    <p className="small" style={{ marginTop: 16 }}><Link to="/F">Forgot your password?</Link></p>
                    <p className="small muted" style={{ marginBottom: 0 }}>No account yet? <Link to="/signup">Sign up</Link></p>
                </div>
            </div>
        </Page>
    )
}
