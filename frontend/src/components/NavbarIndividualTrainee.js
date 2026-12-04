import { Navigate, Route, Routes } from "react-router-dom"
import Layout from "./Layout"
import commonRoutes from "./commonRoutes"
import Quiz from "./Quiz"
import MyCourses from "../pages/MyCourses"
import MyCourse from "../pages/MyCourse"
import Sheet from "../pages/Sheet"
import RateCourse from "./RateCourse"
import Wallet from "./Wallet"
import IndividualTraineeReportedProblem from "../pages/IndividualTraineeReportedProblem"

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/search', label: 'Courses' },
  { to: '/mycourses', label: 'My courses' },
  { to: '/wallet', label: 'Wallet' },
  { to: '/individualTraineeRP', label: 'Report a problem' },
];

// Navigation and routes for individual trainees: they pay for courses and have a wallet.
const NavbarIndividualTrainee = ({ session, onLogout }) => (
  <Layout links={LINKS} session={session} onLogout={onLogout}>
    <Routes>
      <Route path="/mycourses" element={<MyCourses session={session} />} />
      <Route path="/mycourse/:id" element={<MyCourse />} />
      <Route path="/ratecourse/:id" element={<RateCourse />} />
      <Route path="/quiz" element={<Quiz />} />
      <Route path="/sheet" element={<Sheet />} />
      <Route path="/wallet" element={<Wallet />} />
      <Route path="/individualTraineeRP" element={<IndividualTraineeReportedProblem />} />
      <Route path="/login" element={<Navigate to="/" replace />} />
      {commonRoutes(session)}
    </Routes>
  </Layout>
)
export default NavbarIndividualTrainee
