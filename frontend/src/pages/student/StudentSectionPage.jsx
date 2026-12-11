import React, { useEffect, useState } from "react";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, LoadingState, PageHeader } from "../../components/UI";

export default function StudentSectionPage() {
  const [student, setStudent] = useState(null);
  const [section, setSection] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/students/me")
      .then(async (res) => {
        const s = res.data?.student;
        setStudent(s);
        if (s?.Section_ID) {
          const secRes = await api.get(`/sections/${s.Section_ID}`);
          setSection(secRes.data?.section);
        }
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to load section details.")))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;

  return (
    <div>
      <PageHeader title="My Section" subtitle="Your assigned SECTION entity details (Contains relationship)" />
      <AlertBanner type="error" message={error} />
      {(section || student) && (
        <div className="card" style={{ maxWidth: "620px" }}>
          <h3 className="card-title">Section Information</h3>
          <div style={{ display: "grid", gap: "0.6rem", fontSize: "0.95rem" }}>
            <div><strong>Section_ID:</strong> {section?.Section_ID ?? student?.Section_ID}</div>
            <div><strong>Section_Name:</strong> {section?.Section_Name ?? student?.Section_Name}</div>
            <div><strong>Semester:</strong> {section?.Semester ?? student?.Semester}</div>
            <div><strong>Department:</strong> {section?.Department ?? student?.Department}</div>
            {section?.Student_Count !== undefined && (
              <div><strong>Total Students in Section:</strong> {section.Student_Count}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
