import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, LoadingState, PageHeader } from "../../components/UI";

export default function ViewFacultyDetailsPage() {
  const { id } = useParams();
  const [faculty, setFaculty] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(`/faculty/${id}`)
      .then((res) => {
        setFaculty(res.data?.faculty);
        setCourses(res.data?.courses || []);
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to load faculty details.")))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingState />;

  return (
    <div>
      <PageHeader
        title="View Faculty Details"
        subtitle={faculty ? faculty.Faculty_Name : "Faculty Profile"}
        actions={
          <>
            <Link to={`/admin/faculty/edit/${id}`} className="btn btn-primary btn-sm">Edit Faculty</Link>
            <Link to="/admin/faculty" className="btn btn-secondary btn-sm">Back to Faculty</Link>
          </>
        }
      />
      <AlertBanner type="error" message={error} />
      {faculty && (
        <div className="card" style={{ marginBottom: "1.25rem" }}>
          <h3 className="card-title">Faculty Profile</h3>
          <div style={{ display: "grid", gap: "0.45rem" }}>
            <div><strong>Faculty_ID:</strong> {faculty.Faculty_ID}</div>
            <div><strong>Faculty_Name:</strong> {faculty.Faculty_Name}</div>
            <div><strong>Email:</strong> {faculty.Email}</div>
            <div><strong>Phone:</strong> {faculty.Phone}</div>
            <div><strong>Department:</strong> {faculty.Department}</div>
          </div>
        </div>
      )}
      <div className="card">
        <h3 className="card-title">Assigned Courses (Handles Relationship)</h3>
        {courses.length === 0 ? (
          <p style={{ color: "#64748b", margin: 0 }}>No courses currently assigned to this faculty member.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Course Code</th>
                  <th>Course Name</th>
                  <th>Credits</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {courses.map((c) => (
                  <tr key={c.Course_ID}>
                    <td>{c.Course_Code}</td>
                    <td>{c.Course_Name}</td>
                    <td>{c.Credits}</td>
                    <td>
                      <Link to={`/admin/courses/view/${c.Course_ID}`} className="btn btn-secondary btn-sm">
                        View Course
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
