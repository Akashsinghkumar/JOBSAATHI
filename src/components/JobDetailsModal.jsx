import React, { useEffect, useState } from "react";
import {
  X,
  MapPin,
  Briefcase,
  ShieldCheck,
  ExternalLink,
  Bookmark,
  Share2,
  Flag,
  Clock,
  Building2,
  CheckCircle2
} from "lucide-react";
import { api } from "../utils/api";

export default function JobDetailsModal({
  job,
  isSaved,
  onToggleSave,
  onClose,
  onApply,
  onSelectSimilar
}) {
  const [similarJobs, setSimilarJobs] = useState([]);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Expired or closed vacancy");
  const [reportMsg, setReportMsg] = useState("");
  const [shareMsg, setShareMsg] = useState("");

  useEffect(() => {
    if (!job?.id) return;
    api.getSimilarJobs(job.id)
      .then(res => setSimilarJobs(res?.jobs || []))
      .catch(() => setSimilarJobs([]));
  }, [job?.id]);

  if (!job) return null;

  const handleShare = async () => {
    const shareText = `${job.role} at ${job.company} (${job.location}) — ${job.careerUrl}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${job.role} - ${job.company}`, text: shareText, url: job.careerUrl });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        setShareMsg("Job link copied to clipboard!");
        setTimeout(() => setShareMsg(""), 2500);
      }
    } catch {
      // ignore cancel
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    try {
      const res = await api.reportJob(job.id, reportReason);
      setReportMsg(res.message || "Reported for review.");
      setReportOpen(false);
    } catch (err) {
      setReportMsg(err.message);
    }
  };

  return (
    <div className="fade-in overlay-drawer" style={{ zIndex: 109 }} onClick={onClose}>
      <div className="overlay-drawer-card" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ background: "var(--header-bg)", padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, color: "#FFFFFF" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            {job.companyLogo ? (
              <img
                src={job.companyLogo}
                alt={job.company}
                style={{ width: 46, height: 46, borderRadius: 12, background: "#FFFFFF", objectFit: "contain", padding: 4, flexShrink: 0 }}
              />
            ) : (
              <div style={{ width: 46, height: 46, borderRadius: 12, background: "#FFFFFF", color: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 16, flexShrink: 0 }}>
                {job.initial || job.company.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div style={{ minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "rgba(255,255,255,0.9)" }}>{job.company}</span>
                <span style={{ fontSize: 10, fontWeight: 700, background: "rgba(255,255,255,0.18)", padding: "2px 8px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 3 }}>
                  <ShieldCheck size={11} /> {job.verificationStatus === "official_verified" ? "Official ATS" : "Verified Source"}
                </span>
              </div>
              <h2 style={{ fontSize: 17, fontWeight: 800, margin: "3px 0 0", lineHeight: 1.25 }}>{job.role}</h2>
            </div>
          </div>

          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.18)", border: "none", width: 32, height: 32, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}>
            <X size={16} color="#FFFFFF" />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: 18, display: "flex", flexDirection: "column", gap: 14 }}>
          {/* Key Metadata */}
          <div style={{ background: "#FFFFFF", border: "1px solid var(--border-color)", borderRadius: 14, padding: 14, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, fontSize: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--text-body)" }}>
              <MapPin size={14} color="var(--primary)" />
              <span>{job.location}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--text-body)" }}>
              <Briefcase size={14} color="var(--primary)" />
              <span>{job.jobType || "Full Time"} • {job.workMode || "On-site"}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--text-body)" }}>
              <Clock size={14} color="var(--primary)" />
              <span>Posted: {job.postedDate || "Recent"}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--text-main)", fontWeight: 700 }}>
              <Building2 size={14} color="var(--primary)" />
              <span>{job.salary || "Not disclosed"}</span>
            </div>
          </div>

          {/* Action Toolbar */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <button
              type="button"
              onClick={() => onToggleSave(job.id)}
              className="action-btn"
              style={{ border: "1px solid var(--border-color)", background: isSaved ? "var(--primary-light)" : "#FFFFFF", color: isSaved ? "var(--primary)" : "var(--text-main)", borderRadius: 999, padding: "7px 14px", fontSize: 12, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5 }}
            >
              <Bookmark size={13} fill={isSaved ? "var(--primary)" : "none"} /> {isSaved ? "Saved" : "Save Job"}
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="action-btn"
              style={{ border: "1px solid var(--border-color)", background: "#FFFFFF", color: "var(--text-main)", borderRadius: 999, padding: "7px 14px", fontSize: 12, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5 }}
            >
              <Share2 size={13} /> Share Job
            </button>
            <button
              type="button"
              onClick={() => setReportOpen(!reportOpen)}
              className="action-btn"
              style={{ border: "1px solid var(--border-color)", background: "#FFFFFF", color: "var(--red)", borderRadius: 999, padding: "7px 14px", fontSize: 12, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5 }}
            >
              <Flag size={13} /> Report
            </button>
            {shareMsg && <span style={{ fontSize: 11.5, color: "var(--green)", fontWeight: 700 }}>{shareMsg}</span>}
            {reportMsg && <span style={{ fontSize: 11.5, color: "var(--green)", fontWeight: 700 }}>{reportMsg}</span>}
          </div>

          {reportOpen && (
            <form onSubmit={handleReport} style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 12, padding: 12, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <select value={reportReason} onChange={(e) => setReportReason(e.target.value)} style={{ flex: 1, padding: "7px 10px", borderRadius: 8, border: "1px solid var(--border-color)", fontSize: 12 }}>
                <option value="Expired or closed vacancy">Expired or closed vacancy</option>
                <option value="Incorrect salary or location">Incorrect salary or location</option>
                <option value="Suspected spam or fee request">Suspected spam or fee request</option>
              </select>
              <button type="submit" className="action-btn" style={{ background: "var(--red)", color: "#FFFFFF", border: "none", borderRadius: 8, padding: "7px 14px", fontSize: 12, fontWeight: 700 }}>
                Submit Report
              </button>
            </form>
          )}

          {/* Description */}
          <div style={{ background: "#FFFFFF", border: "1px solid var(--border-color)", borderRadius: 16, padding: 16 }}>
            <h3 style={{ fontSize: 14, fontWeight: 800, color: "var(--text-main)", margin: "0 0 8px" }}>Job Description</h3>
            <p style={{ fontSize: 12.5, color: "var(--text-body)", lineHeight: 1.6, margin: 0 }}>
              {job.jd?.about || "See the official source posting for the complete job description."}
            </p>
            {job.qualifications && (
              <p style={{ fontSize: 12, color: "var(--text-body)", marginTop: 10 }}>
                <strong>Qualifications:</strong> {job.qualifications}
              </p>
            )}
          </div>

          {/* Required Skills */}
          {Array.isArray(job.jd?.skills) && job.jd.skills.length > 0 && (
            <div style={{ background: "#FFFFFF", border: "1px solid var(--border-color)", borderRadius: 16, padding: 16 }}>
              <h3 style={{ fontSize: 14, fontWeight: 800, color: "var(--text-main)", margin: "0 0 8px" }}>Required Skills</h3>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {job.jd.skills.map(skill => (
                  <span key={skill} style={{ fontSize: 11, fontWeight: 700, background: "var(--primary-light)", color: "var(--primary)", padding: "4px 10px", borderRadius: 999 }}>
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Source & Transparency */}
          <div style={{ background: "var(--bg-phone)", border: "1px solid var(--border-color)", borderRadius: 12, padding: 12, fontSize: 11.5, color: "var(--text-body)", display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 8 }}>
            <span><strong>Source Provider:</strong> {job.sourceProvider || job.sourceType || "Official Portal"}</span>
            <span><strong>Req ID:</strong> {job.requisitionId || `JS-${job.id}`}</span>
          </div>

          {/* Similar Jobs */}
          {similarJobs.length > 0 && (
            <div>
              <h3 style={{ fontSize: 13.5, fontWeight: 800, color: "var(--text-main)", margin: "0 0 8px" }}>Similar Live Openings</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                {similarJobs.map(sim => (
                  <button
                    key={sim.id}
                    type="button"
                    onClick={() => onSelectSimilar(sim)}
                    className="action-btn"
                    style={{ background: "#FFFFFF", border: "1px solid var(--border-color)", borderRadius: 12, padding: 12, textAlign: "left" }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--primary)" }}>{sim.company}</div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: "var(--text-main)", marginTop: 2 }}>{sim.role}</div>
                    <div style={{ fontSize: 10.5, color: "var(--text-faint)", marginTop: 2 }}>{sim.location}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div style={{ background: "#FFFFFF", padding: "14px 18px", borderTop: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 11, color: "var(--text-faint)", display: "flex", alignItems: "center", gap: 4 }}>
            <CheckCircle2 size={13} color="var(--primary)" /> Redirects to original employer page
          </span>
          <a
            href={job.careerUrl?.startsWith("http") ? job.careerUrl : `https://${job.careerUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onApply(job)}
            className="action-btn"
            style={{ background: "var(--primary)", color: "#FFFFFF", textDecoration: "none", borderRadius: 999, padding: "10px 20px", fontSize: 13, fontWeight: 800, display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            Apply on Official Site <ExternalLink size={14} />
          </a>
        </div>
      </div>
    </div>
  );
}
