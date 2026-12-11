import React, { useState } from "react";
import { Building2, ExternalLink, Search, ShieldCheck, AlertCircle } from "lucide-react";
import { OFFICIAL_COMPANIES } from "../data/officialCompanies";

export default function OfficialCareersView() {
  const [companySearch, setCompanySearch] = useState("");

  const filtered = OFFICIAL_COMPANIES.filter(c => {
    if (!companySearch.trim()) return true;
    const q = companySearch.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.fullName.toLowerCase().includes(q) ||
      c.focus.toLowerCase().includes(q) ||
      c.locations.toLowerCase().includes(q)
    );
  });

  return (
    <div className="section-pad">
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 12 }}>
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 800, color: "var(--text-main)", margin: 0, fontFamily: "var(--font-heading)" }}>
            Official Company Careers
          </h2>
          <p style={{ fontSize: 11.5, color: "var(--text-faint)", margin: "2px 0 0" }}>
            Direct links to verified company career portals — no third-party redirects.
          </p>
        </div>
        <span style={{ fontSize: 10.5, fontWeight: 700, background: "var(--green-bg)", color: "var(--green)", padding: "4px 10px", borderRadius: 999, display: "inline-flex", alignItems: "center", gap: 4 }}>
          <ShieldCheck size={13} /> Official Portals Only
        </span>
      </div>

      {/* Compliance & Anti-Fraud Banner */}
      <div style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 12, padding: "10px 12px", marginBottom: 14, display: "flex", alignItems: "flex-start", gap: 8 }}>
        <AlertCircle size={15} color="#B45309" style={{ flexShrink: 0, marginTop: 1 }} />
        <p style={{ fontSize: 11, color: "#78350F", margin: 0, lineHeight: 1.4 }}>
          <strong>Job Fraud Notice:</strong> Official companies (TCS, Wipro, Infosys, Capgemini, etc.) do not charge fees for interviews or job offers. Always submit applications on their official career portal.
        </p>
      </div>

      {/* Search Official Companies */}
      <div style={{ background: "#FFFFFF", border: "1px solid var(--border-color)", borderRadius: 12, padding: "9px 12px", display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
        <Search size={15} color="var(--text-faint)" />
        <input
          type="text"
          placeholder="Search TCS, Wipro, Infosys, Microsoft, Google..."
          value={companySearch}
          onChange={(e) => setCompanySearch(e.target.value)}
          style={{ border: "none", outline: "none", fontSize: 12.5, width: "100%", color: "var(--text-main)", background: "transparent" }}
        />
      </div>

      <div className="jobs-grid">
        {filtered.map(company => (
          <div
            key={company.id}
            className="glass-card"
            style={{ background: "#FFFFFF", borderRadius: 16, padding: 14, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 10 }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: "var(--primary-light)", border: "1px solid #D5EEEC", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: company.initial.length > 2 ? 12 : 16, color: "var(--primary)", flexShrink: 0 }}>
                {company.initial}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 800, color: "var(--text-main)", margin: 0 }}>{company.name}</h3>
                  <span style={{ fontSize: 10, fontWeight: 600, color: "var(--text-faint)" }}>{company.portalName}</span>
                </div>
                <p style={{ fontSize: 11.5, color: "var(--text-body)", margin: "2px 0 4px" }}>{company.fullName}</p>
                <p style={{ fontSize: 11, color: "var(--text-faint)", margin: 0, lineHeight: 1.35 }}>{company.focus}</p>
              </div>
            </div>

            <div style={{ fontSize: 10.5, color: "var(--text-body)", background: "var(--bg-phone)", padding: "7px 10px", borderRadius: 8 }}>
              <Building2 size={11} style={{ verticalAlign: "middle", marginRight: 4, color: "var(--primary)" }} />
              {company.locations}
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, paddingTop: 6, borderTop: "1px solid var(--border-color)" }}>
              <span style={{ fontSize: 10, color: "var(--text-faint)", flex: 1, lineHeight: 1.3 }}>
                {company.note}
              </span>
              <a
                href={company.careerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="action-btn"
                style={{ background: "var(--primary)", color: "#FFFFFF", textDecoration: "none", borderRadius: 999, padding: "7px 14px", fontSize: 11, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5, flexShrink: 0 }}
              >
                Visit Portal <ExternalLink size={11} />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
