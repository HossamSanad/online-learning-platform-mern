import { Navigate, Route, Routes } from "react-router-dom"
import Layout from "./Layout"
import commonRoutes from "./commonRoutes"
import MyCourses from "../pages/MyCourses"
import Contract from "../pages/Contract"
import Instructor from '../pages/Instructor';
import Salary from '../pages/Salary';
import InstructorCourse from '../pages/InstructorCourse';
import PreviewCourse from '../pages/PreviewCourse';
import InstructorReportedProblem from '../pages/InstructorReportedProblem';

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/search', label: 'Courses' },
  { to: '/mycourses', label: 'My courses' },
  { to: '/Instructor', label: 'Profile' },
  { to: '/salary', label: 'Salary' },
  { to: '/instructorRP', label: 'Report a problem' },
];

// Navigation and routes for instructors.
const NavbarInstructor = ({ session, onLogout }) => (
  <Layout links={LINKS} session={session} onLogout={onLogout}>
    <Routes>
      <Route path="/mycourses" element={<MyCourses session={session} />} />
      <Route path="/InstructorCourse" element={<InstructorCourse />} />
      <Route path="/PreviewCourse" element={<PreviewCourse />} />
      <Route path="/Instructor" element={<Instructor />} />
      <Route path="/salary" element={<Salary />} />
      <Route path="/contract" element={<Contract />} />
      <Route path="/instructorRP" element={<InstructorReportedProblem />} />
      <Route path="/login" element={<Navigate to="/" replace />} />
      {commonRoutes(session)}
    </Routes>
  </Layout>
)
export default NavbarInstructor
