import React, { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import api, { errorText } from "../api"
import { Page } from "./Layout"
import { Field, Notice, isEmail, MIN_PASSWORD_LENGTH } from "./ui"

const TYPES = [
    { value: 'individual', label: 'Individual trainee', hint: 'Buy courses with a card.' },
    { value: 'corporate', label: 'Corporate trainee', hint: 'Request access to courses through your company.' },
    { value: 'instructor', label: 'Instructor', hint: 'Create and publish courses.' },
]

export default function Signup() {
    const navigate = useNavigate();
    const [Email, setEmail] = useState('')
    const [Username, setUsername] = useState('')
    const [Password, setPassword] = useState('')
    const [confirm, setConfirm] = useState('')
    const [type, setType] = useState('individual')
    const [accepted, setAccepted] = useState(false)
    const [errors, setErrors] = useState({})
    const [failure, setFailure] = useState('')
    const [busy, setBusy] = useState(false)

    async function handleSubmit(event) {
        event.preventDefault();
        const found = {}
        if (!Username.trim()) found.Username = "Choose a username."
        if (!isEmail(Email)) found.Email = "Enter a valid email address."
        if (Password.length < MIN_PASSWORD_LENGTH) found.Password = "Use at least " + MIN_PASSWORD_LENGTH + " characters."
        if (confirm !== Password) found.confirm = "The two passwords are not the same."
        if (!accepted) found.accepted = "You need to accept the terms to sign up."
        setErrors(found)
        setFailure('')
        if (Object.keys(found).length) return

        setBusy(true)
        try {
            await api.post("/signup", { Email: Email.trim(), Password, type, Username: Username.trim() })
            navigate('/login?registered=1')
        } catch (err) {
            const message = errorText(err, "The account could not be created.")
            setFailure(message === "this email is already used" ? "There is already an account with this email." : message)
        } finally {
            setBusy(false)
        }
    }

    const selected = TYPES.find((t) => t.value === type)
    return (
        <Page>
            <div className="auth-wrap" style={{ maxWidth: 520 }}>
                <div className="card">
                    <h1>Create an account</h1>
                    <p className="muted">Admins are added by another admin and cannot sign up here.</p>
                    <form onSubmit={handleSubmit} className="form" noValidate>
                        <Notice type="error">{failure}</Notice>
                        <div className="field">
                            <span className="label" id="type-label">Account type</span>
                            <div className="choice-group" role="radiogroup" aria-labelledby="type-label">
                                {TYPES.map((t) => (
                                    <label key={t.value} className={'choice' + (type === t.value ? ' selected' : '')}>
                                        <input type="radio" name="type" value={t.value} checked={type === t.value}
                                            onChange={(e) => setType(e.target.value)} />
                                        {t.label}
                                    </label>
                                ))}
                            </div>
                            <span className="hint">{selected.hint}</span>
                        </div>
                        <Field label="Username" id="signup-username" error={errors.Username}>
                            <input id="signup-username" type="text" autoComplete="username" value={Username}
                                className={errors.Username ? 'invalid' : ''} onChange={(e) => setUsername(e.target.value)} />
                        </Field>
                        <Field label="Email" id="signup-email" error={errors.Email}>
                            <input id="signup-email" type="email" autoComplete="email" value={Email}
                                className={errors.Email ? 'invalid' : ''} onChange={(e) => setEmail(e.target.value)} />
                        </Field>
                        <div className="form-row">
                            <Field label="Password" id="signup-password" error={errors.Password} hint={"At least " + MIN_PASSWORD_LENGTH + " characters"}>
                                <input id="signup-password" type="password" autoComplete="new-password" value={Password}
                                    className={errors.Password ? 'invalid' : ''} onChange={(e) => setPassword(e.target.value)} />
                            </Field>
                            <Field label="Repeat password" id="signup-confirm" error={errors.confirm}>
                                <input id="signup-confirm" type="password" autoComplete="new-password" value={confirm}
                                    className={errors.confirm ? 'invalid' : ''} onChange={(e) => setConfirm(e.target.value)} />
                            </Field>
                        </div>
                        <div className="field">
                            <label className="check">
                                <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
                                <span>I accept the <Link to="/policy">terms and conditions and the refund policy</Link>.</span>
                            </label>
                            {errors.accepted && <span className="error" role="alert">{errors.accepted}</span>}
                        </div>
                        <button className="btn btn-block" disabled={busy}>{busy ? 'Creating account…' : 'Sign up'}</button>
                    </form>
                    <p className="small muted" style={{ margin: '16px 0 0' }}>Already have an account? <Link to="/login">Log in</Link></p>
                </div>
            </div>
        </Page>
    )
}
