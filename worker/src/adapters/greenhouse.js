import {
  extractSkills,
  canonicalizeUrl,
  buildDedupeKey,
  inferCategory,
  inferWorkMode,
  inferJobType,
  fetchWithRetry
} from "./utils.js";

const DEFAULT_BOARDS = [
  { board: "stripe", company: "Stripe" },
  { board: "gitlab", company: "GitLab" },
  { board: "cloudflare", company: "Cloudflare" }
];

export async function fetchGreenhouseJobs(config = {}) {
  const boards = Array.isArray(config.boards) && config.boards.length ? config.boards : DEFAULT_BOARDS;
  const allJobs = [];

  for (const entry of boards) {
    const feedUrl = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(entry.board)}/jobs`;
    try {
      const res = await fetchWithRetry(feedUrl, { headers: { Accept: "application/json" } });
      if (!res.ok) continue;
      const data = await res.json();
      const items = Array.isArray(data.jobs) ? data.jobs.slice(0, 8) : [];

      for (const item of items) {
        if (!item.title || !item.absolute_url) continue;
        const location = item.location?.name || "Global / Remote";
        const skills = extractSkills(item.title, []);
        const canonical = canonicalizeUrl(item.absolute_url);

        allJobs.push({
          externalId: String(item.id),
          requisitionId: `GH-${entry.board.toUpperCase()}-${item.id}`,
          company: entry.company,
          initial: entry.company.slice(0, 2).toUpperCase(),
          companyLogo: "",
          accent: "#0F9D58",
          role: item.title.trim(),
          location,
          city: location,
          state: "",
          country: "Global",
          category: inferCategory(item.title),
          jobType: inferJobType(item.title),
          workMode: inferWorkMode(location, /remote/i.test(location)),
          industry: "Technology",
          salary: "Employer listed",
          salaryMin: null,
          salaryMax: null,
          salaryCurrency: "USD",
          experience: /intern/i.test(item.title) ? "Internship" : /senior|staff|lead/i.test(item.title) ? "3+ yrs" : "0-2 yrs",
          qualifications: "See official company ATS listing",
          careerUrl: item.absolute_url,
          sourceUrl: feedUrl,
          canonicalUrl: canonical,
          dedupeKey: buildDedupeKey(entry.company, item.title, location),
          sourceProvider: "greenhouse",
          sourceType: "official_ats",
          verificationStatus: "official_verified",
          postedDate: item.updated_at ? item.updated_at.slice(0, 10) : "Recent",
          expiryDate: "Open",
          applicationDeadline: "",
          tags: [
            { label: "OFFICIAL ATS", bg: "#E6F7EE", color: "#0F9D58" }
          ],
          jd: {
            about: `Official opening on ${entry.company}'s Greenhouse career board.`,
            skills: skills.length ? skills : ["Software Engineering"],
            responsibilities: [],
            eligibility: "See official company ATS page for full requirements."
          }
        });
      }
    } catch {
      // Preserve other boards if one board temporarily fails
    }
  }

  return allJobs;
}
