/**
 * Lightweight Upstash Redis REST helper for Cloudflare Workers.
 * Gracefully no-ops when UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN are not set.
 */
function hasRedis(env) {
  return Boolean(env?.UPSTASH_REDIS_REST_URL && env?.UPSTASH_REDIS_REST_TOKEN);
}

async function redisCmd(env, args) {
  if (!hasRedis(env)) return null;
  try {
    const res = await fetch(env.UPSTASH_REDIS_REST_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.UPSTASH_REDIS_REST_TOKEN}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(args)
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.result ?? null;
  } catch {
    return null;
  }
}

export async function redisGetJson(env, key) {
  const raw = await redisCmd(env, ["GET", key]);
  if (!raw || typeof raw !== "string") return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function redisSetJson(env, key, value, ttlSeconds = 60) {
  return redisCmd(env, ["SET", key, JSON.stringify(value), "EX", String(ttlSeconds)]);
}

export async function redisDel(env, ...keys) {
  if (!keys.length) return null;
  return redisCmd(env, ["DEL", ...keys]);
}

export async function redisRateLimit(env, key, maxHits = 10, windowSeconds = 60) {
  if (!hasRedis(env)) return { allowed: true, remaining: maxHits };
  const count = await redisCmd(env, ["INCR", key]);
  if (count === 1) {
    await redisCmd(env, ["EXPIRE", key, String(windowSeconds)]);
  }
  const num = Number(count || 0);
  return { allowed: num <= maxHits, remaining: Math.max(0, maxHits - num) };
}
