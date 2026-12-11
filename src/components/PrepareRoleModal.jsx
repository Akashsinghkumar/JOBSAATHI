import React from "react";
import { X, FileText, GraduationCap, Mic, BookOpen, ExternalLink, Check, AlertCircle } from "lucide-react";

export default function PrepareRoleModal({
  job,
  onClose,
  onTailorResume,
  onStartMockTest,
  onStartMockInterview,
  onAddSkill,
  onApplyOfficial
}) {
  if (!job) return null;

  return (
    <div className="fade-in overlay-drawer" style={{ zIndex: 106 }} onClick={onClose}>
      <div className="overlay-drawer-card" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ background: "var(--header-bg)", padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", color: "#FFFFFF" }}>
          <div>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: "rgba(255,255,255,0.85)", textTransform: "uppercase" }}>
              Apply &amp; Prepare Hub
            </span>
            <h2 style={{ fontSize: 16, fontWeight: 800, margin: "2px 0 0" }}>{job.role}</h2>
            <p style={{ fontSize: 11.5, color: "rgba(255,255,255,0.9)", margin: "2px 0 0" }}>
              {job.company} • {job.location} • {job.jobType || "Full Time"}
            </p>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.18)", border: "none", width: 30, height: 30, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
            <X size={16} color="#FFFFFF" />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: 18, display: "flex", flexDirection: "column", gap: 14 }}>
          {/* Requisition & Transparency Info */}
          <div style={{ background: "#FFFFFF", border: "1px solid var(--border-color)", borderRadius: 14, padding: 12, fontSize: 11.5, color: "var(--text-body)", display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "space-between" }}>
            <span><strong>Req ID:</strong> {job.requisitionId || `JS-${job.id}`}</span>
            <span><strong>Posted:</strong> {job.postedDate || job.postedAgo}</span>
            <span><strong>Closes:</strong> {job.expiryDate || "Open"}</span>
          </div>

          {/* Skill Match Breakdown */}
          <div style={{ background: "#FFFFFF", border: "1px solid var(--border-color)", borderRadius: 16, padding: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <h3 style={{ fontSize: 13.5, fontWeight: 800, color: "var(--text-main)", margin: 0 }}>
                Skill Compatibility ({job.matchScore}% Match)
              </h3>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {job.matchingSkills.map(s => (
                <span key={s} style={{ fontSize: 10.5, fontWeight: 700, background: "var(--green-bg)", color: "var(--green)", padding: "4px 9px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <Check size={11} /> {s}
                </span>
              ))}
              {job.missingSkills.map(s => (
                <button
                  key={s}
                  onClick={() => onAddSkill(s)}
                  className="action-btn"
                  title="Add skill after learning"
                  style={{ fontSize: 10.5, fontWeight: 700, background: "var(--red-bg)", color: "var(--red)", border: "none", padding: "4px 9px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 4 }}
                >
                  <AlertCircle size={11} /> Study {s} (+ Add)
                </button>
              ))}
            </div>
          </div>

          {/* Prepare Action Checklist */}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <button
              onClick={() => { onClose(); onTailorResume(job); }}
              className="action-btn"
              style={{ width: "100%", padding: "12px 14px", borderRadius: 14, border: "1px solid var(--border-color)", background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "space-between", textAlign: "left" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 10, background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <FileText size={16} color="var(--primary)" />
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-main)" }}>Check Resume Compatibility</div>
                  <div style={{ fontSize: 11, color: "var(--text-faint)" }}>Tailor ATS summary &amp; cover letter for {job.company}</div>
                </div>
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--primary)" }}>Open →</span>
            </button>

            <button
              onClick={() => { onClose(); onStartMockTest(job); }}
              className="action-btn"
              style={{ width: "100%", padding: "12px 14px", borderRadius: 14, border: "1px solid var(--border-color)", background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "space-between", textAlign: "left" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 10, background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <GraduationCap size={16} color="var(--primary)" />
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-main)" }}>Practice Aptitude &amp; Role Mock Test</div>
                  <div style={{ fontSize: 11, color: "var(--text-faint)" }}>Timed MCQs with explanations</div>
                </div>
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--primary)" }}>Start →</span>
            </button>

            <button
              onClick={() => { onClose(); onStartMockInterview(job); }}
              className="action-btn"
              style={{ width: "100%", padding: "12px 14px", borderRadius: 14, border: "1px solid var(--border-color)", background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "space-between", textAlign: "left" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 10, background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Mic size={16} color="var(--primary)" />
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-main)" }}>Start AI Mock Interview</div>
                  <div style={{ fontSize: 11, color: "var(--text-faint)" }}>Company &amp; role-based practice with feedback report</div>
                </div>
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--primary)" }}>Practice →</span>
            </button>

            <button
              onClick={() => { onClose(); }}
              className="action-btn"
              style={{ width: "100%", padding: "12px 14px", borderRadius: 14, border: "1px solid var(--border-color)", background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "space-between", textAlign: "left" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 10, background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <BookOpen size={16} color="var(--primary)" />
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-main)" }}>Eligibility &amp; JD Overview</div>
                  <div style={{ fontSize: 11, color: "var(--text-faint)" }}>{job.jd.eligibility}</div>
                </div>
              </div>
            </button>
          </div>
        </div>

        <div style={{ background: "#FFFFFF", padding: "14px 18px", borderTop: "1px solid var(--border-color)", display: "flex", gap: 10 }}>
          <button
            onClick={() => { onClose(); onApplyOfficial(job); }}
            className="action-btn"
            style={{ width: "100%", padding: "12px 0", borderRadius: 12, border: "none", background: "var(--primary)", color: "#FFFFFF", fontSize: 13, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
          >
            Apply on Official Website <ExternalLink size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
