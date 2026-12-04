import { Route } from "react-router-dom";
import Home from "../pages/Home";
import About from "../pages/About";
import Search from "../pages/Search";
import Course from "../pages/Course";
import Policiy from "../pages/Policiy";
import NotFound from "../pages/NotFound";
import PasswordReset from "./emailPage";
import PasswordForget from "./forgetPs";

// Routes every role has: home, catalogue, course page, about, policy, password pages.
// /P and /F are the short paths the password-reset mail links to.
const commonRoutes = (session) => (
    <>
        <Route path="/" element={<Home session={session} />} />
        <Route path="/search" element={<Search />} />
        <Route path="/course/:id" element={<Course />} />
        <Route path="/about" element={<About />} />
        <Route path="/policy" element={<Policiy />} />
        <Route path="/Policiy" element={<Policiy />} />
        <Route path="/P" element={<PasswordReset />} />
        <Route path="/F" element={<PasswordForget />} />
        <Route path="*" element={<NotFound session={session} />} />
    </>
);

export default commonRoutes;
