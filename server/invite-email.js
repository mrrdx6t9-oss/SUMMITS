import {createHash} from "node:crypto";
// Transactional invitations. No provider credentials are sent to the browser.
export async function sendInvitationEmails(env,owner,recipients,fetcher=fetch){
  const key=env.SUMMITS_EMAIL_API_KEY,from=env.SUMMITS_EMAIL_FROM,origin=env.SUMMITS_AUTH_ORIGIN;
  if(!key||!from||!origin)return "not-configured";
  try{
    const url=new URL(origin);if(url.protocol!=="https:"||url.origin!==origin)return "not-configured";
    const messages=recipients.map(r=>({from,to:[r.email],subject:"You're invited to SUMMITS Premium",text:
      owner+" has invited you to share their SUMMITS Premium membership.\n\nOpen "+origin+"/?membership=invite and choose Sign in with Google using this email address to access your authorized account.\n\nIf you weren't expecting this invitation, you can ignore it.\n\nSUMMITS"}));
    if(!messages.length)return "not-sent";
    const batchKey="summits-invite/"+createHash("sha256").update(recipients.map(r=>r.invitationId).join(",")).digest("hex");
    const response=await fetcher("https://api.resend.com/emails/batch",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":batchKey},body:JSON.stringify(messages),signal:AbortSignal.timeout(8000)});
    if(!response.ok)return "failed";
    const data=await response.json();
    return Array.isArray(data.data)&&data.data.length===messages.length&&data.data.every(item=>typeof item.id==="string")?"submitted":"failed";
  }catch{return "failed"}
}
