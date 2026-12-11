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

export default function StudentPerformanceReportPage() {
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
    { key: "Course_Code", label: "Code" },
    { key: "Course_Name", label: "Course" },
    { key: "Faculty_Name", label: "Faculty" },
    {
      key: "Attendance_Percentage",
      label: "Attendance %",
      render: (r) =>
        r.Attendance_Percentage !== null
          ? `${r.Attendance_Percentage}% (${r.Classes_Attended}/${r.Total_Classes_Conducted})`
          : "No Records",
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
          <strong>{r.Total_IA_Marks} / {r.Total_Max_Marks}</strong>
        ) : (
          <StatusBadge status={r.Total_Status || "Pending Confirmation"} />
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Academic Performance Report"
        subtitle="Consolidated view of your course attendance percentages and internal assessment marks"
      />
      <AlertBanner type="error" message={error} />
      <SchemeBanner scheme={scheme} />
      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => r.Course_ID}
          searchableFields={["Course_Code", "Course_Name", "Faculty_Name"]}
        />
      )}
    </div>
  );
}
