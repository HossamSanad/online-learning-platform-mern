import React, { useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { clearSession, currentSession } from './auth';
import { CurrencyProvider } from './currency';
import NavbarGuest from './components/NavbarGuest';
import NavbarInstructor from './components/NavbarInstructor';
import NavbarCorporateTrainee from './components/NavbarCorporateTrainee';
import NavbarIndividualTrainee from './components/NavbarIndividualTrainee';
import NavbarAdmin from './components/NavbarAdmin';

// Each role has its own navbar file with its links and routes.
const NAVBARS = {
  instructor: NavbarInstructor,
  corporate: NavbarCorporateTrainee,
  individual: NavbarIndividualTrainee,
  admin: NavbarAdmin,
};

function App() {
  // The session is read from the stored login token, so a page reload keeps the user logged in.
  const [session, setSession] = useState(currentSession());
  const onLogin = () => setSession(currentSession());
  const onLogout = () => {
    clearSession();
    setSession(null);
  };
  const Navbar = (session && NAVBARS[session.role]) || NavbarGuest;

  return (
    <BrowserRouter>
      <CurrencyProvider>
        <Navbar session={session} onLogin={onLogin} onLogout={onLogout} />
      </CurrencyProvider>
    </BrowserRouter>
  );
}

export default App;
