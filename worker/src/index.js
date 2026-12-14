import { Hono } from "hono";
import { cors } from "hono/cors";
import { neon } from "@neondatabase/serverless";
import { WorkerMailer } from "worker-mailer";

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

async function sendEmail(env, { to, subject, text, html }) {
  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
    try {
      const port = Number(env.SMTP_PORT || 465);
      await WorkerMailer.send(
        {
          host: env.SMTP_HOST,
          port,
          secure: port === 465,
          startTls: port === 587,
          credentials: {
            username: env.SMTP_USER,
            password: env.SMTP_PASS
          },
          authType: ["plain", "login"]
        },
        {
          from: { name: "JobSaathi", email: env.SMTP_FROM || env.SMTP_USER },
          to,
          subject,
          text,
          html
        }
      );
      return true;
    } catch {
      return false;
    }
  }

  if (env.RESEND_API_KEY) {
    const mailRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.RESEND_API_KEY}`
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM || "JobSaathi <onboarding@resend.dev>",
        to: [to],
        subject,
        text
      })
    }).catch(() => null);
    return Boolean(mailRes && mailRes.ok);
  }

  return false;
}

// ---------------------------------------------------------
// Web Crypto Helpers (Salted PBKDF2-SHA256 + HMAC-SHA256 JWT)
// ---------------------------------------------------------
function toHex(bytes) {
  return Array.from(new Uint8Array(bytes)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derived = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
    keyMaterial,
    256
  );
  return `${toHex(salt)}:${toHex(derived)}`;
}

async function verifyPassword(password, storedHash) {
  if (!storedHash) return false;
  if (!storedHash.includes(":")) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
    return toHex(digest) === storedHash;
  }
  const [saltHex, hashHex] = storedHash.split(":");
  const salt = fromHex(saltHex);
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derived = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
    keyMaterial,
    256
  );
  return toHex(derived) === hashHex;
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
    if (String(password).length < 6) {
      return c.json({ error: "Password must be at least 6 characters." }, 400);
    }
    const sql = getSql(c.env);
    const passwordHash = await hashPassword(password);
    const defaultSkills = JSON.stringify(["Java", "SQL", "HTML", "CSS", "Javascript", "DSA", "Python"]);
    const defaultEducation = JSON.stringify({
      degree: "B.Tech / Graduate",
      school: "Update your college in Settings",
      year: "2026 Batch",
      score: "8.0 CGPA"
    });
    const rows = await sql`
      INSERT INTO users (name, email, phone, location, password_hash, education, skills)
      VALUES (${name.trim()}, ${email.trim().toLowerCase()}, ${phone.trim()}, ${location.trim() || "India"}, ${passwordHash}, ${defaultEducation}::jsonb, ${defaultSkills}::jsonb)
      ON CONFLICT (email) DO NOTHING
      RETURNING id, name, email, phone, location, education, skills, projects, experience, resume_key AS "resumeKey", resume_name AS "resumeName", email_verified AS "emailVerified"
    `;
    if (!rows.length) {
      return c.json({ error: "An account with this email already exists." }, 409);
    }
    const user = rows[0];
    const code = String(Math.floor(100000 + Math.random() * 900000));
    await sql`
      INSERT INTO email_verifications (user_id, code, expires_at)
      VALUES (${user.id}, ${code}, NOW() + INTERVAL '15 minutes')
    `;

    const emailSent = await sendEmail(c.env, {
      to: user.email,
      subject: "Verify your JobSaathi Email",
      text: `Your JobSaathi email verification code is: ${code} (valid for 15 minutes).`,
      html: `<div style="font-family:sans-serif;padding:16px"><h2>Welcome to JobSaathi!</h2><p>Your 6-digit email verification code is:</p><h1 style="color:#00A5AB;letter-spacing:4px">${code}</h1><p>This code is valid for 15 minutes.</p></div>`
    });

    const token = await signJwt({ sub: user.id, email: user.email }, c.env.JWT_SECRET || "jobsaathi-dev-secret");
    return c.json({
      token,
      user,
      requiresVerification: true,
      emailSent,
      ...(emailSent ? {} : { devVerificationCode: code })
    }, 201);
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
    const rows = await sql`
      SELECT id, name, email, phone, location, education, skills, projects, experience, resume_key AS "resumeKey", resume_name AS "resumeName", email_verified AS "emailVerified", password_hash
      FROM users
      WHERE LOWER(email) = ${identifier} OR phone = ${email.trim()}
      LIMIT 1
    `;
    if (!rows.length) {
      return c.json({ error: "Invalid email/mobile or password." }, 401);
    }
    const { password_hash, ...user } = rows[0];
    const ok = await verifyPassword(password, password_hash);
    if (!ok) {
      return c.json({ error: "Invalid email/mobile or password." }, 401);
    }
    const token = await signJwt({ sub: user.id, email: user.email }, c.env.JWT_SECRET || "jobsaathi-dev-secret");
    return c.json({ token, user });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.get("/api/auth/me", async (c) => {
  const authUser = await getAuthUser(c);
  if (!authUser) return c.json({ error: "Unauthorized" }, 401);
  const sql = getSql(c.env);
  const users = await sql`
    SELECT id, name, email, phone, location, education, skills, projects, experience, resume_key AS "resumeKey", resume_name AS "resumeName", email_verified AS "emailVerified"
    FROM users WHERE id = ${authUser.sub} LIMIT 1
  `;
  if (!users.length) return c.json({ error: "User not found" }, 404);
  const apps = await sql`
    SELECT id, company, role, status, salary, link, notes, applied_date AS date
    FROM applications WHERE user_id = ${authUser.sub} ORDER BY id DESC
  `;
  const saved = await sql`
    SELECT job_id FROM saved_jobs WHERE user_id = ${authUser.sub}
  `;
  return c.json({
    user: users[0],
    applications: apps,
    savedJobIds: saved.map(r => r.job_id)
  });
});

app.post("/api/auth/verify-email", async (c) => {
  try {
    const { email, code } = await c.req.json();
    if (!email || !code) {
      return c.json({ error: "Email and 6-digit verification code are required." }, 400);
    }
    const sql = getSql(c.env);
    const rows = await sql`
      SELECT ev.id, ev.user_id
      FROM email_verifications ev
      JOIN users u ON u.id = ev.user_id
      WHERE LOWER(u.email) = ${email.trim().toLowerCase()}
        AND ev.code = ${String(code).trim()}
        AND ev.used = FALSE
        AND ev.expires_at > NOW()
      ORDER BY ev.id DESC
      LIMIT 1
    `;
    if (!rows.length) {
      return c.json({ error: "Invalid or expired verification code." }, 400);
    }
    await sql`UPDATE users SET email_verified = TRUE WHERE id = ${rows[0].user_id}`;
    await sql`UPDATE email_verifications SET used = TRUE WHERE id = ${rows[0].id}`;
    return c.json({ ok: true, emailVerified: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post("/api/auth/resend-verification", async (c) => {
  try {
    const { email } = await c.req.json();
    if (!email) return c.json({ error: "Email is required." }, 400);
    const sql = getSql(c.env);
    const users = await sql`SELECT id, email FROM users WHERE LOWER(email) = ${email.trim().toLowerCase()} LIMIT 1`;
    if (!users.length) return c.json({ error: "Account not found." }, 404);
    const code = String(Math.floor(100000 + Math.random() * 900000));
    await sql`
      INSERT INTO email_verifications (user_id, code, expires_at)
      VALUES (${users[0].id}, ${code}, NOW() + INTERVAL '15 minutes')
    `;
    const emailSent = await sendEmail(c.env, {
      to: users[0].email,
      subject: "Verify your JobSaathi Email",
      text: `Your JobSaathi email verification code is: ${code} (valid for 15 minutes).`,
      html: `<div style="font-family:sans-serif;padding:16px"><h2>JobSaathi Email Verification</h2><p>Your 6-digit verification code is:</p><h1 style="color:#00A5AB;letter-spacing:4px">${code}</h1><p>Valid for 15 minutes.</p></div>`
    });
    return c.json({
      ok: true,
      emailSent,
      ...(emailSent ? {} : { devVerificationCode: code })
    });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post("/api/auth/forgot-password", async (c) => {
  try {
    const { email } = await c.req.json();
    if (!email) return c.json({ error: "Email is required." }, 400);
    const sql = getSql(c.env);
    const users = await sql`SELECT id, email FROM users WHERE LOWER(email) = ${email.trim().toLowerCase()} LIMIT 1`;
    if (!users.length) {
      return c.json({ error: "No account found with that email." }, 404);
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    await sql`
      INSERT INTO password_resets (user_id, reset_code, expires_at)
      VALUES (${users[0].id}, ${code}, NOW() + INTERVAL '15 minutes')
    `;

    const emailSent = await sendEmail(c.env, {
      to: users[0].email,
      subject: "JobSaathi Password Reset Code",
      text: `Your JobSaathi password reset code is: ${code} (valid for 15 minutes).`,
      html: `<div style="font-family:sans-serif;padding:16px"><h2>JobSaathi Password Reset</h2><p>Your 6-digit password reset code is:</p><h1 style="color:#00A5AB;letter-spacing:4px">${code}</h1><p>Valid for 15 minutes.</p></div>`
    });

    if (emailSent) {
      return c.json({ ok: true, message: "Reset code sent to your email." });
    }

    return c.json({
      ok: true,
      message: "Reset code generated (valid for 15 minutes). Configure SMTP secrets to send via email.",
      devResetCode: code
    });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post("/api/auth/reset-password", async (c) => {
  try {
    const { email, resetCode, newPassword } = await c.req.json();
    if (!email || !resetCode || !newPassword || String(newPassword).length < 6) {
      return c.json({ error: "Valid email, 6-digit reset code, and 6+ char password required." }, 400);
    }
    const sql = getSql(c.env);
    const rows = await sql`
      SELECT pr.id, pr.user_id
      FROM password_resets pr
      JOIN users u ON u.id = pr.user_id
      WHERE LOWER(u.email) = ${email.trim().toLowerCase()}
        AND pr.reset_code = ${String(resetCode).trim()}
        AND pr.used = FALSE
        AND pr.expires_at > NOW()
      ORDER BY pr.id DESC
      LIMIT 1
    `;
    if (!rows.length) {
      return c.json({ error: "Invalid or expired reset code." }, 400);
    }
    const newHash = await hashPassword(newPassword);
    await sql`UPDATE users SET password_hash = ${newHash} WHERE id = ${rows[0].user_id}`;
    await sql`UPDATE password_resets SET used = TRUE WHERE id = ${rows[0].id}`;
    return c.json({ ok: true, message: "Password updated. You can now log in." });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post("/api/auth/change-password", async (c) => {
  const authUser = await getAuthUser(c);
  if (!authUser) return c.json({ error: "Unauthorized" }, 401);
  const { currentPassword, newPassword } = await c.req.json();
  if (!currentPassword || !newPassword || String(newPassword).length < 6) {
    return c.json({ error: "Current password and 6+ char new password required." }, 400);
  }
  const sql = getSql(c.env);
  const users = await sql`SELECT id, password_hash FROM users WHERE id = ${authUser.sub} LIMIT 1`;
  if (!users.length) return c.json({ error: "User not found" }, 404);
  const valid = await verifyPassword(currentPassword, users[0].password_hash);
  if (!valid) return c.json({ error: "Current password is incorrect." }, 401);
  const newHash = await hashPassword(newPassword);
  await sql`UPDATE users SET password_hash = ${newHash} WHERE id = ${authUser.sub}`;
  return c.json({ ok: true });
});

// ---------------------------------------------------------
// 3. Profile Persistence
// ---------------------------------------------------------
app.get("/api/profile", async (c) => {
  const authUser = await getAuthUser(c);
  if (!authUser) return c.json({ error: "Unauthorized" }, 401);
  const sql = getSql(c.env);
  const rows = await sql`
    SELECT id, name, email, phone, location, education, skills, projects, experience, resume_key AS "resumeKey", resume_name AS "resumeName", email_verified AS "emailVerified"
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
      phone = COALESCE(${body.phone ?? null}, phone),
      location = COALESCE(${body.location ?? null}, location),
      education = COALESCE(${body.education ? JSON.stringify(body.education) : null}::jsonb, education),
      skills = COALESCE(${body.skills ? JSON.stringify(body.skills) : null}::jsonb, skills)
    WHERE id = ${authUser.sub}
    RETURNING id, name, email, phone, location, education, skills, projects, experience
  `;
  return c.json({ user: rows[0] });
});

app.post("/api/saved-jobs/:jobId", async (c) => {
  const authUser = await getAuthUser(c);
  if (!authUser) return c.json({ error: "Unauthorized" }, 401);
  const jobId = Number(c.req.param("jobId"));
  const sql = getSql(c.env);
  const existing = await sql`SELECT 1 FROM saved_jobs WHERE user_id = ${authUser.sub} AND job_id = ${jobId}`;
  if (existing.length) {
    await sql`DELETE FROM saved_jobs WHERE user_id = ${authUser.sub} AND job_id = ${jobId}`;
    return c.json({ saved: false });
  }
  await sql`INSERT INTO saved_jobs (user_id, job_id) VALUES (${authUser.sub}, ${jobId}) ON CONFLICT DO NOTHING`;
  return c.json({ saved: true });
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

// ---------------------------------------------------------
// 8. Cloudflare R2 Resume Storage (Upload, Download, Delete)
// ---------------------------------------------------------
app.post("/api/resume/upload", async (c) => {
  const authUser = await getAuthUser(c);
  if (!authUser) return c.json({ error: "Please log in to upload your resume to Cloudflare R2." }, 401);
  if (!c.env.RESUMES_BUCKET) {
    return c.json({ error: "R2 bucket (RESUMES_BUCKET) is not bound yet." }, 503);
  }
  try {
    const formData = await c.req.formData();
    const file = formData.get("file");
    if (!file || typeof file === "string") {
      return c.json({ error: "No file uploaded." }, 400);
    }
    if (file.size > 5 * 1024 * 1024) {
      return c.json({ error: "File size must be 5 MB or less." }, 400);
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const key = `resumes/user-${authUser.sub}/${Date.now()}-${safeName}`;
    const sql = getSql(c.env);

    // Delete previous resume from R2 if one exists
    const prev = await sql`SELECT resume_key FROM users WHERE id = ${authUser.sub} LIMIT 1`;
    if (prev.length && prev[0].resume_key) {
      await c.env.RESUMES_BUCKET.delete(prev[0].resume_key).catch(() => {});
    }

    await c.env.RESUMES_BUCKET.put(key, await file.arrayBuffer(), {
      httpMetadata: { contentType: file.type || "application/pdf" }
    });

    await sql`
      UPDATE users SET resume_key = ${key}, resume_name = ${file.name}
      WHERE id = ${authUser.sub}
    `;

    return c.json({ ok: true, resumeKey: key, resumeName: file.name }, 201);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.get("/api/resume/download", async (c) => {
  const authUser = await getAuthUser(c);
  if (!authUser) return c.json({ error: "Unauthorized" }, 401);
  if (!c.env.RESUMES_BUCKET) {
    return c.json({ error: "R2 bucket is not bound." }, 503);
  }
  const sql = getSql(c.env);
  const rows = await sql`SELECT resume_key, resume_name FROM users WHERE id = ${authUser.sub} LIMIT 1`;
  if (!rows.length || !rows[0].resume_key) {
    return c.json({ error: "No resume uploaded yet." }, 404);
  }
  const object = await c.env.RESUMES_BUCKET.get(rows[0].resume_key);
  if (!object) {
    return c.json({ error: "Resume file not found in R2." }, 404);
  }
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("Content-Disposition", `inline; filename="${rows[0].resume_name || "resume.pdf"}"`);
  return new Response(object.body, { headers });
});

app.delete("/api/resume", async (c) => {
  const authUser = await getAuthUser(c);
  if (!authUser) return c.json({ error: "Unauthorized" }, 401);
  const sql = getSql(c.env);
  const rows = await sql`SELECT resume_key FROM users WHERE id = ${authUser.sub} LIMIT 1`;
  if (rows.length && rows[0].resume_key && c.env.RESUMES_BUCKET) {
    await c.env.RESUMES_BUCKET.delete(rows[0].resume_key).catch(() => {});
  }
  await sql`UPDATE users SET resume_key = '', resume_name = '' WHERE id = ${authUser.sub}`;
  return c.json({ ok: true });
});

// Serve static Vite SPA assets when deployed to Cloudflare Workers
app.all("*", (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.text("JobSaathi API Worker Running", 200);
});

export default app;
