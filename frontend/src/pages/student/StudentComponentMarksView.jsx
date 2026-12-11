import React, { useEffect, useState } from "react";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, DataTable, LoadingState, PageHeader, SchemeBanner } from "../../components/UI";

export default function StudentComponentMarksView({ title, subtitle, fieldKey, maxKey }) {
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
      .catch((err) => setError(extractErrorMessage(err, "Failed to load marks.")))
      .finally(() => setLoading(false));
  }, []);

  const maxVal = scheme?.[maxKey] ?? 30;
  const columns = [
    { key: "Course_Code", label: "Course Code" },
    { key: "Course_Name", label: "Course Name" },
    { key: "Faculty_Name", label: "Faculty" },
    { key: fieldKey, label: `${title} Scored` },
    { key: "Max", label: "Configured Max", render: () => maxVal },
  ];

  return (
    <div>
      <PageHeader title={title} subtitle={subtitle} />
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
        />
      )}
    </div>
  );
}
