import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, DataTable, LoadingState, PageHeader } from "../../components/UI";

export default function StudentSearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/students", { params: { q: query } });
      setResults(res.data?.students || []);
      setSearched(true);
    } catch (err) {
      setError(extractErrorMessage(err, "Search failed."));
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { key: "USN", label: "USN" },
    { key: "Full_Name", label: "Full Name" },
    { key: "Email", label: "Email" },
    { key: "Phone", label: "Phone" },
    { key: "Section_Name", label: "Section", render: (r) => `${r.Department} — Sem ${r.Semester} (${r.Section_Name})` },
    {
      key: "actions",
      label: "Details",
      render: (r) => <Link to={`/admin/students/view/${r.Student_ID}`} className="btn btn-secondary btn-sm">View Details</Link>,
    },
  ];

  return (
    <div>
      <PageHeader title="Student Search" subtitle="Query students in MySQL by USN, First/Middle/Last name, or Email" />
      <AlertBanner type="error" message={error} />
      <div className="card" style={{ marginBottom: "1.25rem" }}>
        <form onSubmit={handleSearch} style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <input
            style={{ flex: 1, minWidth: "240px", padding: "0.6rem 0.85rem", borderRadius: "8px", border: "1px solid #cbd5e1" }}
            placeholder="Enter USN, name, or email..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            <Search size={16} /> Search Students
          </button>
        </form>
      </div>
      {loading && <LoadingState label="Searching MySQL..." />}
      {!loading && searched && (
        <DataTable columns={columns} rows={results} rowKey={(r) => r.Student_ID} emptyTitle="No matching students" />
      )}
    </div>
  );
}
