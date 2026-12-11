import React, { useEffect, useState } from "react";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, DataTable, LoadingState, PageHeader, StatusBadge } from "../../components/UI";

export default function FacultyAttendanceReportsPage() {
  const [rows, setRows] = useState([]);
  const [shortageOnly, setShortageOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    api
      .get("/reports/attendance", { params: { shortage_only: shortageOnly } })
      .then((res) => setRows(res.data?.report || []))
      .catch((err) => setError(extractErrorMessage(err, "Failed to load attendance report.")))
      .finally(() => setLoading(false));
  }, [shortageOnly]);

  const columns = [
    { key: "USN", label: "USN" },
    { key: "Student_Name", label: "Student" },
    { key: "Course_Code", label: "Course Code" },
    { key: "Total_Classes_Conducted", label: "Conducted" },
    { key: "Classes_Attended", label: "Attended" },
    { key: "Classes_Absent", label: "Absent" },
    {
      key: "Attendance_Percentage",
      label: "Attendance %",
      render: (r) => (r.Attendance_Percentage !== null ? `${r.Attendance_Percentage}%` : "No Records"),
    },
    { key: "Eligibility_Status", label: "Status", render: (r) => <StatusBadge status={r.Eligibility_Status} /> },
  ];

  return (
    <div>
      <PageHeader title="Attendance Reports" subtitle="Course-wise attendance percentage report for your assigned courses" />
      <AlertBanner type="error" message={error} />
      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => `${r.Student_ID}-${r.Course_ID}`}
          searchableFields={["USN", "Student_Name", "Course_Code"]}
          extraToolbar={
            <label style={{ display: "flex", gap: "0.4rem", alignItems: "center", fontSize: "0.88rem" }}>
              <input type="checkbox" checked={shortageOnly} onChange={(e) => setShortageOnly(e.target.checked)} />
              Shortage Only (&lt; 75%)
            </label>
          }
        />
      )}
    </div>
  );
}
