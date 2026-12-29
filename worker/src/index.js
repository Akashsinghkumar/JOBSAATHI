import { Hono } from "hono";
import { cors } from "hono/cors";
import { neon } from "@neondatabase/serverless";
import { WorkerMailer } from "worker-mailer";
import { runJobSync } from "./sync.js";
import { redisGetJson, redisSetJson, redisDel, redisRateLimit } from "./redis.js";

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
    const defaultSkills = JSON.stringify([]);
    const defaultEducation = JSON.stringify({});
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
      SELECT id, name, email, phone, location, avatar, education, skills, projects, experience, resume_key AS "resumeKey", resume_name AS "resumeName", email_verified AS "emailVerified", password_hash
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
    SELECT id, name, email, phone, location, avatar, education, skills, projects, experience, resume_key AS "resumeKey", resume_name AS "resumeName", email_verified AS "emailVerified"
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
    const rl = await redisRateLimit(c.env, `rl:forgot:${email.trim().toLowerCase()}`, 5, 300);
    if (!rl.allowed) {
      return c.json({ error: "Too many OTP requests. Please wait a few minutes." }, 429);
    }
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

// Google OAuth 2.0 Direct Login
app.get("/api/auth/google", (c) => {
  const origin = new URL(c.req.url).origin;
  const googleClientId = c.env.GOOGLE_CLIENT_ID || c.env.GOOGAL_CLIENT_ID;
  if (!googleClientId) {
    return c.redirect(`${origin}/?authError=${encodeURIComponent("Google OAuth is not configured yet (set GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET).")}`);
  }
  const redirectUri = `${origin}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: googleClientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "online",
    prompt: "select_account"
  });
  return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

app.get("/api/auth/google/callback", async (c) => {
  const origin = new URL(c.req.url).origin;
  try {
    const code = c.req.query("code");
    const errParam = c.req.query("error");
    if (errParam || !code) {
      return c.redirect(`${origin}/?authError=${encodeURIComponent(errParam || "Google sign-in was cancelled.")}`);
    }
    const googleClientId = c.env.GOOGLE_CLIENT_ID || c.env.GOOGAL_CLIENT_ID;
    const googleClientSecret = c.env.GOOGLE_CLIENT_SECRET || c.env.GOOGAL_CLIENT_SECRET;
    if (!googleClientId || !googleClientSecret) {
      return c.redirect(`${origin}/?authError=${encodeURIComponent("Google OAuth secrets are not configured.")}`);
    }

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: googleClientId,
        client_secret: googleClientSecret,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code"
      })
    });
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return c.redirect(`${origin}/?authError=${encodeURIComponent("Google token exchange failed.")}`);
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });
    const profile = await userRes.json();
    if (!profile?.email) {
      return c.redirect(`${origin}/?authError=${encodeURIComponent("Could not retrieve Google email.")}`);
    }

    const sql = getSql(c.env);
    const email = profile.email.trim().toLowerCase();
    const name = (profile.name || email.split("@")[0]).trim();
    const picture = profile.picture || "";
    const placeholderHash = await hashPassword(`google-oauth-${crypto.randomUUID()}`);

    const rows = await sql`
      INSERT INTO users (name, email, phone, location, avatar, password_hash, education, skills, email_verified)
      VALUES (${name}, ${email}, '', 'India', ${picture}, ${placeholderHash}, '{}'::jsonb, '[]'::jsonb, TRUE)
      ON CONFLICT (email) DO UPDATE SET
        name = COALESCE(NULLIF(users.name, ''), EXCLUDED.name),
        avatar = COALESCE(NULLIF(users.avatar, ''), EXCLUDED.avatar),
        email_verified = TRUE
      RETURNING id, email
    `;
    const jwt = await signJwt({ sub: rows[0].id, email: rows[0].email }, c.env.JWT_SECRET || "jobsaathi-dev-secret");
    return c.redirect(`${origin}/?oauthToken=${encodeURIComponent(jwt)}`);
  } catch (err) {
    return c.redirect(`${origin}/?authError=${encodeURIComponent(err.message || "Google sign-in failed.")}`);
  }
});

// Phone Number OTP via OpenWA (WhatsApp)
function normalizePhoneDigits(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

async function sendMobileOtp(env, phoneDigits, code) {
  // 1. OpenWA (WhatsApp OTP)
  if (env.OPENWA_API_URL) {
    try {
      const endpoint = env.OPENWA_API_URL.replace(/\/$/, "");
      const targetUrl = endpoint.endsWith("/sendText") ? endpoint : `${endpoint}/sendText`;
      const headers = { "Content-Type": "application/json" };
      if (env.OPENWA_API_KEY) {
        headers["api_key"] = env.OPENWA_API_KEY;
        headers["Authorization"] = `Bearer ${env.OPENWA_API_KEY}`;
      }
      const res = await fetch(targetUrl, {
        method: "POST",
        headers,
        body: JSON.stringify({
          args: {
            to: `${phoneDigits}@c.us`,
            content: `Your JobSaathi login OTP is *${code}* (valid for 15 minutes). Do not share this code.`
          }
        })
      });
      if (res.ok) return { sent: true, channel: "whatsapp" };
    } catch {
      // fall through to SMS providers
    }
  }

  // 2. Fast2SMS (Indian Mobile SMS OTP)
  if (env.FAST2SMS_API_KEY) {
    try {
      const tenDigit = phoneDigits.slice(-10);
      const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
        method: "POST",
        headers: {
          authorization: env.FAST2SMS_API_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          route: "otp",
          variables_values: code,
          numbers: tenDigit
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.return) return { sent: true, channel: "sms" };
    } catch {
      // fall through
    }
  }

  // 3. Twilio SMS OTP
  if (env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM_NUMBER) {
    try {
      const auth = btoa(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`);
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/x-www-form-urlencoded"
          },
          body: new URLSearchParams({
            To: `+${phoneDigits}`,
            From: env.TWILIO_FROM_NUMBER,
            Body: `Your JobSaathi login OTP is ${code} (valid for 15 minutes).`
          })
        }
      );
      if (res.ok) return { sent: true, channel: "sms" };
    } catch {
      // fall through
    }
  }

  return { sent: false, channel: "none" };
}

