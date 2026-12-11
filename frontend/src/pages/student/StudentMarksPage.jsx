import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import {
  AlertBanner,
  DataTable,
  LoadingState,
  PageHeader,
  SchemeBanner,
  StatusBadge,
} from "../../components/UI";

export default function StudentMarksPage() {
  const [marks, setMarks] = useState([]);
  const [scheme, setScheme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/marks/my")
      .then((res) => {
        setMarks(res.data?.marks || []);
        setScheme(res.data?.scheme || null);
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to load your internal marks.")))
      .finally(() => setLoading(false));
  }, []);

  const columns = [
    { key: "Course_Code", label: "Code" },
    { key: "Course_Name", label: "Course" },
    { key: "IA1_Marks", label: `IA1 (/ ${scheme?.IA1_Max ?? 30})` },
    { key: "IA2_Marks", label: `IA2 (/ ${scheme?.IA2_Max ?? 30})` },
    { key: "IA3_Marks", label: `IA3 (/ ${scheme?.IA3_Max ?? 30})` },
    { key: "Assignment_Marks", label: `Assignment (/ ${scheme?.Assignment_Max ?? 20})` },
    {
      key: "Total_IA_Marks",
      label: "Calculated Total",
      render: (r) =>
        r.Scheme_Confirmed && r.Total_IA_Marks !== null ? (
          <strong>{r.Total_IA_Marks} / {r.Total_Max_Marks}</strong>
        ) : (
          <StatusBadge status="Pending Confirmation" />
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="My Internal Marks"
        subtitle="Your IA1, IA2, IA3, and Assignment marks displayed separately"
        actions={
          <>
            <Link to="/student/marks/ia1" className="btn btn-secondary btn-sm">IA1</Link>
            <Link to="/student/marks/ia2" className="btn btn-secondary btn-sm">IA2</Link>
            <Link to="/student/marks/ia3" className="btn btn-secondary btn-sm">IA3</Link>
            <Link to="/student/marks/assignment" className="btn btn-secondary btn-sm">Assignment</Link>
          </>
        }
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
          searchableFields={["Course_Code", "Course_Name"]}
          emptyTitle="No marks recorded"
          emptyDescription="No internal marks have been published for your courses yet."
        />
      )}
    </div>
  );
}
