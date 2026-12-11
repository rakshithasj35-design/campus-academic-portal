import React, { useEffect, useState } from "react";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, LoadingState, PageHeader } from "../../components/UI";

export default function StudentPersonalDetailsPage() {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/students/me")
      .then((res) => setStudent(res.data?.student))
      .catch((err) => setError(extractErrorMessage(err, "Failed to load personal details.")))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;

  return (
    <div>
      <PageHeader
        title="Personal Details"
        subtitle="Your stored STUDENT record including composite Student_Name attributes"
      />
      <AlertBanner type="error" message={error} />
      {student && (
        <div className="card" style={{ maxWidth: "680px" }}>
          <h3 className="card-title">Student Identity &amp; Contact</h3>
          <div style={{ display: "grid", gap: "0.6rem", fontSize: "0.95rem" }}>
            <div><strong>Student_ID:</strong> {student.Student_ID}</div>
            <div><strong>USN:</strong> {student.USN}</div>
            <div><strong>First_Name:</strong> {student.First_Name}</div>
            <div><strong>Middle_Name:</strong> {student.Middle_Name || "— (NULL)"}</div>
            <div><strong>Last_Name:</strong> {student.Last_Name}</div>
            <div><strong>Full Composite Name:</strong> {student.Full_Name}</div>
            <div><strong>Email:</strong> {student.Email}</div>
            <div><strong>Phone:</strong> {student.Phone}</div>
            <div><strong>Section_ID (FK):</strong> {student.Section_ID}</div>
          </div>
        </div>
      )}
    </div>
  );
}
