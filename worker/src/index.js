import { Hono } from "hono";
import { cors } from "hono/cors";
import { neon } from "@neondatabase/serverless";

const app = new Hono();

app.use("/api/*", cors({
  origin: "*",
  allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowHeaders: ["Content-Type", "Authorization"]
}));

function getSql(env) {
  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_URL secret is not configured.");
  }
  return neon(env.DATABASE_URL);
}

// ---------------------------------------------------------
// Web Crypto Helpers (Password Hashing + HMAC-SHA256 JWT)
// ---------------------------------------------------------
async function hashPassword(password) {
  const data = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function toBase64Url(input) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : new Uint8Array(input);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  return atob(padded);
}

async function signJwt(payload, secret = "jobsaathi-dev-secret") {
  const header = toBase64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = toBase64Url(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7 }));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${header}.${body}`));
  return `${header}.${body}.${toBase64Url(sig)}`;
}

async function verifyJwt(token, secret = "jobsaathi-dev-secret") {
  try {
    const [header, body, sig] = token.split(".");
    if (!header || !body || !sig) return null;
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const sigStr = fromBase64Url(sig);
    const sigBytes = new Uint8Array(sigStr.length);
    for (let i = 0; i < sigStr.length; i++) sigBytes[i] = sigStr.charCodeAt(i);
    const valid = await crypto.subtle.verify("HMAC", key, sigBytes, new TextEncoder().encode(`${header}.${body}`));
    if (!valid) return null;
    const payload = JSON.parse(fromBase64Url(body));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

async function getAuthUser(c) {
  const auth = c.req.header("Authorization");
  if (!auth || !auth.startsWith("Bearer ")) return null;
  return verifyJwt(auth.slice(7), c.env.JWT_SECRET || "jobsaathi-dev-secret");
}

// ---------------------------------------------------------
// 1. Health Check
// ---------------------------------------------------------
app.get("/api/health", async (c) => {
  try {
    const sql = getSql(c.env);
    const rows = await sql`SELECT NOW() AS server_time`;
    return c.json({ ok: true, database: "neon-postgres", serverTime: rows[0].server_time });
  } catch (err) {
    return c.json({ ok: false, error: err.message }, 500);
  }
});

// ---------------------------------------------------------
// 2. Authentication (Register & Login)
// ---------------------------------------------------------
app.post("/api/auth/register", async (c) => {
  try {
    const { name, email, phone = "", location = "India", password } = await c.req.json();
    if (!name || !email || !password) {
      return c.json({ error: "Name, email, and password are required." }, 400);
    }
    const sql = getSql(c.env);
    const passwordHash = await hashPassword(password);
    const defaultSkills = JSON.stringify(["Java", "SQL", "HTML", "CSS", "Javascript", "DSA", "Python"]);
    const rows = await sql`
      INSERT INTO users (name, email, phone, location, password_hash, skills)
      VALUES (${name.trim()}, ${email.trim().toLowerCase()}, ${phone.trim()}, ${location.trim() || "India"}, ${passwordHash}, ${defaultSkills}::jsonb)
      ON CONFLICT (email) DO NOTHING
      RETURNING id, name, email, phone, location, education, skills, projects, experience
    `;
    if (!rows.length) {
      return c.json({ error: "An account with this email already exists." }, 409);
    }
    const user = rows[0];
    const token = await signJwt({ sub: user.id, email: user.email }, c.env.JWT_SECRET || "jobsaathi-dev-secret");
    return c.json({ token, user }, 201);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post("/api/auth/login", async (c) => {
  try {
    const { email, password } = await c.req.json();
    if (!email || !password) {
      return c.json({ error: "Email/mobile and password are required." }, 400);
    }
    const identifier = email.trim().toLowerCase();
    const sql = getSql(c.env);
    const passwordHash = await hashPassword(password);
    const rows = await sql`
      SELECT id, name, email, phone, location, education, skills, projects, experience
      FROM users
      WHERE (LOWER(email) = ${identifier} OR phone = ${email.trim()}) AND password_hash = ${passwordHash}
      LIMIT 1
    `;
    if (!rows.length) {
      return c.json({ error: "Invalid email/mobile or password." }, 401);
    }
    const user = rows[0];
    const token = await signJwt({ sub: user.id, email: user.email }, c.env.JWT_SECRET || "jobsaathi-dev-secret");
    return c.json({ token, user });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// ---------------------------------------------------------
// 3. Profile Persistence
// ---------------------------------------------------------
app.get("/api/profile", async (c) => {
  const authUser = await getAuthUser(c);
  if (!authUser) return c.json({ error: "Unauthorized" }, 401);
  const sql = getSql(c.env);
  const rows = await sql`
    SELECT id, name, email, phone, location, education, skills, projects, experience
    FROM users WHERE id = ${authUser.sub} LIMIT 1
  `;
  return rows.length ? c.json({ user: rows[0] }) : c.json({ error: "User not found" }, 404);
});

app.put("/api/profile", async (c) => {
  const authUser = await getAuthUser(c);
  if (!authUser) return c.json({ error: "Unauthorized" }, 401);
  const body = await c.req.json();
  const sql = getSql(c.env);
  const rows = await sql`
    UPDATE users
    SET
      name = COALESCE(${body.name ?? null}, name),
      location = COALESCE(${body.location ?? null}, location),
      skills = COALESCE(${body.skills ? JSON.stringify(body.skills) : null}::jsonb, skills)
    WHERE id = ${authUser.sub}
    RETURNING id, name, email, phone, location, education, skills, projects, experience
  `;
  return c.json({ user: rows[0] });
});

// ---------------------------------------------------------
// 4. Jobs & Live Greenhouse ATS Sync
// ---------------------------------------------------------
app.get("/api/jobs", async (c) => {
  try {
    const sql = getSql(c.env);
    const rows = await sql`
      SELECT id, company, initial, accent, role, location, category, job_type AS "jobType",
             requisition_id AS "requisitionId", posted_date AS "postedDate", expiry_date AS "expiryDate",
             salary, experience, career_url AS "careerUrl", tags, jd, source_type AS "sourceType"
      FROM jobs
      WHERE is_active = TRUE
      ORDER BY id DESC
      LIMIT 100
    `;
    return c.json({ jobs: rows });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post("/api/ats/sync", async (c) => {
  try {
    const { board = "stripe", companyName = "Stripe" } = await c.req.json().catch(() => ({}));
    const feedUrl = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(board)}/jobs`;
    const res = await fetch(feedUrl, { headers: { Accept: "application/json" } });
    if (!res.ok) {
      return c.json({ error: `ATS feed returned ${res.status}` }, 502);
    }
    const data = await res.json();
    const incoming = (data.jobs || []).slice(0, 5);
    const sql = getSql(c.env);
    let syncedCount = 0;

    for (const item of incoming) {
      const reqId = `GH-${board.toUpperCase()}-${item.id}`;
      const loc = item.location?.name || "Remote / Global";
      const jdPayload = JSON.stringify({
        about: `Live opening synced from ${companyName} Greenhouse board.`,
        skills: ["Javascript", "SQL", "Python", "System Design"],
        responsibilities: ["Collaborate with engineering teams on production systems."],
        eligibility: "See official posting for complete eligibility."
      });
      const tagsPayload = JSON.stringify([{ label: "ATS LIVE SYNC", bg: "#E6F7F6", color: "#00A5AB" }]);
      await sql`
        INSERT INTO jobs (company, initial, accent, role, location, category, job_type, requisition_id, posted_date, expiry_date, salary, experience, career_url, tags, jd, source_type)
        VALUES (${companyName}, ${companyName.slice(0, 2).toUpperCase()}, '#00A5AB', ${item.title}, ${loc}, 'IT & Software Development', 'Full Time', ${reqId}, 'Synced Today', 'Open', 'Employer Listed', '0-3 yrs', ${item.absolute_url}, ${tagsPayload}::jsonb, ${jdPayload}::jsonb, 'greenhouse_api')
        ON CONFLICT (requisition_id) DO NOTHING
      `;
      syncedCount++;
    }

    await sql`
      INSERT INTO ats_sync_logs (source_name, portal_url, jobs_synced, status)
      VALUES (${`Greenhouse:${board}`}, ${feedUrl}, ${syncedCount}, 'success')
    `;

    return c.json({ ok: true, source: feedUrl, jobsSynced: syncedCount });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// ---------------------------------------------------------
