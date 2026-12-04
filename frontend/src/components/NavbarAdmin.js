import { Navigate, Route, Routes } from "react-router-dom"
import Layout from "./Layout"
import commonRoutes from "./commonRoutes"
import Admin from "../pages/Admin";
import SetPromotion from "../pages/SetPromotion";

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/search', label: 'Courses' },
  { to: '/Admin/accounts', label: 'Accounts' },
  { to: '/Admin/problems', label: 'Problems' },
  { to: '/Admin/requests', label: 'Requests' },
  { to: '/Admin/refunds', label: 'Refunds' },
  { to: '/SetPromotion', label: 'Promotions' },
];

// Navigation and routes for admins.
const NavbarAdmin = ({ session, onLogout }) => (
  <Layout links={LINKS} session={session} onLogout={onLogout}>
    <Routes>
      <Route path="/Admin" element={<Admin />} />
      <Route path="/Admin/:tab" element={<Admin />} />
      <Route path="/SetPromotion" element={<SetPromotion />} />
      <Route path="/login" element={<Navigate to="/" replace />} />
      {commonRoutes(session)}
    </Routes>
  </Layout>
)
export default NavbarAdmin
