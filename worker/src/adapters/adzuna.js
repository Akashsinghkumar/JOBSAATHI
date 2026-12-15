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

export async function fetchAdzunaJobs(config = {}, env = {}) {
  if (!env.ADZUNA_APP_ID || !env.ADZUNA_APP_KEY) {
    return { skipped: true, reason: "ADZUNA_APP_ID / ADZUNA_APP_KEY not configured", jobs: [] };
  }
  const country = config.country || "in";
  const query = encodeURIComponent(config.query || "software developer");
  const url = `https://api.adzuna.com/v1/api/jobs/${country}/search/1?app_id=${env.ADZUNA_APP_ID}&app_key=${env.ADZUNA_APP_KEY}&results_per_page=20&what=${query}`;

  const res = await fetchWithRetry(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Adzuna API failed (${res.status})`);
  const data = await res.json();
  const list = Array.isArray(data.results) ? data.results : [];

  const jobs = list
    .filter(item => item.title && item.redirect_url)
    .map(item => {
      const company = item.company?.display_name || "Employer";
      const location = item.location?.display_name || "India";
      const cleanDesc = stripHtml(item.description || "").slice(0, 1400);
      const skills = extractSkills(`${item.title} ${cleanDesc}`);
      const minSal = item.salary_min ? Math.round(item.salary_min) : null;
      const maxSal = item.salary_max ? Math.round(item.salary_max) : null;
      const salaryText = minSal && maxSal
        ? `₹${minSal.toLocaleString()} - ₹${maxSal.toLocaleString()}`
        : minSal
        ? `₹${minSal.toLocaleString()}+`
        : "Not disclosed";

      return {
        externalId: String(item.id),
        requisitionId: `ADZ-${item.id}`,
        company,
        initial: company.slice(0, 2).toUpperCase(),
        companyLogo: "",
        accent: "#1D4ED8",
        role: item.title.trim(),
        location,
        city: location,
        state: "",
        country: country.toUpperCase(),
        category: inferCategory(item.title, item.category?.label || ""),
        jobType: inferJobType(item.title, item.contract_time || ""),
        workMode: inferWorkMode(location),
        industry: item.category?.label || "Technology",
        salary: salaryText,
        salaryMin: minSal,
        salaryMax: maxSal,
        salaryCurrency: "INR",
        experience: /fresher|junior|entry|intern/i.test(item.title) ? "0-1 yrs" : "1-3 yrs",
        qualifications: "See official job description",
        careerUrl: item.redirect_url,
        sourceUrl: item.redirect_url,
        canonicalUrl: canonicalizeUrl(item.redirect_url),
        dedupeKey: buildDedupeKey(company, item.title, location),
        sourceProvider: "adzuna",
        sourceType: "api_key",
        verificationStatus: "source_verified",
        postedDate: item.created ? item.created.slice(0, 10) : "Recent",
        expiryDate: "Open",
        applicationDeadline: "",
        tags: [{ label: "ADZUNA INDIA", bg: "#EFF6FF", color: "#1D4ED8" }],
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
