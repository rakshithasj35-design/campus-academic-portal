import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, GraduationCap, Layers, Users } from "lucide-react";
import api from "../../services/api";
import { StatCard } from "../../components/UI";

export default function HomePage() {
  const [overview, setOverview] = useState(null);
  const [bgLoaded, setBgLoaded] = useState(true);

  useEffect(() => {
    api
      .get("/public/overview")
      .then((res) => setOverview(res.data?.overview))
      .catch(() => setOverview(null));

    const img = new Image();
    img.src = "/campus-bg.jpg";
    img.onerror = () => setBgLoaded(false);
  }, []);

  return (
    <div>
      <section className="hero-campus-full">
        {bgLoaded && (
          <div
            className="hero-bg-layer"
            style={{ backgroundImage: "url('/campus-bg.jpg')" }}
            aria-hidden="true"
          />
        )}
        <div className="hero-overlay" aria-hidden="true" />
        <div className="hero-inner">
          <div className="hero-content">
            <h1>Student Attendance &amp; Internal Marks Management System</h1>
            <p>
              A unified academic portal for students, faculty, and administrators to manage daily
              attendance, internal assessment marks, and academic progress in one place.
            </p>
            <div className="hero-actions">
              <Link to="/login" className="btn btn-primary hero-btn-primary">
                Sign In to Portal
              </Link>
              <Link to="/register" className="btn btn-secondary hero-btn-secondary">
                Student Registration
              </Link>
            </div>
          </div>
        </div>
      </section>

      {overview && (
        <section className="home-stats-section">
          <div className="stats-grid" style={{ marginBottom: 0 }}>
            <StatCard label="Active Sections" value={overview.sections} icon={<Layers size={20} />} />
            <StatCard label="Registered Students" value={overview.students} icon={<Users size={20} />} />
            <StatCard label="Faculty Members" value={overview.faculty} icon={<GraduationCap size={20} />} />
            <StatCard label="Courses Offered" value={overview.courses} icon={<BookOpen size={20} />} />
          </div>
        </section>
      )}
    </div>
  );
}
