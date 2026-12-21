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
  if (typeof candidate !== "string" || typeof expected !== "string" || !expected || candidate.length > 100) return false;
  const digest = text => createHash("sha256").update(text).digest();
  return timingSafeEqual(digest(candidate.trim()), digest(expected));
}

// Code values are deployment secrets; Redis receives only a non-secret tier ID.
export function resolveGrant(candidate, env) {
  if (correctCode(candidate, env.PEBBLE_UNLOCK_CODE)) return "five";
  let codes;
  try { codes = JSON.parse(env.PEBBLE_ACCESS_CODES || "{}"); } catch { return ""; }
  if (!codes || typeof codes !== "object" || Array.isArray(codes)) return "";
  for (const [key, tier] of [["10","ten"],["20","twenty"],["30","thirty"],["forever","forever"]]) {
    if (correctCode(candidate, codes[key])) return tier;
  }
  return "";
}

export const redisTransition = `
local action = ARGV[1]
local now = tonumber(ARGV[2])
local ttl = tonumber(ARGV[3])
local grant = ARGV[4]
local durations = {five=300000,ten=600000,twenty=1200000,thirty=1800000}
local maxRequests = tonumber(ARGV[5])
local maxDaily = tonumber(ARGV[6])
local maxResearch = tonumber(ARGV[7])
local member = ARGV[8] and ARGV[8] ~= ""
local raw = redis.call("GET", KEYS[1])
local s
if raw then
  s = cjson.decode(raw)
elseif member then
  s = {expiresAt=0,extended=true,requests=0,attempts=0,attemptWindow=now,requestDay=math.floor(now/86400000)}
elseif action == "status" then
  local n = redis.call("INCR", KEYS[2])
  if n == 1 then redis.call("EXPIRE", KEYS[2], 3600) end
  if n > 20 then return cjson.encode({error="Too many new sessions. Try again later.",status=429}) end
  s = {expiresAt=now+180000,extended=false,requests=0,attempts=0,attemptWindow=now}
  redis.call("SET", KEYS[1], cjson.encode(s), "EX", ttl)
else
  return cjson.encode({error="Open SUMMITS to start your trial.",status=401})
end
-- Migrate sessions from the original single-extension policy.
if not s.redeemed then
  s.redeemed = {}
  if s.extended then s.redeemed.five = true end
end
if member then
  s.unlimited=ARGV[8]=="forever"
  s.expiresAt=s.unlimited and 0 or tonumber(ARGV[8])
  s.extended=true
end
local function active() return s.unlimited == true or now < s.expiresAt end
local function save()
  if s.unlimited == true then redis.call("SET", KEYS[1], cjson.encode(s))
  else redis.call("SET", KEYS[1], cjson.encode(s), "EX", ttl) end
end
local day = math.floor(now/86400000)
if (s.unlimited == true or member) and s.requestDay ~= day then
  s.requests=0; s.requestDay=day; save()
end
local function result()
  return {expiresAt=s.expiresAt,serverNow=now,extended=s.extended,active=active(),unlimited=s.unlimited==true,requestsRemaining=math.max(0,maxRequests-s.requests)}
end
if member and action == "status" then save() end
if action == "unlock" then
  if active() then return cjson.encode({error="Your access is still active.",status=409}) end
  if now-s.attemptWindow >= 60000 then s.attemptWindow=now; s.attempts=0 end
  if s.attempts >= 4 then return cjson.encode({error="Try again in one minute.",status=429}) end
  s.attempts=s.attempts+1
  if not durations[grant] and grant ~= "forever" then save(); return cjson.encode({error="Incorrect access code.",status=403}) end
  if s.redeemed[grant] then save(); return cjson.encode({error="This access code has already been used.",status=403}) end
  s.redeemed[grant]=true; s.extended=true
  if grant == "forever" then
    s.unlimited=true; s.expiresAt=0; s.requests=0; s.requestDay=day
  else s.expiresAt=now+durations[grant] end
  save()
elseif action == "chat" or action == "quiz" or action == "research" then
  if not active() then return cjson.encode({error="Your access has expired.",status=403,expired=true}) end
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
  return async ({ id, action, now, ip, grant, memberUntil }) => {
    const ipKey = createHash("sha256").update(ip || "unknown").digest("hex");
    const ns = "summits:pebble:v1:";
    const day = new Date(now).toISOString().slice(0, 10);
    const hourly = Math.floor(now / 3600000);
    const response = await fetcher(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(["EVAL", redisTransition, 4, ns + id, ns + "new:" + ipKey + ":" + hourly, ns + "ai:" + day, ns + "research:" + day,
        action, String(now), String(RETENTION), grant || "", "12", String(Math.max(1, Math.min(500, Number(env.PEBBLE_DAILY_LIMIT) || 60))), String(Math.max(1,Math.min(10,Number(env.PEBBLE_RESEARCH_DAILY_LIMIT)||10))), memberUntil || ""]),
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

