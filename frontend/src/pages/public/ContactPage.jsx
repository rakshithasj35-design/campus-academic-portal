import React, { useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { AlertBanner, PageHeader } from "../../components/UI";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    setForm({ name: "", email: "", subject: "", message: "" });
  };

  return (
    <div>
      <PageHeader
        title="Contact Academic Administration"
        subtitle="Support details for student onboarding, password recovery, and department inquiries"
      />

      <div className="grid-2">
        <div className="card">
          <h3 className="card-title">Department Support Desk</h3>
          <div style={{ display: "grid", gap: "0.9rem", color: "#475569" }}>
            <div style={{ display: "flex", gap: "0.65rem", alignItems: "center" }}>
              <Mail size={18} color="#4f46e5" />
              <span>academic-admin@college.edu</span>
            </div>
            <div style={{ display: "flex", gap: "0.65rem", alignItems: "center" }}>
              <Phone size={18} color="#4f46e5" />
              <span>+91-80-2360-0000 (Ext. 412)</span>
            </div>
            <div style={{ display: "flex", gap: "0.65rem", alignItems: "center" }}>
              <MapPin size={18} color="#4f46e5" />
              <span>Department of Computer Science &amp; Engineering, Academic Block B</span>
            </div>
          </div>
          <p style={{ marginTop: "1rem", fontSize: "0.88rem", color: "#64748b" }}>
            For forgotten passwords or locked accounts, please reach out to the System Administrator
            for an administrative password reset.
          </p>
        </div>

        <div className="card">
          <h3 className="card-title">Send an Inquiry</h3>
          {submitted && (
            <AlertBanner
              type="success"
              message="Inquiry recorded locally for demonstration. For account actions, contact your System Administrator directly."
              onClose={() => setSubmitted(false)}
            />
          )}
          <form onSubmit={handleSubmit}>
            <div className="form-field">
              <label>Full Name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your full name"
              />
            </div>
            <div className="form-field">
              <label>Email</label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@college.edu"
              />
            </div>
            <div className="form-field">
              <label>Subject</label>
              <input
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="Attendance / Marks / Account Inquiry"
              />
            </div>
            <div className="form-field">
              <label>Message</label>
              <textarea
                required
                rows={3}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Describe your request..."
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Submit Inquiry
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
