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

export async function fetchArbeitnowJobs(config = {}) {
  const url = config.url || "https://www.arbeitnow.com/api/job-board-api";
  const res = await fetchWithRetry(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Arbeitnow API failed (${res.status})`);
  const data = await res.json();
  const list = Array.isArray(data.data) ? data.data.slice(0, 25) : [];

  return list
    .filter(item => item.title && item.company_name && item.url)
    .map(item => {
      const cleanDesc = stripHtml(item.description || "").slice(0, 1400);
      const location = item.location || (item.remote ? "Remote" : "Europe / Remote");
      const skills = extractSkills(`${item.title} ${cleanDesc}`, item.tags || []);
      const canonical = canonicalizeUrl(item.url);
      const posted = item.created_at
        ? new Date(item.created_at * 1000).toISOString().slice(0, 10)
        : "Recent";

      return {
        externalId: String(item.slug),
        requisitionId: `ARB-${String(item.slug).slice(0, 60)}`,
        company: item.company_name.trim(),
        initial: item.company_name.trim().slice(0, 2).toUpperCase(),
        companyLogo: "",
        accent: "#0284C7",
        role: item.title.trim(),
        location,
        city: location,
        state: "",
        country: "International",
        category: inferCategory(item.title, (item.tags || []).join(" ")),
        jobType: inferJobType(item.title, (item.job_types || []).join(" ")),
        workMode: inferWorkMode(location, Boolean(item.remote)),
        industry: "Technology",
        salary: "Not disclosed",
        salaryMin: null,
        salaryMax: null,
        salaryCurrency: "EUR",
        experience: /senior|lead/i.test(item.title) ? "3+ yrs" : "0-2 yrs",
        qualifications: "See official job description",
        careerUrl: item.url,
        sourceUrl: item.url,
        canonicalUrl: canonical,
        dedupeKey: buildDedupeKey(item.company_name, item.title, location),
        sourceProvider: "arbeitnow",
        sourceType: "public_api",
        verificationStatus: "source_verified",
        postedDate: posted,
        expiryDate: "Open",
        applicationDeadline: "",
        tags: [
          { label: "ARBEITNOW", bg: "#E0F2FE", color: "#0369A1" },
          ...(item.remote ? [{ label: "REMOTE", bg: "#E6F7F6", color: "#00A5AB" }] : [])
        ],
        jd: {
          about: cleanDesc || `Opening at ${item.company_name}.`,
          skills: skills.length ? skills : ["Software Development"],
          responsibilities: [],
          eligibility: "See official posting for full eligibility."
        }
      };
    });
}
