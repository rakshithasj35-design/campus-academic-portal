import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  Loader2,
  Search,
} from "lucide-react";

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, icon, subtext }) {
  return (
    <div className="stat-card">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {subtext && (
          <div style={{ fontSize: "0.78rem", color: "#64748b", marginTop: "0.2rem" }}>
            {subtext}
          </div>
        )}
      </div>
      {icon && <div className="stat-icon-box">{icon}</div>}
    </div>
  );
}

export function AlertBanner({ type = "info", message, onClose }) {
  if (!message) return null;
  const Icon = type === "error" ? AlertCircle : type === "success" ? CheckCircle2 : Info;
  return (
    <div className={`alert alert-${type}`} role="alert">
      <Icon size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
      <div style={{ flex: 1 }}>{message}</div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          style={{
            border: "none",
            background: "transparent",
            cursor: "pointer",
            fontWeight: 700,
            color: "inherit",
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}

export function LoadingState({ label = "Loading records from MySQL..." }) {
  return (
    <div className="card" style={{ textAlign: "center", padding: "2.5rem" }}>
      <Loader2
        size={28}
        style={{
          color: "#4f46e5",
          animation: "spin 1s linear infinite",
          marginBottom: "0.6rem",
        }}
      />
      <p style={{ margin: 0, color: "#64748b" }}>{label}</p>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export function EmptyState({ title = "No records found", description, action }) {
  return (
    <div className="card" style={{ textAlign: "center", padding: "2.5rem" }}>
      <h3 style={{ marginBottom: "0.4rem" }}>{title}</h3>
      {description && (
        <p style={{ color: "#64748b", margin: "0 auto 1rem", maxWidth: "460px" }}>
          {description}
        </p>
      )}
      {action}
    </div>
  );
}

export function StatusBadge({ status }) {
  if (status === "Present" || status === "Eligible" || status === "Active" || status === "Finalized") {
    return <span className="badge badge-success">{status}</span>;
  }
  if (
    status === "Absent" ||
    status === "Shortage" ||
    status === "Shortage (<75%)" ||
    status === "Locked"
  ) {
    return <span className="badge badge-danger">{status}</span>;
  }
  if (status === "Inactive" || String(status).includes("Pending")) {
    return <span className="badge badge-warning">{status}</span>;
  }
  return <span className="badge badge-neutral">{status || "N/A"}</span>;
}

export function ConfirmModal({ open, title, message, confirmLabel = "Delete", onConfirm, onCancel, busy }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop">
      <div className="modal-box">
        <h3 style={{ marginBottom: "0.5rem" }}>{title}</h3>
        <p style={{ color: "#475569", marginBottom: "1.25rem", fontSize: "0.92rem" }}>
          {message}
        </p>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>
            {busy ? "Processing..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SchemeBanner({ scheme }) {
  if (!scheme) return null;
  const confirmed = Boolean(scheme.Scheme_Confirmed);
  return (
    <AlertBanner
      type={confirmed ? "info" : "warning"}
      message={
        confirmed
          ? `Internal Marks Scheme Confirmed (${scheme.Formula_Type}): IA1 max ${scheme.IA1_Max}, IA2 max ${scheme.IA2_Max}, IA3 max ${scheme.IA3_Max}, Assignment max ${scheme.Assignment_Max}.`
          : `Configurable IA Scheme (Pending Faculty Confirmation): IA1 max ${scheme.IA1_Max}, IA2 max ${scheme.IA2_Max}, IA3 max ${scheme.IA3_Max}, Assignment max ${scheme.Assignment_Max}. Individual marks are shown separately; final total remains unfinalized until confirmed in Admin Settings.`
      }
    />
  );
}

export function DataTable({
  columns,
  rows,
  rowKey,
  searchPlaceholder = "Search records...",
  searchableFields = [],
  pageSize = 10,
  emptyTitle = "No records found",
  emptyDescription = "Try adjusting your search or filter criteria.",
  extraToolbar = null,
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    if (!query.trim() || searchableFields.length === 0) return rows;
    const q = query.trim().toLowerCase();
    return rows.filter((row) =>
      searchableFields.some((key) =>
        String(row[key] ?? "").toLowerCase().includes(q)
      )
    );
  }, [rows, query, searchableFields]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const paged = filtered.slice(start, start + pageSize);

  return (
    <div>
      {(searchableFields.length > 0 || extraToolbar) && (
        <div className="toolbar">
          {searchableFields.length > 0 && (
            <div className="search-input-wrap">
              <Search size={16} />
              <input
                type="text"
                placeholder={searchPlaceholder}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          )}
          {extraToolbar}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {columns.map((col) => (
                  <th key={col.key}>{col.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paged.map((row, idx) => (
                <tr key={rowKey ? rowKey(row, idx) : idx}>
                  {columns.map((col) => (
                    <td key={col.key}>
                      {col.render ? col.render(row) : row[col.key] ?? "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div className="pagination-bar">
              <span>
                Showing {start + 1}–{Math.min(start + pageSize, filtered.length)} of{" "}
                {filtered.length}
              </span>
              <div style={{ display: "flex", gap: "0.4rem" }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