// 5. Application Tracker CRUD
// ---------------------------------------------------------
app.get("/api/applications", async (c) => {
  const authUser = await getAuthUser(c);
  if (!authUser) return c.json({ error: "Unauthorized" }, 401);
  const sql = getSql(c.env);
  const rows = await sql`
    SELECT id, company, role, status, salary, link, notes, applied_date AS date
    FROM applications
    WHERE user_id = ${authUser.sub}
    ORDER BY id DESC
  `;
  return c.json({ applications: rows });
});

app.post("/api/applications", async (c) => {
  const authUser = await getAuthUser(c);
  if (!authUser) return c.json({ error: "Unauthorized" }, 401);
  const { company, role, status = "Applied", salary = "", link = "", notes = "", date = "Today" } = await c.req.json();
  const sql = getSql(c.env);
  const rows = await sql`
    INSERT INTO applications (user_id, company, role, status, salary, link, notes, applied_date)
    VALUES (${authUser.sub}, ${company}, ${role}, ${status}, ${salary}, ${link}, ${notes}, ${date})
    RETURNING id, company, role, status, salary, link, notes, applied_date AS date
  `;
  return c.json({ application: rows[0] }, 201);
});

app.patch("/api/applications/:id", async (c) => {
  const authUser = await getAuthUser(c);
  if (!authUser) return c.json({ error: "Unauthorized" }, 401);
  const id = Number(c.req.param("id"));
  const { status } = await c.req.json();
  const sql = getSql(c.env);
  const rows = await sql`
    UPDATE applications SET status = ${status}
    WHERE id = ${id} AND user_id = ${authUser.sub}
    RETURNING id, company, role, status, salary, link, notes, applied_date AS date
  `;
  return rows.length ? c.json({ application: rows[0] }) : c.json({ error: "Not found" }, 404);
});

