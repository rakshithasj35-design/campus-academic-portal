import React, { useEffect, useState } from "react";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, DataTable, LoadingState, PageHeader, StatusBadge } from "../../components/UI";

export default function StudentAttendancePage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/attendance/my")
      .then((res) => setRows(res.data?.attendance || []))
      .catch((err) => setError(extractErrorMessage(err, "Failed to load your attendance.")))
      .finally(() => setLoading(false));
  }, []);

  const columns = [
    { key: "Attendance_Date", label: "Date" },
    { key: "Course_Code", label: "Course Code" },
    { key: "Course_Name", label: "Course Name" },
    { key: "Faculty_Name", label: "Faculty" },
    { key: "Status", label: "Status", render: (r) => <StatusBadge status={r.Status} /> },
  ];

  return (
    <div>
      <PageHeader title="My Attendance" subtitle="Your day-by-day ATTENDANCE entries across all courses" />
      <AlertBanner type="error" message={error} />
      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => `${r.Course_ID}-${r.Attendance_Date}`}
          searchableFields={["Course_Code", "Course_Name", "Attendance_Date", "Status"]}
          emptyTitle="No attendance records found"
          emptyDescription="No attendance has been marked for you yet."
        />
      )}
    </div>
  );
}
