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

      for (const job of fetched) {
        if (!job.role || !job.company || !job.careerUrl) continue;

        // Duplicate detection by dedupe_key or canonical_url from another provider
        const dupRows = await sql`
          SELECT id, source_provider, verification_status
          FROM jobs
          WHERE (dedupe_key = ${job.dedupeKey} OR (canonical_url <> '' AND canonical_url = ${job.canonicalUrl}))
            AND requisition_id <> ${job.requisitionId}
          LIMIT 1
        `;

        if (dupRows.length > 0) {
          // Prioritize official_verified over source_verified
          const existing = dupRows[0];
          if (job.verificationStatus === "official_verified" && existing.verification_status !== "official_verified") {
            await sql`UPDATE jobs SET is_active = FALSE WHERE id = ${existing.id}`;
          } else {
            duplicatesSkipped++;
            continue;
          }
        }

        const upserted = await sql`
          INSERT INTO jobs (
            company, initial, accent, role, location, category, job_type,
            requisition_id, posted_date, expiry_date, salary, experience,
            career_url, tags, jd, source_type, external_id, company_logo,
            qualifications, salary_min, salary_max, salary_currency,
            work_mode, industry, city, state, country, source_url,
            source_provider, application_deadline, verification_status,
            canonical_url, dedupe_key, last_synced_at, updated_at, is_active
          )
          VALUES (
            ${job.company}, ${job.initial}, ${job.accent}, ${job.role}, ${job.location},
            ${job.category}, ${job.jobType}, ${job.requisitionId}, ${job.postedDate},
            ${job.expiryDate}, ${job.salary}, ${job.experience}, ${job.careerUrl},
            ${JSON.stringify(job.tags)}::jsonb, ${JSON.stringify(job.jd)}::jsonb,
            ${job.sourceType}, ${job.externalId}, ${job.companyLogo},
            ${job.qualifications}, ${job.salaryMin}, ${job.salaryMax}, ${job.salaryCurrency},
            ${job.workMode}, ${job.industry}, ${job.city}, ${job.state}, ${job.country},
            ${job.sourceUrl}, ${job.sourceProvider}, ${job.applicationDeadline},
            ${job.verificationStatus}, ${job.canonicalUrl}, ${job.dedupeKey},
            NOW(), NOW(), TRUE
          )
          ON CONFLICT (requisition_id) DO UPDATE SET
            role = EXCLUDED.role,
            location = EXCLUDED.location,
            salary = EXCLUDED.salary,
            work_mode = EXCLUDED.work_mode,
            jd = EXCLUDED.jd,
            last_synced_at = NOW(),
            updated_at = NOW(),
            is_active = TRUE
          RETURNING (xmax = 0) AS was_inserted
        `;

        if (upserted[0]?.was_inserted) inserted++;
        else updated++;

        // Upsert company registry
        await sql`
          INSERT INTO companies (name, logo_url, career_url, verified)
          VALUES (${job.company}, ${job.companyLogo}, ${job.careerUrl}, ${job.verificationStatus === "official_verified"})
          ON CONFLICT (name) DO NOTHING
        `;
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
