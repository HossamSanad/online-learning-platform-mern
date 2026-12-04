import React from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api';
import RatingForm from './RateInstructor';
import { Page } from './Layout';
import { Loading, Notice, PageHeader, useLoad } from './ui';

// Page where a trainee rates a course they have and the instructor who teaches it.
const RateCourse = () => {
    const { id } = useParams();
    const { data: course, loading, error } = useLoad(() => api.get('/getCourse/' + id).then((res) => res.data), [id]);
    const instructors = course && course.Instructor_id ? course.Instructor_id.map((i) => i.Username).join(', ') : '';

    return (
        <Page narrow>
            {loading && <Loading />}
            <Notice type="error">{error}</Notice>
            {course && (
                <>
                    <PageHeader title="Rate this course" subtitle={course.Title}>
                        <Link to={'/mycourse/' + id} className="btn btn-secondary btn-sm">Back to the course</Link>
                    </PageHeader>
                    <div className="stack">
                        <RatingForm courseId={id} endpoint="/rateCourse" title="The course" hint="How useful was the content?" />
                        <RatingForm courseId={id} endpoint="/rateInstructor" title={'The instructor' + (instructors ? ': ' + instructors : '')} hint="How well was the course taught?" />
                    </div>
                </>
            )}
        </Page>
    );
};

export default RateCourse;
