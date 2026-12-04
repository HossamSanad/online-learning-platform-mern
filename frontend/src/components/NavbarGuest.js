import { Navigate, Route, Routes } from "react-router-dom"
import Layout from "./Layout"
import commonRoutes from "./commonRoutes"
import Login from "./Login"
import Signup from "./Signup"

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/search', label: 'Courses' },
  { to: '/about', label: 'About' },
];

// Navigation and routes for visitors who are not logged in.
const NavbarGuest = ({ onLogin }) => (
  <Layout links={LINKS} session={null}>
    <Routes>
      <Route path="/login" element={<Login onLogin={onLogin} />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/login/signup" element={<Navigate to="/signup" replace />} />
      {commonRoutes(null)}
    </Routes>
  </Layout>
)
export default NavbarGuest
