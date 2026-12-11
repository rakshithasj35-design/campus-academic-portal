import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Plus } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import {
  AlertBanner,
  DataTable,
  LoadingState,
  PageHeader,
  SchemeBanner,
  StatusBadge,
} from "../../components/UI";

export default function FacultyViewMarksPage() {
  const [marks, setMarks] = useState([]);
  const [scheme, setScheme] = useState(null);
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/courses").then((res) => setCourses(res.data?.courses || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    api
      .get("/marks", { params: courseId ? { course_id: courseId } : {} })
      .then((res) => {
        setMarks(res.data?.marks || []);
        setScheme(res.data?.scheme || null);
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to load student marks.")))
      .finally(() => setLoading(false));
  }, [courseId]);

  const columns = [
    { key: "USN", label: "USN" },
    { key: "Student_Name", label: "Student" },
    { key: "Course_Code", label: "Code" },
    { key: "IA1_Marks", label: `IA1 (/ ${scheme?.IA1_Max ?? 30})` },
    { key: "IA2_Marks", label: `IA2 (/ ${scheme?.IA2_Max ?? 30})` },
    { key: "IA3_Marks", label: `IA3 (/ ${scheme?.IA3_Max ?? 30})` },
    { key: "Assignment_Marks", label: `Assignment (/ ${scheme?.Assignment_Max ?? 20})` },
    {
      key: "Total_IA_Marks",
      label: "Total IA",
      render: (r) =>
        r.Scheme_Confirmed && r.Total_IA_Marks !== null ? (
          <strong>{r.Total_IA_Marks} / {r.Total_Max_Marks}</strong>
        ) : (
          <StatusBadge status="Pending Confirmation" />
        ),
    },
    {
      key: "actions",
      label: "Edit",
      render: (r) => (
        <Link to={`/faculty/marks/edit/${r.Marks_ID}`} className="btn btn-secondary btn-sm">
          <Pencil size={14} /> Update
        </Link>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="View Student Marks"
        subtitle="Internal marks for students in your assigned courses"
        actions={<Link to="/faculty/marks/add" className="btn btn-primary btn-sm"><Plus size={14} /> Enter Marks</Link>}
      />
      <AlertBanner type="error" message={error} />
      <SchemeBanner scheme={scheme} />
      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          rows={marks}
          rowKey={(r) => r.Marks_ID}
          searchableFields={["USN", "Student_Name", "Course_Code"]}
          extraToolbar={
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              style={{ padding: "0.5rem 0.7rem", borderRadius: "8px", border: "1px solid #cbd5e1" }}
            >
              <option value="">All My Courses</option>
              {courses.map((c) => (
                <option key={c.Course_ID} value={c.Course_ID}>
                  {c.Course_Code} — {c.Course_Name}
                </option>
              ))}
            </select>
          }
        />
      )}
    </div>
  );
}
