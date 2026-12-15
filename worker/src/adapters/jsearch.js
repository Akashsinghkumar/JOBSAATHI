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

export async function fetchJSearchJobs(config = {}, env = {}) {
  if (!env.JSEARCH_API_KEY) {
    return { skipped: true, reason: "JSEARCH_API_KEY not configured", jobs: [] };
  }
  const query = encodeURIComponent(config.query || "software developer in India");
  const url = `https://jsearch.p.rapidapi.com/search?query=${query}&page=1&num_pages=1`;

  const res = await fetchWithRetry(url, {
    headers: {
      "X-RapidAPI-Key": env.JSEARCH_API_KEY,
      "X-RapidAPI-Host": "jsearch.p.rapidapi.com"
    }
  });
  if (!res.ok) throw new Error(`JSearch API failed (${res.status})`);
  const data = await res.json();
  const list = Array.isArray(data.data) ? data.data : [];

  const jobs = list
    .filter(item => item.job_title && item.employer_name && item.job_apply_link)
    .map(item => {
      const location = [item.job_city, item.job_state, item.job_country].filter(Boolean).join(", ") || "India";
      const cleanDesc = stripHtml(item.job_description || "").slice(0, 1400);
      const skills = extractSkills(`${item.job_title} ${cleanDesc}`, item.job_required_skills || []);

      return {
        externalId: String(item.job_id),
        requisitionId: `JSR-${String(item.job_id).slice(0, 48)}`,
        company: item.employer_name.trim(),
        initial: item.employer_name.trim().slice(0, 2).toUpperCase(),
        companyLogo: item.employer_logo || "",
        accent: "#0F766E",
        role: item.job_title.trim(),
        location,
        city: item.job_city || "",
        state: item.job_state || "",
        country: item.job_country || "IN",
        category: inferCategory(item.job_title),
        jobType: inferJobType(item.job_title, item.job_employment_type || ""),
        workMode: inferWorkMode(location, Boolean(item.job_is_remote)),
        industry: "Technology",
        salary: item.job_min_salary && item.job_max_salary
          ? `${item.job_salary_currency || "INR"} ${item.job_min_salary} - ${item.job_max_salary}`
          : "Not disclosed",
        salaryMin: item.job_min_salary || null,
        salaryMax: item.job_max_salary || null,
        salaryCurrency: item.job_salary_currency || "INR",
        experience: "See listing",
        qualifications: "See official job description",
        careerUrl: item.job_apply_link,
        sourceUrl: item.job_apply_link,
        canonicalUrl: canonicalizeUrl(item.job_apply_link),
        dedupeKey: buildDedupeKey(item.employer_name, item.job_title, location),
        sourceProvider: "jsearch",
        sourceType: "api_key",
        verificationStatus: "source_verified",
        postedDate: item.job_posted_at_datetime_utc ? item.job_posted_at_datetime_utc.slice(0, 10) : "Recent",
        expiryDate: item.job_offer_expiration_datetime_utc ? item.job_offer_expiration_datetime_utc.slice(0, 10) : "Open",
        applicationDeadline: "",
        tags: [{ label: "JSEARCH", bg: "#E6F7F6", color: "#00A5AB" }],
        jd: {
          about: cleanDesc || `Opening at ${item.employer_name}.`,
          skills: skills.length ? skills : ["Software Development"],
          responsibilities: [],
          eligibility: "See official posting for complete eligibility."
        }
      };
    });

  return { skipped: false, jobs };
}
