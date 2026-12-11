import React, { useEffect, useState } from "react";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, DataTable, LoadingState, PageHeader, StatusBadge } from "../../components/UI";

export default function AdminAttendanceReportsPage() {
  const [rows, setRows] = useState([]);
  const [shortageOnly, setShortageOnly] = useState(false);
  const [useCursor, setUseCursor] = useState(true);
  const [source, setSource] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    api
      .get("/reports/attendance", {
        params: { shortage_only: shortageOnly, use_cursor: useCursor },
      })
      .then((res) => {
        setRows(res.data?.report || []);
        setSource(res.data?.source || "");
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to generate attendance report.")))
      .finally(() => setLoading(false));
  }, [shortageOnly, useCursor]);

  const columns = [
    { key: "USN", label: "USN" },
    { key: "Student_Name", label: "Student Name" },
    { key: "Course_Code", label: "Course Code" },
    { key: "Course_Name", label: "Course" },
    { key: "Total_Classes_Conducted", label: "Conducted" },
    { key: "Classes_Attended", label: "Attended" },
    { key: "Classes_Absent", label: "Absent" },
    {
      key: "Attendance_Percentage",
      label: "Attendance %",
      render: (r) => (r.Attendance_Percentage !== null ? `${r.Attendance_Percentage}%` : "No Records"),
    },
    {
      key: "Eligibility_Status",
      label: "Status",
      render: (r) => <StatusBadge status={r.Eligibility_Status} />,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Attendance Reports"
        subtitle={`Real-time attendance summary computed from ATTENDANCE records (Source: ${source || "MySQL"})`}
      />
      <AlertBanner type="error" message={error} />
      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => `${r.Student_ID}-${r.Course_ID}`}
          searchableFields={["USN", "Student_Name", "Course_Code", "Course_Name"]}
          searchPlaceholder="Filter report by student or course..."
          extraToolbar={
            <div style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap" }}>
              <label style={{ display: "flex", gap: "0.4rem", alignItems: "center", fontSize: "0.88rem" }}>
                <input
                  type="checkbox"
                  checked={shortageOnly}
                  onChange={(e) => setShortageOnly(e.target.checked)}
                />
                Shortage Only (&lt; 75%)
              </label>
              <label style={{ display: "flex", gap: "0.4rem", alignItems: "center", fontSize: "0.88rem" }}>
                <input
                  type="checkbox"
                  checked={useCursor}
                  onChange={(e) => setUseCursor(e.target.checked)}
                />
                Use Cursor Stored Procedure
              </label>
            </div>
          }
        />
      )}
    </div>
  );
}
