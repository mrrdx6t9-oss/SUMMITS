// Server-owned expiry and quotas. One atomic Redis operation per transition.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const TRIAL_MS = 180_000;
export const EXTENSION_MS = 300_000;
const RETENTION = 365 * 24 * 60 * 60;
export const COOKIE = "summits_trial";
const SESSION_ID = /^[a-f0-9]{64}$/;

export function readSession(request) {
  const match = (request.headers.get("cookie") || "").match(/(?:^|;\s*)summits_trial=([a-f0-9]{64})(?:;|$)/);
  return match?.[1] || null;
}

export function cookieFor(id, request) {
  const secure = new URL(request.url).protocol === "https:" || process.env.VERCEL === "1";
  return `${COOKIE}=${id}; Path=/; Max-Age=${RETENTION}; HttpOnly; SameSite=Strict${secure ? "; Secure" : ""}`;
}

export function correctCode(candidate, expected) {
  if (typeof candidate !== "string" || !expected || candidate.length > 100) return false;
  const digest = text => createHash("sha256").update(text).digest();
  return timingSafeEqual(digest(candidate.trim()), digest(expected));
}

export const redisTransition = `
local action = ARGV[1]
local now = tonumber(ARGV[2])
local ttl = tonumber(ARGV[3])
local codeOk = ARGV[4] == "1"
local maxRequests = tonumber(ARGV[5])
local maxDaily = tonumber(ARGV[6])
local maxResearch = tonumber(ARGV[7])
local raw = redis.call("GET", KEYS[1])
local s
if raw then
  s = cjson.decode(raw)
elseif action == "status" then
  local n = redis.call("INCR", KEYS[2])
  if n == 1 then redis.call("EXPIRE", KEYS[2], 3600) end
  if n > 20 then return cjson.encode({error="Too many new sessions. Try again later.",status=429}) end
  s = {expiresAt=now+180000,extended=false,requests=0,attempts=0,attemptWindow=now}
  redis.call("SET", KEYS[1], cjson.encode(s), "EX", ttl)
else
  return cjson.encode({error="Open SUMMITS to start your trial.",status=401})
end
local function result()
  return {expiresAt=s.expiresAt,serverNow=now,extended=s.extended,active=now<s.expiresAt,requestsRemaining=math.max(0,maxRequests-s.requests)}
end
local function save() redis.call("SET", KEYS[1], cjson.encode(s), "EX", ttl) end
if action == "unlock" then
  if now < s.expiresAt then return cjson.encode({error="Your access is still active.",status=409}) end
  if s.extended then return cjson.encode({error="Your extension has already been used.",status=403}) end
  if now-s.attemptWindow >= 60000 then s.attemptWindow=now; s.attempts=0 end
  if s.attempts >= 4 then return cjson.encode({error="Try again in one minute.",status=429}) end
  s.attempts=s.attempts+1
  if not codeOk then save(); return cjson.encode({error="Incorrect access code.",status=403}) end
  s.extended=true; s.expiresAt=now+300000; save()
elseif action == "chat" or action == "quiz" or action == "research" then
  if now>=s.expiresAt then return cjson.encode({error="Your access has expired.",status=403,expired=true}) end
  if s.requests>=maxRequests then return cjson.encode({error="Your AI request limit has been reached.",status=429}) end
  local total=tonumber(redis.call("GET",KEYS[3]) or "0")
  if total>=maxDaily then return cjson.encode({error="Today's AI capacity has been reached. Try tomorrow.",status=429}) end
  if action == "research" then
    local used=tonumber(redis.call("GET",KEYS[4]) or "0")
    if used>=maxResearch then return cjson.encode({error="Today’s web research limit has been reached. Turn off Research web to continue chatting.",status=429}) end
    local researchCount=redis.call("INCR",KEYS[4])
    if researchCount==1 then redis.call("EXPIRE",KEYS[4],172800) end
  end
  local next=redis.call("INCR",KEYS[3])
  if next==1 then redis.call("EXPIRE",KEYS[3],172800) end
  s.requests=s.requests+1; save()
end
return cjson.encode(result())
`;

export function makeRedisStore(env, fetcher = fetch) {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  const endpoint = new URL(url);
  if (endpoint.protocol !== "https:") throw new Error("Redis endpoint must use HTTPS.");
  return async ({ id, action, now, ip, codeOk }) => {
    const ipKey = createHash("sha256").update(ip || "unknown").digest("hex");
    const ns = "summits:pebble:v1:";
    const day = new Date(now).toISOString().slice(0, 10);
    const hourly = Math.floor(now / 3600000);
    const response = await fetcher(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(["EVAL", redisTransition, 4, ns + id, ns + "new:" + ipKey + ":" + hourly, ns + "ai:" + day, ns + "research:" + day,
        action, String(now), String(RETENTION), codeOk ? "1" : "0", "12", String(Math.max(1, Math.min(500, Number(env.PEBBLE_DAILY_LIMIT) || 60))), String(Math.max(1,Math.min(10,Number(env.PEBBLE_RESEARCH_DAILY_LIMIT)||10)))]),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error("Session storage unavailable.");
    const data = await response.json();
    if (data.error || typeof data.result !== "string") throw new Error("Session storage unavailable.");
    return JSON.parse(data.result);
  };
}

export function newSessionId() { return randomBytes(32).toString("hex"); }
export function validId(id) { return SESSION_ID.test(id || ""); }
