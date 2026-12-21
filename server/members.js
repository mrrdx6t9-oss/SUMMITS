import {createHash,randomBytes,randomUUID} from "node:crypto";
export const hash=value=>createHash("sha256").update(value).digest("hex");
export const randomToken=()=>randomBytes(32).toString("hex");
export const memberCookieName="summits_member";
export const oauthCookieName="summits_oauth";
const tokenPattern=/^[a-f0-9]{64}$/;
export function cookieToken(request,name=memberCookieName){
  const value=(request.headers.get("cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(name+"="))?.slice(name.length+1);
  return tokenPattern.test(value||"")?value:null;
}
export function authCookie(name,value,maxAge,request){
  const secure=new URL(request.url).protocol==="https:"||process.env.VERCEL==="1";
  return name+"="+value+"; Path=/; HttpOnly; SameSite="+(name===oauthCookieName?"Lax":"Strict")+"; Max-Age="+maxAge+(secure?"; Secure":"");
}
export const SESSION_TTL=30*86400;
export const validEmail=value=>typeof value==="string"&&value.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
export const cleanName=value=>typeof value==="string"?value.trim().slice(0,40):"";
export const memberNamespace=env=>"summits:member:v1:"+(env.VERCEL_ENV==="production"?"production:":"preview:");
export function makeMemberRedis(env,fetcher=fetch){
  const url=env.UPSTASH_REDIS_REST_URL||env.KV_REST_API_URL,token=env.UPSTASH_REDIS_REST_TOKEN||env.KV_REST_API_TOKEN;
  if(!url||!token)return null;
  if(new URL(url).protocol!=="https:")throw Error("Storage unavailable.");
  return async command=>{
    const r=await fetcher(url,{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(command),signal:AbortSignal.timeout(8000)});
    if(!r.ok)throw Error("Storage unavailable.");
    const data=await r.json();if(data.error)throw Error("Storage unavailable.");
    return data.result;
  };
}

// All membership mutations are serialized atomically by Redis. Subject IDs and
// session tokens are hashed; email is used only for an unbound invitation.
export const memberLua=`
local ns=KEYS[1]
local op=ARGV[1]
local input=cjson.decode(ARGV[2])
local now=tonumber(ARGV[3])
local ttl=tonumber(ARGV[4])
local function fail(msg,status) return cjson.encode({error=msg,status=status}) end
local function read(key) local x=redis.call("GET",ns..key); if x then return cjson.decode(x) end;return nil end
local function write(key,value) redis.call("SET",ns..key,cjson.encode(value)) end
local function count(t) local n=0;for k,v in pairs(t) do n=n+1 end;return n end
local function active(m) return m.expiresAt==0 or now<m.expiresAt end
local function view(m,a,slot)
  local accounts={}
  if a.role=="owner" then
    for key,acc in pairs(m.accounts) do accounts[key]={email=acc.email,role=acc.role,verified=acc.subject~=nil,invitationId=acc.invitationId,emailStatus=acc.emailStatus} end
  end
  return cjson.encode({id=m.id,plan=m.plan,expiresAt=m.expiresAt,active=active(m),devices=m.devices,profileLimit=m.profileLimit,accountCount=count(m.accounts),accounts=accounts,profiles=m.profiles,selectedProfile=a.profile,role=a.role,email=a.email,developerMaster=(a.role=="owner" and m.masterOwnerSubject==a.subject),serverNow=now})
end
local m,a,slot,id
if op=="login" then
  local link=read("subject:"..input.subject)
  if link then id=link.id;slot=link.slot;m=read("membership:"..id);if m then a=m.accounts[slot] end
  else
    local invite=read("invite:"..input.emailKey)
    if invite then
      if input.ownerMaster then return fail("The owner master pass cannot be claimed through an invitation.",403) end
      id=invite.id;slot=invite.slot;m=read("membership:"..id);if m then a=m.accounts[slot] end
      if not m or not a or a.subject or not active(m) or not input.emailAuthoritative then return fail("Invitation is no longer available.",403) end
      a.subject=input.subject;a.email=input.email
      write("subject:"..input.subject,{id=id,slot=slot})
      redis.call("DEL",ns.."invite:"..input.emailKey)
    elseif input.grant then
      id=input.newId;slot=input.emailKey
      if read("email:"..slot) then return fail("This email already belongs to a membership.",409) end
      local p=input.grant
      a={subject=input.subject,email=input.email,role="owner",profile=input.profileId}
      m={id=id,plan=p.id,expiresAt=p.expiresAt,devices=p.devices,profileLimit=p.profiles,accounts={},profiles={}}
      m.accounts[slot]=a
      m.profiles[input.profileId]={name="My learning profile",attempted=0,correct=0,visited={}}
      write("subject:"..input.subject,{id=id,slot=slot})
      write("email:"..slot,{id=id})
    else return fail("No membership found. Choose a pass or ask the owner to invite your Google email.",403) end
  end
  if not m or not a or a.subject~=input.subject then return fail("Membership unavailable.",403) end
  if input.grant and a.role=="owner" and m.plan~="permanent" then
    local p=input.grant
    if count(m.accounts)>p.devices or count(m.profiles)>p.profiles then return fail("Existing accounts or profiles exceed the new plan limits.",409) end
    m.plan=p.id;m.expiresAt=p.expiresAt;m.devices=p.devices;m.profileLimit=p.profiles
  end
  if input.ownerMaster then
    if a.role~="owner" or not input.grant or m.plan~="permanent" then return fail("Owner master pass unavailable.",403) end
    m.masterOwnerSubject=input.subject
  end
  if a.session then redis.call("DEL",ns.."session:"..a.session) end
  a.session=input.session
  redis.call("SET",ns.."session:"..input.session,cjson.encode({id=id,slot=slot,subject=input.subject}),"EX",ttl)
  write("membership:"..id,m)
  return view(m,a,slot)
end
local session=read("session:"..input.session)
if not session then return fail("Sign in with Google to continue.",401) end
id=session.id;slot=session.slot;m=read("membership:"..id)
if m then a=m.accounts[slot] end
if not m or not a or a.subject~=session.subject or a.session~=input.session then return fail("Sign in with Google to continue.",401) end
if op=="status" then return view(m,a,slot) end
if op=="logout" then
  redis.call("DEL",ns.."session:"..input.session);a.session=nil;write("membership:"..id,m)
  return cjson.encode({ok=true})
end
if not active(m) then return fail("Membership expired.",403) end
if op=="invite" or op=="invite-batch" then
  if a.role~="owner" then return fail("Only the owner can invite accounts.",403) end
  local items=input.items or {input}
  if #items==0 or #items>15 or count(m.accounts)+#items>m.devices then return fail("Not enough authorized account slots.",409) end
  local seen={}
  for _,item in ipairs(items) do
    if seen[item.emailKey] or read("email:"..item.emailKey) or m.accounts[item.emailKey] then return fail("An email is already authorized or invited.",409) end
    seen[item.emailKey]=true
  end
  local day=math.floor(now/86400000)
  if m.inviteDay~=day then m.inviteDay=day;m.inviteCount=0 end
  if (m.inviteCount or 0)+#items>15 then return fail("Daily invitation limit reached.",429) end
  local globalKey=ns.."invite-count:"..day
  local globalCount=tonumber(redis.call("GET",globalKey) or "0")
  if globalCount+#items>60 then return fail("Daily invitation capacity reached.",429) end
  redis.call("SET",globalKey,tostring(globalCount+#items),"EX",172800)
  m.inviteCount=(m.inviteCount or 0)+#items
  for _,item in ipairs(items) do
    m.accounts[item.emailKey]={email=item.email,role="member",profile=a.profile,invitationId=item.invitationId,emailStatus="pending"}
    write("email:"..item.emailKey,{id=id})
    write("invite:"..item.emailKey,{id=id,slot=item.emailKey})
  end
elseif op=="mark-invites" then
  if a.role~="owner" then return fail("Only the owner can manage invitations.",403) end
  for _,item in ipairs(input.items) do
    local target=m.accounts[item.emailKey]
    if target and target.invitationId==item.invitationId then target.emailStatus=item.emailStatus or input.emailStatus end
  end
elseif op=="remove" then
  if a.role~="owner" then return fail("Only the owner can remove accounts.",403) end
  local target=m.accounts[input.slot]
  if not target or target.role=="owner" then return fail("Account cannot be removed.",400) end
  if target.session then redis.call("DEL",ns.."session:"..target.session) end
  if target.subject then redis.call("DEL",ns.."subject:"..target.subject) end
  redis.call("DEL",ns.."email:"..input.slot,ns.."invite:"..input.slot)
  m.accounts[input.slot]=nil
elseif op=="create-profile" then
  if a.role~="owner" then return fail("Only the owner can create profiles.",403) end
  if count(m.profiles)>=m.profileLimit then return fail("All learning profile slots are in use.",409) end
  m.profiles[input.profileId]={name=input.name,attempted=0,correct=0,visited={}}
  a.profile=input.profileId
elseif op=="select-profile" then
  if not m.profiles[input.profileId] then return fail("Unknown learning profile.",404) end
  a.profile=input.profileId
elseif op=="rename-profile" then
  if a.role~="owner" then return fail("Only the owner can rename profiles.",403) end
  if not m.profiles[input.profileId] then return fail("Unknown learning profile.",404) end
  m.profiles[input.profileId].name=input.name
elseif op=="progress" then
  local p=m.profiles[a.profile]
  if not p then return fail("Choose a learning profile.",400) end
  if input.profileId~=a.profile then return fail("Learning profile changed. Refresh first.",409) end
  if input.chapter then p.visited[input.chapter]=true end
  if input.correct~=nil then p.attempted=math.min(100000,p.attempted+1);if input.correct and p.correct<p.attempted then p.correct=p.correct+1 end end
else return fail("Unknown membership action.",400) end
write("membership:"..id,m)
return view(m,a,slot)
`;

export function makeMemberStore(env,redis=makeMemberRedis(env)){
  if(!redis)return null;
  const ns=memberNamespace(env);
  return {
    async transition(op,input,now=Date.now()){
      const result=await redis(["EVAL",memberLua,1,ns,op,JSON.stringify(input),String(now),String(SESSION_TTL)]);
      if(typeof result!=="string")throw Error("Membership storage unavailable.");
      return JSON.parse(result);
    },
    async saveOAuth(state,data){
      return await redis(["SET",ns+"oauth:"+hash(state),JSON.stringify(data),"EX",600,"NX"])==="OK";
    },
    async takeOAuth(state){
      const result=await redis(["GETDEL",ns+"oauth:"+hash(state)]);
      return result?JSON.parse(result):null;
    },
  };
}
export async function getMember(request,env,store){
  const token=cookieToken(request);
  if(!token)return null;
  const db=store||makeMemberStore(env);
  if(!db)throw Error("Membership storage unavailable.");
  const member=await db.transition("status",{session:hash(token)});
  return member.error?null:member;
}
export function loginInput(identity,grant){
  const email=identity.email.trim().toLowerCase(),token=randomToken();
  return {token,input:{subject:hash(identity.sub),email,emailKey:hash(email),emailAuthoritative:identity.emailAuthoritative===true,session:hash(token),newId:randomUUID(),profileId:randomUUID(),...(grant?{grant}: {})}};
}
