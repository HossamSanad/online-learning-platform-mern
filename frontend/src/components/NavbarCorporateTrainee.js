import { Navigate, Route, Routes } from "react-router-dom"
import Layout from "./Layout"
import commonRoutes from "./commonRoutes"
import Quiz from "./Quiz"
import MyCourses from "../pages/MyCourses"
import MyCourse from "../pages/MyCourse"
import Sheet from "../pages/Sheet"
import RateCourse from "./RateCourse"
import CorporateTraineeReportedProblems from "../pages/CorporateTraineeReportedProblems"

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/search', label: 'Courses' },
  { to: '/mycourses', label: 'My courses' },
  { to: '/corporateTraineeRP', label: 'Report a problem' },
];

// Navigation and routes for corporate trainees: no prices and no wallet,
// they request access to courses instead of paying.
const NavbarCorporateTrainee = ({ session, onLogout }) => (
  <Layout links={LINKS} session={session} onLogout={onLogout} showCurrency={false}>
    <Routes>
      <Route path="/mycourses" element={<MyCourses session={session} />} />
      <Route path="/mycourse/:id" element={<MyCourse />} />
      <Route path="/ratecourse/:id" element={<RateCourse />} />
      <Route path="/quiz" element={<Quiz />} />
      <Route path="/sheet" element={<Sheet />} />
      <Route path="/corporateTraineeRP" element={<CorporateTraineeReportedProblems />} />
      <Route path="/login" element={<Navigate to="/" replace />} />
      {commonRoutes(session)}
    </Routes>
  </Layout>
)
export default NavbarCorporateTrainee
