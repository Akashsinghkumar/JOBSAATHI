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

export async function fetchJoobleJobs(config = {}, env = {}) {
  if (!env.JOOBLE_API_KEY) {
    return { skipped: true, reason: "JOOBLE_API_KEY not configured", jobs: [] };
  }
  const url = `https://jooble.org/api/${env.JOOBLE_API_KEY}`;
  const res = await fetchWithRetry(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      keywords: config.keywords || "software engineer",
      location: config.location || "India"
    })
  });
  if (!res.ok) throw new Error(`Jooble API failed (${res.status})`);
  const data = await res.json();
  const list = Array.isArray(data.jobs) ? data.jobs.slice(0, 20) : [];

  const jobs = list
    .filter(item => item.title && item.link)
    .map(item => {
      const company = item.company || "Employer";
      const location = item.location || "India";
      const cleanDesc = stripHtml(item.snippet || "").slice(0, 1400);
      const skills = extractSkills(`${item.title} ${cleanDesc}`);

      return {
        externalId: String(item.id || item.link),
        requisitionId: `JBL-${String(item.id || Math.abs(item.link.length * 997))}`,
        company,
        initial: company.slice(0, 2).toUpperCase(),
        companyLogo: "",
        accent: "#D97706",
        role: item.title.trim(),
        location,
        city: location,
        state: "",
        country: "India",
        category: inferCategory(item.title),
        jobType: inferJobType(item.title, item.type || ""),
        workMode: inferWorkMode(location),
        industry: "Technology",
        salary: item.salary || "Not disclosed",
        salaryMin: null,
        salaryMax: null,
        salaryCurrency: "INR",
        experience: "See listing",
        qualifications: "See official job description",
        careerUrl: item.link,
        sourceUrl: item.link,
        canonicalUrl: canonicalizeUrl(item.link),
        dedupeKey: buildDedupeKey(company, item.title, location),
        sourceProvider: "jooble",
        sourceType: "api_key",
        verificationStatus: "source_verified",
        postedDate: item.updated ? item.updated.slice(0, 10) : "Recent",
        expiryDate: "Open",
        applicationDeadline: "",
        tags: [{ label: "JOOBLE", bg: "#FEF3C7", color: "#B45309" }],
        jd: {
          about: cleanDesc || `Opening at ${company}.`,
          skills: skills.length ? skills : ["Software Development"],
          responsibilities: [],
          eligibility: "See official posting for complete eligibility."
        }
      };
    });

  return { skipped: false, jobs };
}
