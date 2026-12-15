import {
  stripHtml,
  extractSkills,
  canonicalizeUrl,
  buildDedupeKey,
  inferCategory,
  inferWorkMode,
  inferJobType,
  fetchWithRetry
} from "./utils.js";

export async function fetchRemotiveJobs(config = {}) {
  const url = config.url || "https://remotive.com/api/remote-jobs?limit=25";
  const res = await fetchWithRetry(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Remotive API failed (${res.status})`);
  const data = await res.json();
  const list = Array.isArray(data.jobs) ? data.jobs.slice(0, 25) : [];

  return list
    .filter(item => item.title && item.company_name && item.url)
    .map(item => {
      const cleanDesc = stripHtml(item.description || "").slice(0, 1400);
      const location = item.candidate_required_location || "Remote";
      const skills = extractSkills(`${item.title} ${cleanDesc}`, item.tags || []);
      const canonical = canonicalizeUrl(item.url);

      return {
        externalId: String(item.id),
        requisitionId: `REM-${item.id}`,
        company: item.company_name.trim(),
        initial: item.company_name.trim().slice(0, 2).toUpperCase(),
        companyLogo: item.company_logo || "",
        accent: "#00A5AB",
        role: item.title.trim(),
        location,
        city: "",
        state: "",
        country: location,
        category: inferCategory(item.title, item.category),
        jobType: inferJobType(item.title, item.job_type),
        workMode: inferWorkMode(location, true),
        industry: item.category || "Technology",
        salary: item.salary ? item.salary.trim() : "Not disclosed",
        salaryMin: null,
        salaryMax: null,
        salaryCurrency: "USD",
        experience: /senior|lead|staff|principal/i.test(item.title) ? "3+ yrs" : "0-2 yrs",
        qualifications: "See official job description",
        careerUrl: item.url,
        sourceUrl: item.url,
        canonicalUrl: canonical,
        dedupeKey: buildDedupeKey(item.company_name, item.title, location),
        sourceProvider: "remotive",
        sourceType: "public_api",
        verificationStatus: "source_verified",
        postedDate: item.publication_date ? item.publication_date.slice(0, 10) : "Recent",
        expiryDate: "Open",
        applicationDeadline: "",
        tags: [
          { label: "REMOTIVE", bg: "#E6F7F6", color: "#00A5AB" },
          { label: "REMOTE", bg: "#E0F2FE", color: "#0369A1" }
        ],
        jd: {
          about: cleanDesc || `Remote opening at ${item.company_name}.`,
          skills: skills.length ? skills : ["Software Engineering"],
          responsibilities: [],
          eligibility: "See official posting for full eligibility."
        }
      };
    });
}
