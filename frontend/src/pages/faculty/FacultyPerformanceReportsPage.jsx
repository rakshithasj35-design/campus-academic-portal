import React, { useEffect, useState } from "react";
import api, { extractErrorMessage } from "../../services/api";
import {
  AlertBanner,
  DataTable,
  LoadingState,
  PageHeader,
  SchemeBanner,
  StatusBadge,
} from "../../components/UI";

export default function FacultyPerformanceReportsPage() {
  const [rows, setRows] = useState([]);
  const [scheme, setScheme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/reports/academic-performance")
      .then((res) => {
        setRows(res.data?.performance || []);
        setScheme(res.data?.scheme || null);
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to load performance report.")))
      .finally(() => setLoading(false));
  }, []);

  const columns = [
    { key: "USN", label: "USN" },
    { key: "Student_Name", label: "Student" },
    { key: "Course_Code", label: "Code" },
    {
      key: "Attendance_Percentage",
      label: "Attendance %",
      render: (r) => (r.Attendance_Percentage !== null ? `${r.Attendance_Percentage}%` : "No Records"),
    },
    { key: "Attendance_Status", label: "Att. Status", render: (r) => <StatusBadge status={r.Attendance_Status} /> },
    { key: "IA1_Marks", label: "IA1" },
    { key: "IA2_Marks", label: "IA2" },
    { key: "IA3_Marks", label: "IA3" },
    { key: "Assignment_Marks", label: "Assign" },
    {
      key: "Total_IA_Marks",
      label: "Total IA",
      render: (r) =>
        r.Scheme_Confirmed && r.Total_IA_Marks !== null ? (
          <strong>{r.Total_IA_Marks}</strong>
        ) : (
          <StatusBadge status={r.Total_Status || "Pending Confirmation"} />
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Academic Performance Reports"
        subtitle="Combined attendance & internal marks performance across your assigned courses"
      />
      <AlertBanner type="error" message={error} />
      <SchemeBanner scheme={scheme} />
      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => `${r.Student_ID}-${r.Course_ID}`}
          searchableFields={["USN", "Student_Name", "Course_Code"]}
        />
      )}
    </div>
  );
}
