import { fetchRemotiveJobs } from "./adapters/remotive.js";
import { fetchArbeitnowJobs } from "./adapters/arbeitnow.js";
import { fetchGreenhouseJobs } from "./adapters/greenhouse.js";
import { fetchAdzunaJobs } from "./adapters/adzuna.js";
import { fetchJSearchJobs } from "./adapters/jsearch.js";
import { fetchJoobleJobs } from "./adapters/jooble.js";

let syncInFlight = false;

export async function runJobSync(sql, env, onlyProvider = null) {
  if (syncInFlight) {
    return { ok: false, error: "Synchronization already in progress." };
  }
  syncInFlight = true;
  const results = [];

  try {
    const sources = onlyProvider
      ? await sql`SELECT * FROM job_sources WHERE provider_key = ${onlyProvider} AND enabled = TRUE`
      : await sql`SELECT * FROM job_sources WHERE enabled = TRUE ORDER BY id ASC`;

    for (const src of sources) {
      const startedAt = new Date().toISOString();
      let fetched = [];
      let skippedReason = "";
      let status = "success";
      let errorMsg = "";

      try {
        if (src.provider_key === "remotive") {
          fetched = await fetchRemotiveJobs(src.config);
        } else if (src.provider_key === "arbeitnow") {
          fetched = await fetchArbeitnowJobs(src.config);
        } else if (src.provider_key === "greenhouse") {
          fetched = await fetchGreenhouseJobs(src.config);
        } else if (src.provider_key === "adzuna") {
          const out = await fetchAdzunaJobs(src.config, env);
          fetched = out.jobs;
          if (out.skipped) {
            status = "skipped";
            skippedReason = out.reason;
          }
        } else if (src.provider_key === "jsearch") {
          const out = await fetchJSearchJobs(src.config, env);
          fetched = out.jobs;
          if (out.skipped) {
            status = "skipped";
            skippedReason = out.reason;
          }
        } else if (src.provider_key === "jooble") {
          const out = await fetchJoobleJobs(src.config, env);
          fetched = out.jobs;
          if (out.skipped) {
            status = "skipped";
            skippedReason = out.reason;
          }
        }
      } catch (err) {
        status = "error";
        errorMsg = err.message || "Provider sync failed";
      }

      let inserted = 0;
      let updated = 0;
      let duplicatesSkipped = 0;

      const validJobs = fetched.filter(j => j.role && j.company && j.careerUrl);
      if (validJobs.length > 0) {
        // 1 subrequest: fetch existing dedupe keys & canonical URLs for duplicate detection
        const existingRows = await sql`
          SELECT id, requisition_id, dedupe_key, canonical_url, verification_status
          FROM jobs
          WHERE is_active = TRUE
        `;
        const byDedupe = new Map();
        const byCanonical = new Map();
        for (const row of existingRows) {
          if (row.dedupe_key) byDedupe.set(row.dedupe_key, row);
          if (row.canonical_url) byCanonical.set(row.canonical_url, row);
        }

        const toUpsert = [];
        const seenReq = new Set();
        const deactivateIds = [];

        for (const job of validJobs) {
          if (seenReq.has(job.requisitionId)) continue;
          seenReq.add(job.requisitionId);

          const existing =
            byDedupe.get(job.dedupeKey) ||
            (job.canonicalUrl ? byCanonical.get(job.canonicalUrl) : null);

          if (existing && existing.requisition_id !== job.requisitionId) {
            if (job.verificationStatus === "official_verified" && existing.verification_status !== "official_verified") {
              deactivateIds.push(existing.id);
            } else {
              duplicatesSkipped++;
              continue;
            }
          }
          toUpsert.push(job);
        }

        if (deactivateIds.length > 0) {
          await sql.query(`UPDATE jobs SET is_active = FALSE WHERE id = ANY($1::int[])`, [deactivateIds]);
        }

        // Batch upsert jobs in chunks of 30 (1 subrequest per chunk)
        for (let i = 0; i < toUpsert.length; i += 30) {
          const chunk = toUpsert.slice(i, i + 30);
          const cols = 33;
          const valuesSql = chunk.map((_, idx) => {
            const base = idx * cols;
            const placeholders = Array.from({ length: cols }, (__, k) => `$${base + k + 1}`);
            // cast tags (14) and jd (15) to jsonb
            placeholders[13] = `${placeholders[13]}::jsonb`;
            placeholders[14] = `${placeholders[14]}::jsonb`;
            return `(${placeholders.join(", ")}, NOW(), NOW(), TRUE)`;
          }).join(", ");

          const params = [];
          for (const job of chunk) {
            params.push(
              job.company, job.initial, job.accent, job.role, job.location,
              job.category, job.jobType, job.requisitionId, job.postedDate,
              job.expiryDate, job.salary, job.experience, job.careerUrl,
              JSON.stringify(job.tags || []), JSON.stringify(job.jd || {}),
              job.sourceType, job.externalId, job.companyLogo,
              job.qualifications, job.salaryMin, job.salaryMax, job.salaryCurrency,
              job.workMode, job.industry, job.city, job.state, job.country,
              job.sourceUrl, job.sourceProvider, job.applicationDeadline,
              job.verificationStatus, job.canonicalUrl, job.dedupeKey
            );
          }

          const upserted = await sql.query(
            `INSERT INTO jobs (
              company, initial, accent, role, location, category, job_type,
              requisition_id, posted_date, expiry_date, salary, experience,
              career_url, tags, jd, source_type, external_id, company_logo,
              qualifications, salary_min, salary_max, salary_currency,
              work_mode, industry, city, state, country, source_url,
              source_provider, application_deadline, verification_status,
              canonical_url, dedupe_key, last_synced_at, updated_at, is_active
            ) VALUES ${valuesSql}
            ON CONFLICT (requisition_id) DO UPDATE SET
              role = EXCLUDED.role,
              location = EXCLUDED.location,
              salary = EXCLUDED.salary,
              work_mode = EXCLUDED.work_mode,
              jd = EXCLUDED.jd,
              last_synced_at = NOW(),
              updated_at = NOW(),
              is_active = TRUE
            RETURNING (xmax = 0) AS was_inserted`,
            params
          );
          for (const r of upserted) {
            if (r.was_inserted) inserted++;
            else updated++;
          }
        }

        // Batch upsert unique companies (1 subrequest)
        const companyMap = new Map();
        for (const j of toUpsert) {
          if (!companyMap.has(j.company)) {
            companyMap.set(j.company, j);
          }
        }
        const uniqueCompanies = Array.from(companyMap.values()).slice(0, 50);
        if (uniqueCompanies.length > 0) {
          const cValues = uniqueCompanies.map((_, idx) => `($${idx * 4 + 1}, $${idx * 4 + 2}, $${idx * 4 + 3}, $${idx * 4 + 4})`).join(", ");
          const cParams = [];
          for (const j of uniqueCompanies) {
            cParams.push(j.company, j.companyLogo || "", j.careerUrl, j.verificationStatus === "official_verified");
          }
          await sql.query(
            `INSERT INTO companies (name, logo_url, career_url, verified) VALUES ${cValues} ON CONFLICT (name) DO NOTHING`,
            cParams
          );
        }
      }

      // Log sync history
      await sql`
        INSERT INTO job_sync_logs (
          provider_key, jobs_fetched, jobs_inserted, jobs_updated,
          duplicates_skipped, status, error_message, started_at, finished_at
        )
        VALUES (
          ${src.provider_key}, ${fetched.length}, ${inserted}, ${updated},
          ${duplicatesSkipped}, ${status}, ${errorMsg || skippedReason},
          ${startedAt}, NOW()
        )
      `;

      await sql`
        UPDATE job_sources
        SET last_synced_at = NOW(), last_status = ${status}
        WHERE id = ${src.id}
      `;

      results.push({
        provider: src.provider_key,
        status,
        fetched: fetched.length,
        inserted,
        updated,
        duplicatesSkipped,
        message: errorMsg || skippedReason || "Synced"
      });
    }

    return { ok: true, results };
  } finally {
    syncInFlight = false;
  }
}
