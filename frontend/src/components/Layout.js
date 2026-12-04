// Page frame shared by all roles: top navigation, content area and footer.
// Each role's navbar file (NavbarGuest, NavbarInstructor, ...) passes its own links.
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import DropDownCountry from "./DropDownCountry";
import { ROLE_LABELS } from "../auth";

const Layout = ({ links, session, onLogout, showCurrency = true, children }) => {
    const [open, setOpen] = useState(false);
    const location = useLocation();
    // close the mobile menu and go back to the top after navigation
    useEffect(() => {
        setOpen(false);
        window.scrollTo(0, 0);
    }, [location.pathname]);

    return (
        <div className="app">
            <header className={'nav' + (open ? ' open' : '')}>
                <div className="container nav-inner">
                    <Link to="/" className="brand"><span className="brand-mark">A</span>Anonymous Learning</Link>
                    <button className="nav-toggle" type="button" aria-expanded={open} aria-controls="main-menu"
                        onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
                    <nav className="nav-links" id="main-menu" aria-label="Main">
                        {links.map((link) => (
                            <NavLink key={link.to} to={link.to} end={link.to === '/'}
                                className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>{link.label}</NavLink>
                        ))}
                    </nav>
                    <div className="nav-side">
                        {showCurrency && <DropDownCountry />}
                        {session ? (
                            <>
                                <span className="nav-user">
                                    {session.name && <strong>{session.name}</strong>}
                                    <span className="role-chip">{ROLE_LABELS[session.role]}</span>
                                </span>
                                <button type="button" className="btn btn-secondary btn-sm" onClick={onLogout}>Log out</button>
                            </>
                        ) : (
                            <>
                                <Link to="/login" className="btn btn-secondary btn-sm">Log in</Link>
                                <Link to="/signup" className="btn btn-sm">Sign up</Link>
                            </>
                        )}
                    </div>
                </div>
            </header>
            <main className="page-main" style={{ flex: 1 }}>{children}</main>
            <footer className="footer">
                <div className="container row">
                    <span>Anonymous Learning. A university team project, Winter 2022.</span>
                    <span className="row">
                        <Link to="/about">About</Link>
                        <Link to="/policy">Terms and refund policy</Link>
                    </span>
                </div>
            </footer>
        </div>
    );
};

// Standard content wrapper for a page inside the layout.
export const Page = ({ narrow, children }) => (
    <div className={'container page' + (narrow ? ' page-narrow' : '')}>{children}</div>
);

export default Layout;
