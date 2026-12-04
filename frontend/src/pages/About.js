import { Page } from "../components/Layout";
import { PageHeader } from "../components/ui";

const About = () => (
    <Page narrow>
        <PageHeader title="About" />
        <div className="card stack">
            <p>Anonymous Learning is an online course platform. Instructors publish courses, individual trainees buy them, and companies give their employees access through corporate accounts.</p>
            <p>It was built in Winter 2022 as the team project of the Advanced Computer Lab course at the German University in Cairo by Omar, Hossam, Eslam and two teammates named Mazen. "Anonymous" was the team name.</p>
            <p style={{ margin: 0 }}>The site is a study project. The courses, prices and accounts in it are sample data.</p>
        </div>
    </Page>
);
export default About
