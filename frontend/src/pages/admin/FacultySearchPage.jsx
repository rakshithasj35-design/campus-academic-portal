import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, DataTable, LoadingState, PageHeader } from "../../components/UI";

export default function FacultySearchPage() {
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
      const res = await api.get("/faculty", { params: { q: query } });
      setResults(res.data?.faculty || []);
      setSearched(true);
    } catch (err) {
      setError(extractErrorMessage(err, "Search failed."));
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { key: "Faculty_ID", label: "ID" },
    { key: "Faculty_Name", label: "Faculty Name" },
    { key: "Email", label: "Email" },
    { key: "Phone", label: "Phone" },
    { key: "Department", label: "Department" },
    {
      key: "actions",
      label: "Details",
      render: (r) => <Link to={`/admin/faculty/view/${r.Faculty_ID}`} className="btn btn-secondary btn-sm">View Details</Link>,
    },
  ];

  return (
    <div>
      <PageHeader title="Faculty Search" subtitle="Search faculty members by name, email, or department" />
      <AlertBanner type="error" message={error} />
      <div className="card" style={{ marginBottom: "1.25rem" }}>
        <form onSubmit={handleSearch} style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <input
            style={{ flex: 1, minWidth: "240px", padding: "0.6rem 0.85rem", borderRadius: "8px", border: "1px solid #cbd5e1" }}
            placeholder="Enter faculty name, email, or department..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            <Search size={16} /> Search Faculty
          </button>
        </form>
      </div>
      {loading && <LoadingState label="Searching MySQL..." />}
      {!loading && searched && (
        <DataTable columns={columns} rows={results} rowKey={(r) => r.Faculty_ID} emptyTitle="No matching faculty" />
      )}
    </div>
  );
}
