// Send-only Gmail integration. Never request inbox or Drive permissions for this sender.
const report=(stage,status,code)=>console.warn("[SUMMITS mailer]",stage,status,code||"");
const oauthCodes=new Set(["invalid_grant","invalid_client","unauthorized_client","invalid_scope","invalid_request","access_denied","temporarily_unavailable","unsupported_grant_type"]);
const expectedScope="https://www.googleapis.com/auth/gmail.send";
const addressPattern=/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z0-9-]+$/;
function buildMessage(owner,recipient,origin,sender){
  if(!addressPattern.test(recipient)||!addressPattern.test(owner)||!addressPattern.test(sender))throw Error("Invalid invitation address.");
  const body=owner+" has invited you to share their SUMMITS Premium membership.\n\nOpen "+origin+"/?membership=invite and choose Sign in with Google using this email address to access your authorized account.\n\nIf you weren't expecting this invitation, you can ignore it.\n\nSUMMITS";
  const encoded=Buffer.from(body,"utf8").toString("base64").match(/.{1,76}/g).join("\r\n");
  return Buffer.from([
    "From: SUMMITS <"+sender+">",
    "To: "+recipient,
    "Subject: You're invited to SUMMITS Premium",
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",encoded
  ].join("\r\n"),"utf8").toString("base64url");
}

export async function sendInvitationEmails(env,owner,recipients,fetcher=fetch){
  const {SUMMITS_GMAIL_CLIENT_ID:clientId,SUMMITS_GMAIL_CLIENT_SECRET:clientSecret,SUMMITS_GMAIL_REFRESH_TOKEN:refreshToken,SUMMITS_GMAIL_SENDER:sender,SUMMITS_AUTH_ORIGIN:origin}=env;
  if(!clientId||!clientSecret||!refreshToken||!sender||!origin)return "not-configured";
  try{
    const url=new URL(origin);if(url.protocol!=="https:"||url.origin!==origin)return "not-configured";
    if(!recipients.length)return "not-sent";
    const tokenResponse=await fetcher("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,refresh_token:refreshToken,grant_type:"refresh_token"}),signal:AbortSignal.timeout(5000)});
    if(!tokenResponse.ok){const body=await tokenResponse.json().catch(()=>({}));report("oauth-token",tokenResponse.status,oauthCodes.has(body?.error)?body.error:"unknown");return "failed";}
    const token=await tokenResponse.json();
    if(typeof token.access_token!=="string"||!token.access_token||token.scope&&!token.scope.split(" ").includes(expectedScope)){report("oauth-scope-or-token",0);return "failed";}
    // Each recipient gets a separate message; no addresses are exposed to other invitees.
    // Do not retry automatically: a timeout may occur after Gmail accepted a message.
    const signal=AbortSignal.timeout(8000);
    const items=await Promise.all(recipients.map(async r=>{
      let emailStatus="failed";
      try{
        const response=await fetcher("https://gmail.googleapis.com/gmail/v1/users/"+encodeURIComponent(sender)+"/messages/send",{method:"POST",headers:{Authorization:"Bearer "+token.access_token,"Content-Type":"application/json"},body:JSON.stringify({raw:buildMessage(owner,r.email,origin,sender)}),signal});
        if(response.ok){const result=await response.json();if(typeof result.id==="string")emailStatus="submitted";else report("gmail-response",response.status);}
        else report("gmail-send",response.status);
      }catch{report("gmail-request-error",0);}
      return {...r,emailStatus};
    }));
    const submitted=items.filter(r=>r.emailStatus==="submitted").length;
    return {status:submitted===items.length?"submitted":submitted?"partial":"failed",submitted,items};
  }catch{report("oauth-request-error",0);return "failed"}
}
