const KNOWN_SKILLS = [
  "JavaScript", "TypeScript", "React", "Node.js", "Python", "Java", "SQL",
  "PostgreSQL", "MySQL", "AWS", "Docker", "Kubernetes", "HTML", "CSS",
  "Go", "C++", "C#", "Git", "REST", "GraphQL", "Linux", "Cloud", "DSA",
  "Machine Learning", "TensorFlow", "Power BI", "Excel", "Spring Boot", "Next.js"
];

export function stripHtml(html = "") {
  return String(html)
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractSkills(text = "", explicitTags = []) {
  const found = new Set();
  for (const tag of explicitTags) {
    if (tag && typeof tag === "string" && tag.length <= 28) {
      found.add(tag.trim());
    }
  }
  const lower = text.toLowerCase();
  for (const skill of KNOWN_SKILLS) {
    if (lower.includes(skill.toLowerCase())) {
      found.add(skill);
    }
  }
  return Array.from(found).slice(0, 8);
}

export function canonicalizeUrl(rawUrl = "") {
  try {
    const u = new URL(rawUrl);
    u.search = "";
    u.hash = "";
    return u.toString().replace(/\/$/, "");
  } catch {
    return String(rawUrl).trim();
  }
}

export function buildDedupeKey(company = "", title = "", location = "") {
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return `${norm(company)}|${norm(title)}|${norm(location)}`;
}

export function inferCategory(title = "", rawCategory = "") {
  const t = `${title} ${rawCategory}`.toLowerCase();
  if (/data|ml|ai|machine learning|analytics|scientist/.test(t)) return "AI, ML & Data Science";
  if (/security|cloud|devops|sre|infra|aws|kubernetes/.test(t)) return "Cybersecurity & Cloud";
  if (/marketing|seo|growth|content/.test(t)) return "Digital Marketing & SEO";
  if (/finance|account|bank|audit/.test(t)) return "Banking & Finance";
  return "IT & Software Development";
}

export function inferWorkMode(location = "", isRemote = false) {
  const l = location.toLowerCase();
  if (isRemote || /remote|anywhere|work from home|wfh/.test(l)) return "Remote";
  if (/hybrid/.test(l)) return "Hybrid";
  return "On-site";
}

export function inferJobType(title = "", rawType = "") {
  const t = `${title} ${rawType}`.toLowerCase();
  if (/intern/.test(t)) return "Internship";
  if (/part[- ]?time|freelance/.test(t)) return "Part Time";
  if (/contract/.test(t)) return "Contract";
  return "Full Time";
}

export async function fetchWithRetry(url, options = {}, retries = 2, timeoutMs = 10000) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timer);
      if (res.status === 429 || res.status >= 500) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (attempt < retries) {
        await new Promise(r => setTimeout(r, 400 * Math.pow(2, attempt)));
      }
    }
  }
  throw lastError;
}