// ---------------------------------------------------------
// 6. Judge0 Coding Compiler Proxy
// ---------------------------------------------------------
const LANGUAGE_IDS = {
  javascript: 63,
  python: 71,
  java: 62,
  cpp: 54
};

app.post("/api/code/run", async (c) => {
  try {
    const { language = "javascript", sourceCode, stdin = "" } = await c.req.json();
    const languageId = LANGUAGE_IDS[language] || 63;
    const judge0Base = c.env.JUDGE0_URL || "https://ce.judge0.com";
    const headers = { "Content-Type": "application/json" };
    if (c.env.JUDGE0_API_KEY) {
      headers["X-RapidAPI-Key"] = c.env.JUDGE0_API_KEY;
    }

    const res = await fetch(`${judge0Base}/submissions?base64_encoded=false&wait=true`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        language_id: languageId,
        source_code: sourceCode,
        stdin
      })
    });

    if (!res.ok) {
      const text = await res.text();
      return c.json({ error: `Judge0 error (${res.status}): ${text}` }, 502);
    }

    const result = await res.json();
    return c.json({
      status: result.status?.description || "Completed",
      stdout: result.stdout || "",
      stderr: result.stderr || result.compile_output || "",
      time: result.time || "0.00",
      memory: result.memory || 0
    });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// ---------------------------------------------------------
// 7. Saathi AI & Mock Interview LLM Endpoint
// ---------------------------------------------------------
app.post("/api/ai/chat", async (c) => {
  try {
    const { message, profileSummary = "" } = await c.req.json();
    if (!c.env.OPENAI_API_KEY) {
      return c.json({
        mode: "fallback",
        reply: `Saathi AI (Local Mode): Aapka sawal "${message}" receive hua. Live LLM responses ke liye Cloudflare Worker mein OPENAI_API_KEY secret set karein.`
      });
    }

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${c.env.OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: c.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are Saathi AI, a helpful bilingual (Hindi/English Hinglish) career assistant for JobSaathi. Never invent candidate experience. User profile: ${profileSummary}`
          },
          { role: "user", content: message }
        ],
        max_tokens: 350
      })
    });

    if (!res.ok) {
      return c.json({ error: `OpenAI API error (${res.status})` }, 502);
    }

    const data = await res.json();
    return c.json({
      mode: "openai",
      reply: data.choices?.[0]?.message?.content || "No response generated."
    });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// Serve static Vite SPA assets when deployed to Cloudflare Workers
app.all("*", (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.text("JobSaathi API Worker Running", 200);
});

export default app;
