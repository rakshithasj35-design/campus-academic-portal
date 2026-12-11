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

export default function AdminMarksReportsPage() {
  const [rows, setRows] = useState([]);
  const [scheme, setScheme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/reports/marks")
      .then((res) => {
        setRows(res.data?.report || []);
        setScheme(res.data?.scheme || null);
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to generate marks report.")))
      .finally(() => setLoading(false));
  }, []);

  const columns = [
    { key: "USN", label: "USN" },
    { key: "Student_Name", label: "Student" },
    { key: "Course_Code", label: "Code" },
    { key: "Course_Name", label: "Course" },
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
  ];

  return (
    <div>
      <PageHeader
        title="Internal Marks Reports"
        subtitle="Institution-wide IA1, IA2, IA3, and Assignment marks report"
      />
      <AlertBanner type="error" message={error} />
      <SchemeBanner scheme={scheme} />
      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => r.Marks_ID}
          searchableFields={["USN", "Student_Name", "Course_Code", "Course_Name"]}
          searchPlaceholder="Filter marks report by student or course..."
        />
      )}
    </div>
  );
}
