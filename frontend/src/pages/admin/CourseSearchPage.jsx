import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, DataTable, LoadingState, PageHeader } from "../../components/UI";

export default function CourseSearchPage() {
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
      const res = await api.get("/courses", { params: { q: query } });
      setResults(res.data?.courses || []);
      setSearched(true);
    } catch (err) {
      setError(extractErrorMessage(err, "Search failed."));
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { key: "Course_Code", label: "Code" },
    { key: "Course_Name", label: "Course Name" },
    { key: "Credits", label: "Credits" },
    { key: "Faculty_Name", label: "Faculty" },
    {
      key: "actions",
      label: "Details",
      render: (r) => <Link to={`/admin/courses/view/${r.Course_ID}`} className="btn btn-secondary btn-sm">View Details</Link>,
    },
  ];

  return (
    <div>
      <PageHeader title="Course Search" subtitle="Search courses by course code, course name, or faculty handler" />
      <AlertBanner type="error" message={error} />
      <div className="card" style={{ marginBottom: "1.25rem" }}>
        <form onSubmit={handleSearch} style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <input
            style={{ flex: 1, minWidth: "240px", padding: "0.6rem 0.85rem", borderRadius: "8px", border: "1px solid #cbd5e1" }}
            placeholder="Enter course code, title, or faculty..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            <Search size={16} /> Search Courses
          </button>
        </form>
      </div>
      {loading && <LoadingState label="Searching MySQL..." />}
      {!loading && searched && (
        <DataTable columns={columns} rows={results} rowKey={(r) => r.Course_ID} emptyTitle="No matching courses" />
      )}
    </div>
  );
}