app.post("/api/auth/phone/send-otp", async (c) => {
  try {
    const { phone } = await c.req.json();
    const digits = normalizePhoneDigits(phone);
    if (digits.length < 10 || digits.length > 15) {
      return c.json({ error: "Please enter a valid 10-digit mobile number." }, 400);
    }
    const rl = await redisRateLimit(c.env, `rl:phone:${digits}`, 5, 300);
    if (!rl.allowed) {
      return c.json({ error: "Too many OTP requests. Please wait a few minutes." }, 429);
    }
    const sql = getSql(c.env);
    const code = String(Math.floor(100000 + Math.random() * 900000));
    await sql`
      INSERT INTO phone_otps (phone, code, expires_at)
      VALUES (${digits}, ${code}, NOW() + INTERVAL '15 minutes')
    `;
    const delivery = await sendMobileOtp(c.env, digits, code);
    return c.json({
      ok: true,
      phone: digits,
      otpSent: delivery.sent,
      whatsappSent: delivery.sent && delivery.channel === "whatsapp",
      channel: delivery.channel,
      ...(delivery.sent ? {} : { devPhoneOtp: code })
    });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post("/api/auth/phone/verify-otp", async (c) => {
  try {
    const { phone, code, name = "" } = await c.req.json();
    const digits = normalizePhoneDigits(phone);
    if (!digits || !code) {
      return c.json({ error: "Mobile number and 6-digit OTP are required." }, 400);
    }
    const sql = getSql(c.env);
    const otps = await sql`
      SELECT id FROM phone_otps
      WHERE phone = ${digits} AND code = ${String(code).trim()} AND used = FALSE AND expires_at > NOW()
      ORDER BY id DESC LIMIT 1
    `;
    if (!otps.length) {
      return c.json({ error: "Invalid or expired OTP code." }, 400);
    }
    await sql`UPDATE phone_otps SET used = TRUE WHERE id = ${otps[0].id}`;

    let users = await sql`
      SELECT id, name, email, phone, location, avatar, education, skills, projects, experience, resume_key AS "resumeKey", resume_name AS "resumeName", email_verified AS "emailVerified"
      FROM users
      WHERE phone = ${digits} OR phone = ${digits.slice(-10)}
      LIMIT 1
    `;
    if (!users.length) {
      const placeholderEmail = `${digits}@phone.jobsaathi.in`;
      const placeholderHash = await hashPassword(`phone-otp-${crypto.randomUUID()}`);
      const displayName = name.trim() || `User ${digits.slice(-4)}`;
      users = await sql`
        INSERT INTO users (name, email, phone, location, password_hash, education, skills, email_verified)
        VALUES (${displayName}, ${placeholderEmail}, ${digits}, 'India', ${placeholderHash}, '{}'::jsonb, '[]'::jsonb, TRUE)
        ON CONFLICT (email) DO UPDATE SET phone = EXCLUDED.phone
        RETURNING id, name, email, phone, location, avatar, education, skills, projects, experience, resume_key AS "resumeKey", resume_name AS "resumeName", email_verified AS "emailVerified"
      `;
    }
    const user = users[0];
    const token = await signJwt({ sub: user.id, email: user.email }, c.env.JWT_SECRET || "jobsaathi-dev-secret");
    return c.json({ ok: true, token, user });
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
    SELECT id, name, email, phone, location, avatar, education, skills, projects, experience, resume_key AS "resumeKey", resume_name AS "resumeName", email_verified AS "emailVerified"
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
      avatar = COALESCE(${body.avatar ?? null}, avatar),
      education = COALESCE(${body.education ? JSON.stringify(body.education) : null}::jsonb, education),
      skills = COALESCE(${body.skills ? JSON.stringify(body.skills) : null}::jsonb, skills),
      projects = COALESCE(${body.projects ? JSON.stringify(body.projects) : null}::jsonb, projects),
      experience = COALESCE(${body.experience ? JSON.stringify(body.experience) : null}::jsonb, experience)
    WHERE id = ${authUser.sub}
    RETURNING id, name, email, phone, location, avatar, education, skills, projects, experience, resume_key AS "resumeKey", resume_name AS "resumeName", email_verified AS "emailVerified"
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
// 4. Production Live Jobs, Search, Stats, User & Admin APIs
// ---------------------------------------------------------
const JOB_SELECT_SQL = `
  id, company, initial, accent, role, location, category, job_type AS "jobType",
  requisition_id AS "requisitionId", posted_date AS "postedDate", expiry_date AS "expiryDate",
  salary, salary_min AS "salaryMin", salary_max AS "salaryMax", salary_currency AS "salaryCurrency",
  experience, qualifications, work_mode AS "workMode", industry, city, state, country,
  career_url AS "careerUrl", source_url AS "sourceUrl", source_provider AS "sourceProvider",
  source_type AS "sourceType", company_logo AS "companyLogo",
  verification_status AS "verificationStatus", application_deadline AS "applicationDeadline",
  last_synced_at AS "lastSyncedAt", tags, jd, created_at AS "createdAt"
`;

app.get("/api/jobs/stats", async (c) => {
  try {
    const cached = await redisGetJson(c.env, "jobs:stats");
    if (cached) return c.json(cached);

    const sql = getSql(c.env);
    const [counts] = await sql`
      SELECT
        COUNT(*) FILTER (WHERE is_active = TRUE)::int AS total_active,
        COUNT(DISTINCT company) FILTER (WHERE is_active = TRUE)::int AS hiring_companies,
        COUNT(*) FILTER (WHERE is_active = TRUE AND (experience ILIKE '%fresher%' OR experience ILIKE '%0%'))::int AS fresher_jobs,
        COUNT(*) FILTER (WHERE is_active = TRUE AND (work_mode ILIKE '%remote%' OR location ILIKE '%remote%'))::int AS remote_jobs,
        COUNT(*) FILTER (WHERE is_active = TRUE AND (job_type ILIKE '%intern%' OR role ILIKE '%intern%'))::int AS internships,
        COUNT(*) FILTER (WHERE is_active = TRUE AND created_at >= NOW() - INTERVAL '24 hours')::int AS added_today,
        COUNT(*) FILTER (WHERE is_active = TRUE AND verification_status IN ('official_verified', 'source_verified'))::int AS verified_jobs
      FROM jobs
    `;
    const [lastSync] = await sql`
      SELECT finished_at, status FROM job_sync_logs ORDER BY id DESC LIMIT 1
    `;
    const payload = {
      totalActiveJobs: counts?.total_active || 0,
      hiringCompanies: counts?.hiring_companies || 0,
      fresherJobs: counts?.fresher_jobs || 0,
      remoteJobs: counts?.remote_jobs || 0,
      internships: counts?.internships || 0,
      addedToday: counts?.added_today || 0,
      verifiedJobs: counts?.verified_jobs || 0,
      lastSyncedAt: lastSync?.finished_at || null,
      lastSyncStatus: lastSync?.status || "idle"
    };
    await redisSetJson(c.env, "jobs:stats", payload, 60);
    return c.json(payload);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.get("/api/jobs/latest", async (c) => {
  try {
    const limit = Math.min(50, Number(c.req.query("limit") || 12));
    const cacheKey = `jobs:latest:${limit}`;
    const cached = await redisGetJson(c.env, cacheKey);
    if (cached) return c.json(cached);

    const sql = getSql(c.env);
    const rows = await sql(`SELECT ${JOB_SELECT_SQL} FROM jobs WHERE is_active = TRUE ORDER BY created_at DESC, id DESC LIMIT $1`, [limit]);
    const payload = { jobs: rows };
    await redisSetJson(c.env, cacheKey, payload, 60);
    return c.json(payload);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.get("/api/jobs/trending", async (c) => {
  try {
    const sql = getSql(c.env);
    const rows = await sql(`SELECT ${JOB_SELECT_SQL} FROM jobs WHERE is_active = TRUE ORDER BY (verification_status = 'official_verified') DESC, id DESC LIMIT 12`);
    return c.json({ jobs: rows });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.get("/api/jobs/recommended", async (c) => {
  try {
    const sql = getSql(c.env);
    const rows = await sql(`SELECT ${JOB_SELECT_SQL} FROM jobs WHERE is_active = TRUE ORDER BY id DESC LIMIT 20`);
    return c.json({ jobs: rows });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.get("/api/jobs/companies", async (c) => {
  try {
    const sql = getSql(c.env);
    const rows = await sql`
      SELECT company AS name, MAX(company_logo) AS logo, COUNT(*)::int AS open_roles,
             BOOL_OR(verification_status = 'official_verified') AS official_verified
      FROM jobs WHERE is_active = TRUE
      GROUP BY company ORDER BY open_roles DESC LIMIT 30
    `;
    return c.json({ companies: rows });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.get("/api/jobs/categories", async (c) => {
  try {
    const sql = getSql(c.env);
    const rows = await sql`
      SELECT category AS name, COUNT(*)::int AS count
      FROM jobs WHERE is_active = TRUE
      GROUP BY category ORDER BY count DESC
    `;
    return c.json({ categories: rows });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.get("/api/jobs/locations", async (c) => {
  try {
    const sql = getSql(c.env);
    const rows = await sql`
      SELECT location AS name, COUNT(*)::int AS count
      FROM jobs WHERE is_active = TRUE
      GROUP BY location ORDER BY count DESC LIMIT 25
    `;
    return c.json({ locations: rows });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.get("/api/jobs/search", async (c) => {
  try {
    const sql = getSql(c.env);
    const q = (c.req.query("q") || "").trim();
    const category = (c.req.query("category") || "").trim();
    const workMode = (c.req.query("workMode") || "").trim();
    const jobType = (c.req.query("jobType") || "").trim();
    const experience = (c.req.query("experience") || "").trim();
    const verifiedOnly = c.req.query("verified") === "true";
    const sort = c.req.query("sort") || "latest";
    const page = Math.max(1, Number(c.req.query("page") || 1));
    const limit = Math.min(50, Math.max(1, Number(c.req.query("limit") || 12)));
    const offset = (page - 1) * limit;

    const conditions = ["is_active = TRUE"];
    const params = [];

    if (q) {
      params.push(`%${q}%`);
      const p = `$${params.length}`;
      conditions.push(`(role ILIKE ${p} OR company ILIKE ${p} OR location ILIKE ${p} OR jd::text ILIKE ${p})`);
    }
    if (category && category !== "All Categories") {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }
    if (workMode && workMode !== "All") {
      params.push(`%${workMode}%`);
      conditions.push(`(work_mode ILIKE $${params.length} OR location ILIKE $${params.length})`);
    }
    if (jobType && jobType !== "All") {
      params.push(`%${jobType}%`);
      conditions.push(`job_type ILIKE $${params.length}`);
    }
    if (experience === "Fresher") {
      conditions.push(`(experience ILIKE '%fresher%' OR experience ILIKE '%0%')`);
    } else if (experience === "Experienced") {
      conditions.push(`(experience NOT ILIKE '%fresher%' AND experience NOT ILIKE '0%')`);
    }
    if (verifiedOnly) {
      conditions.push(`verification_status = 'official_verified'`);
    }

    const whereClause = conditions.join(" AND ");
    let orderBy = "created_at DESC, id DESC";
    if (sort === "salary_desc") orderBy = "COALESCE(salary_max, salary_min, 0) DESC, id DESC";
    else if (sort === "salary_asc") orderBy = "COALESCE(salary_min, salary_max, 999999999) ASC, id DESC";
    else if (sort === "updated") orderBy = "updated_at DESC, id DESC";

    const countRows = await sql(`SELECT COUNT(*)::int AS total FROM jobs WHERE ${whereClause}`, params);
    const total = countRows[0]?.total || 0;

    params.push(limit, offset);
    const rows = await sql(
      `SELECT ${JOB_SELECT_SQL} FROM jobs WHERE ${whereClause} ORDER BY ${orderBy} LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    return c.json({ jobs: rows, total, page, limit, hasMore: offset + rows.length < total });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.get("/api/jobs", async (c) => {
  try {
    const sql = getSql(c.env);
    const limit = Math.min(100, Number(c.req.query("limit") || 40));
    const rows = await sql(`SELECT ${JOB_SELECT_SQL} FROM jobs WHERE is_active = TRUE ORDER BY created_at DESC, id DESC LIMIT $1`, [limit]);
    return c.json({ jobs: rows });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.get("/api/jobs/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!id) return c.json({ error: "Invalid job id" }, 400);
  const sql = getSql(c.env);
  const rows = await sql(`SELECT ${JOB_SELECT_SQL} FROM jobs WHERE id = $1 LIMIT 1`, [id]);
  return rows.length ? c.json({ job: rows[0] }) : c.json({ error: "Job not found" }, 404);
});

app.get("/api/jobs/:id/similar", async (c) => {
  const id = Number(c.req.param("id"));
  if (!id) return c.json({ jobs: [] });
  const sql = getSql(c.env);
  const [target] = await sql`SELECT category FROM jobs WHERE id = ${id} LIMIT 1`;
  const cat = target?.category || "IT & Software Development";
  const rows = await sql(
    `SELECT ${JOB_SELECT_SQL} FROM jobs WHERE is_active = TRUE AND id <> $1 AND category = $2 ORDER BY id DESC LIMIT 4`,
    [id, cat]
  );
  return c.json({ jobs: rows });
});

app.post("/api/jobs/:id/apply", async (c) => {
  const authUser = await getAuthUser(c);
  const id = Number(c.req.param("id"));
  const sql = getSql(c.env);
  const [job] = await sql`SELECT id, company, role, salary, career_url FROM jobs WHERE id = ${id} LIMIT 1`;
  if (!job) return c.json({ error: "Job not found" }, 404);
  if (authUser) {
    await sql`
      INSERT INTO applications (user_id, company, role, status, salary, link, applied_date)
      VALUES (${authUser.sub}, ${job.company}, ${job.role}, 'Clicked External Apply', ${job.salary}, ${job.career_url}, 'Today')
    `;
  }
  return c.json({ ok: true, redirectUrl: job.career_url });
});

app.post("/api/jobs/:id/report", async (c) => {
  const authUser = await getAuthUser(c);
  const id = Number(c.req.param("id"));
  const { reason = "Suspicious or expired", details = "" } = await c.req.json().catch(() => ({}));
  const sql = getSql(c.env);
  await sql`
    INSERT INTO reported_jobs (job_id, user_id, reason, details)
    VALUES (${id}, ${authUser?.sub || null}, ${reason}, ${details})
  `;
  return c.json({ ok: true, message: "Thank you. Job report recorded for review." }, 201);
});

app.get("/api/user/saved-jobs", async (c) => {
  const authUser = await getAuthUser(c);
  if (!authUser) return c.json({ error: "Unauthorized" }, 401);
  const sql = getSql(c.env);
  const rows = await sql`
    SELECT j.id, j.company, j.role, j.location, j.salary, j.career_url AS "careerUrl"
    FROM saved_jobs s JOIN jobs j ON j.id = s.job_id
    WHERE s.user_id = ${authUser.sub} ORDER BY s.created_at DESC
  `;
  return c.json({ savedJobs: rows });
});

app.post("/api/user/saved-jobs", async (c) => {
  const authUser = await getAuthUser(c);
  if (!authUser) return c.json({ error: "Unauthorized" }, 401);
  const { jobId } = await c.req.json();
  const sql = getSql(c.env);
  await sql`INSERT INTO saved_jobs (user_id, job_id) VALUES (${authUser.sub}, ${Number(jobId)}) ON CONFLICT DO NOTHING`;
  return c.json({ saved: true });
});

app.delete("/api/user/saved-jobs/:id", async (c) => {
  const authUser = await getAuthUser(c);
  if (!authUser) return c.json({ error: "Unauthorized" }, 401);
  const jobId = Number(c.req.param("id"));
  const sql = getSql(c.env);
  await sql`DELETE FROM saved_jobs WHERE user_id = ${authUser.sub} AND job_id = ${jobId}`;
  return c.json({ saved: false });
});

app.post("/api/user/job-alerts", async (c) => {
  const authUser = await getAuthUser(c);
  const { email, keywords = "", location = "" } = await c.req.json();
  if (!email) return c.json({ error: "Email is required." }, 400);
  const sql = getSql(c.env);
  await sql`
    INSERT INTO job_alerts (user_id, email, keywords, location)
    VALUES (${authUser?.sub || null}, ${email.trim().toLowerCase()}, ${keywords}, ${location})
  `;
  return c.json({ ok: true, message: "Job alert subscription saved." }, 201);
});

// Admin & Sync Endpoints
app.get("/api/admin/jobs", async (c) => {
  const sql = getSql(c.env);
  const rows = await sql(`SELECT ${JOB_SELECT_SQL}, is_active AS "isActive" FROM jobs ORDER BY id DESC LIMIT 100`);
  return c.json({ jobs: rows });
});

app.post("/api/admin/jobs", async (c) => {
  const b = await c.req.json();
  const sql = getSql(c.env);
  const reqId = b.requisitionId || `ADM-${Date.now()}`;
  const [job] = await sql`
    INSERT INTO jobs (company, initial, accent, role, location, category, job_type, requisition_id, posted_date, expiry_date, salary, experience, career_url, tags, jd, source_type, source_provider, verification_status)
    VALUES (${b.company}, ${b.company.slice(0, 2).toUpperCase()}, '#00A5AB', ${b.role}, ${b.location || "India"}, ${b.category || "IT & Software Development"}, ${b.jobType || "Full Time"}, ${reqId}, 'Today', ${b.expiryDate || "Open"}, ${b.salary || "Not disclosed"}, ${b.experience || "Fresher"}, ${b.careerUrl}, '[]'::jsonb, ${JSON.stringify(b.jd || { about: b.description || "", skills: b.skills || [] })}::jsonb, 'admin', 'admin', 'official_verified')
    RETURNING id, company, role, requisition_id AS "requisitionId"
  `;
  return c.json({ job }, 201);
});

app.put("/api/admin/jobs/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const b = await c.req.json();
  const sql = getSql(c.env);
  const [job] = await sql`
    UPDATE jobs SET
      role = COALESCE(${b.role ?? null}, role),
      location = COALESCE(${b.location ?? null}, location),
      salary = COALESCE(${b.salary ?? null}, salary),
      is_active = COALESCE(${b.isActive ?? null}, is_active),
      updated_at = NOW()
    WHERE id = ${id}
    RETURNING id, company, role, is_active AS "isActive"
  `;
  return job ? c.json({ job }) : c.json({ error: "Not found" }, 404);
});

app.delete("/api/admin/jobs/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const sql = getSql(c.env);
  await sql`UPDATE jobs SET is_active = FALSE, updated_at = NOW() WHERE id = ${id}`;
  return c.json({ ok: true });
});

app.post("/api/admin/jobs/sync", async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const sql = getSql(c.env);
    const out = await runJobSync(sql, c.env, body.provider || null);
    await redisDel(c.env, "jobs:stats", "jobs:latest:12", "jobs:latest:40");
    return c.json(out);
  } catch (err) {
    return c.json({ ok: false, error: err.message }, 500);
  }
});

app.post("/api/ats/sync", async (c) => {
  try {
    const sql = getSql(c.env);
    const out = await runJobSync(sql, c.env, null);
    await redisDel(c.env, "jobs:stats", "jobs:latest:12", "jobs:latest:40");
    const totalInserted = (out.results || []).reduce((s, r) => s + (r.inserted || 0) + (r.updated || 0), 0);
    return c.json({ ok: out.ok, jobsSynced: totalInserted, results: out.results || [] });
  } catch (err) {
    return c.json({ ok: false, error: err.message }, 500);
  }
});

app.get("/api/admin/jobs/sync-logs", async (c) => {
  const sql = getSql(c.env);
  const logs = await sql`SELECT * FROM job_sync_logs ORDER BY id DESC LIMIT 30`;
  return c.json({ logs });
});

app.get("/api/admin/job-sources", async (c) => {
  const sql = getSql(c.env);
  const sources = await sql`SELECT * FROM job_sources ORDER BY id ASC`;
  return c.json({ sources });
});

app.put("/api/admin/job-sources/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const { enabled } = await c.req.json();
  const sql = getSql(c.env);
  const [source] = await sql`UPDATE job_sources SET enabled = ${Boolean(enabled)} WHERE id = ${id} RETURNING *`;
  return source ? c.json({ source }) : c.json({ error: "Not found" }, 404);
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
    const { message, profileSummary = "", language = "Hindi" } = await c.req.json();
    if (!c.env.OPENAI_API_KEY) {
      return c.json({
        mode: "fallback",
        reply: `Saathi AI (${language}): "${message}"`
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
            content: `You are Saathi AI, a helpful career assistant for JobSaathi. Respond strictly in ${language}. Never invent candidate experience. User profile: ${profileSummary}`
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
// 8. Resume Storage (Cloudflare R2 primary, Neon DB fallback)
// ---------------------------------------------------------
function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToUint8Array(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

app.post("/api/resume/upload", async (c) => {
  const authUser = await getAuthUser(c);
  if (!authUser) return c.json({ error: "Please log in to upload your resume." }, 401);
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
    const buffer = await file.arrayBuffer();
    const mime = file.type || "application/pdf";

    if (c.env.RESUMES_BUCKET) {
      // Delete previous resume from R2 if one exists
      const prev = await sql`SELECT resume_key FROM users WHERE id = ${authUser.sub} LIMIT 1`;
      if (prev.length && prev[0].resume_key) {
        await c.env.RESUMES_BUCKET.delete(prev[0].resume_key).catch(() => {});
      }

      await c.env.RESUMES_BUCKET.put(key, buffer, {
        httpMetadata: { contentType: mime }
      });

      await sql`
        UPDATE users SET resume_key = ${key}, resume_name = ${file.name}, resume_data = '', resume_mime = ${mime}
        WHERE id = ${authUser.sub}
      `;
      return c.json({ ok: true, resumeKey: key, resumeName: file.name, storage: "r2" }, 201);
    }

    // Fallback: store base64 in Neon PostgreSQL when R2 is not bound yet
    const base64 = arrayBufferToBase64(buffer);
    await sql`
      UPDATE users SET resume_key = ${`db:${key}`}, resume_name = ${file.name}, resume_data = ${base64}, resume_mime = ${mime}
      WHERE id = ${authUser.sub}
    `;
    return c.json({ ok: true, resumeKey: `db:${key}`, resumeName: file.name, storage: "neon" }, 201);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.get("/api/resume/download", async (c) => {
  const authUser = await getAuthUser(c);
  if (!authUser) return c.json({ error: "Unauthorized" }, 401);
  const sql = getSql(c.env);
  const rows = await sql`SELECT resume_key, resume_name, resume_data, resume_mime FROM users WHERE id = ${authUser.sub} LIMIT 1`;
  if (!rows.length || !rows[0].resume_key) {
    return c.json({ error: "No resume uploaded yet." }, 404);
  }

  if (rows[0].resume_key.startsWith("db:") || !c.env.RESUMES_BUCKET) {
    if (!rows[0].resume_data) {
      return c.json({ error: "Resume file not found." }, 404);
    }
    const bytes = base64ToUint8Array(rows[0].resume_data);
    return new Response(bytes, {
      headers: {
        "Content-Type": rows[0].resume_mime || "application/pdf",
        "Content-Disposition": `inline; filename="${rows[0].resume_name || "resume.pdf"}"`
      }
    });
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
  if (rows.length && rows[0].resume_key && !rows[0].resume_key.startsWith("db:") && c.env.RESUMES_BUCKET) {
    await c.env.RESUMES_BUCKET.delete(rows[0].resume_key).catch(() => {});
  }
  await sql`UPDATE users SET resume_key = '', resume_name = '', resume_data = '', resume_mime = '' WHERE id = ${authUser.sub}`;
  return c.json({ ok: true });
});

// Serve static Vite SPA assets when deployed to Cloudflare Workers
app.all("*", (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.text("JobSaathi API Worker Running", 200);
});

export default {
  fetch: app.fetch,
  async scheduled(_event, env, ctx) {
    const sql = getSql(env);
    ctx.waitUntil(runJobSync(sql, env, null));
  }
};
