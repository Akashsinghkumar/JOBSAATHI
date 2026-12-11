import React from "react";
import { X, MapPin, Briefcase, GraduationCap, Check, AlertCircle } from "lucide-react";

export default function CompareJobsModal({ jobs, onClose, onApply }) {
  if (!jobs || jobs.length < 2) return null;

  return (
    <div className="fade-in overlay-drawer" style={{ zIndex: 108 }} onClick={onClose}>
      <div className="overlay-drawer-card" style={{ maxWidth: 740 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ background: "var(--header-bg)", padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", color: "#FFFFFF" }}>
          <div>
            <h2 style={{ fontSize: 15.5, fontWeight: 800, margin: 0 }}>Compare Selected Jobs</h2>
            <p style={{ fontSize: 11, color: "rgba(255,255,255,0.85)", margin: "2px 0 0" }}>
              Side-by-side comparison of salary, location, match score &amp; required skills
            </p>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.18)", border: "none", width: 30, height: 30, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
            <X size={16} color="#FFFFFF" />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: 18 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
            {jobs.map(job => (
              <div key={job.id} style={{ background: "#FFFFFF", border: "1px solid var(--border-color)", borderRadius: 16, padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 800, color: "var(--primary)" }}>{job.company}</span>
                  <h3 style={{ fontSize: 14.5, fontWeight: 800, color: "var(--text-main)", margin: "2px 0 0" }}>{job.role}</h3>
                  <span style={{ fontSize: 10, color: "var(--text-faint)" }}>Req ID: {job.requisitionId || `JS-${job.id}`}</span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12, color: "var(--text-body)", background: "var(--bg-phone)", padding: 10, borderRadius: 10 }}>
                  <div><strong>Salary:</strong> {job.salary}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <MapPin size={12} color="var(--primary)" /> {job.location}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <Briefcase size={12} color="var(--primary)" /> {job.experience} ({job.jobType || "Full Time"})
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <GraduationCap size={12} color="var(--primary)" /> <strong>{job.matchScore}%</strong> Skill Match
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--green)", marginBottom: 4 }}>Matched Skills</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                    {job.matchingSkills.map(s => (
                      <span key={s} style={{ fontSize: 10, fontWeight: 700, background: "var(--green-bg)", color: "var(--green)", padding: "2px 8px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 3 }}>
                        <Check size={10} /> {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--red)", marginBottom: 4 }}>Missing Skills</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                    {job.missingSkills.length > 0 ? job.missingSkills.map(s => (
                      <span key={s} style={{ fontSize: 10, fontWeight: 700, background: "var(--red-bg)", color: "var(--red)", padding: "2px 8px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 3 }}>
                        <AlertCircle size={10} /> {s}
                      </span>
                    )) : <span style={{ fontSize: 11, color: "var(--green)" }}>All required skills matched!</span>}
                  </div>
                </div>

                <button
                  onClick={() => { onClose(); onApply(job); }}
                  className="action-btn"
                  style={{ marginTop: "auto", width: "100%", padding: "9px 0", borderRadius: 999, border: "none", background: "var(--primary)", color: "#FFFFFF", fontSize: 12, fontWeight: 700 }}
                >
                  Apply on Official Portal
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
