// Send-only Gmail integration. Never request inbox or Drive permissions for this sender.
const report=(stage,status,code)=>console.warn("[SUMMITS mailer]",stage,status,code||"");
const oauthCodes=new Set(["invalid_grant","invalid_client","unauthorized_client","invalid_scope","invalid_request","access_denied","temporarily_unavailable","unsupported_grant_type"]);
const expectedScope="https://www.googleapis.com/auth/gmail.send";
const addressPattern=/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z0-9-]+$/;
// The PNG is a raster export of public/mark.svg; embedded so no external image is fetched.
import {randomUUID} from "node:crypto";
const logoPng="iVBORw0KGgoAAAANSUhEUgAAAJAAAABmCAYAAAAkjRi8AAAACXBIWXMAACxKAAAsSgF3enRNAAAAGXRFWHRTb2Z0d2FyZQB3d3cuaW5rc2NhcGUub3Jnm+48GgAADRpJREFUeJztnXtUVVUex7/3XlBAgQu+QBwzMWdcMT4ZaZFhPkESQ8XUFFORzFB5JAFKgEjho9G1mJzKWC4bdU2m6Vq+otFljk7M6HLGyeWsJtOaJo2SVMCSyQTmj7rM9Xgfe+/zO+fsy5zPf3DPfrj4+fvufb+/+7uWXtHD2mBiIojV6A2Y+DZmAJmowgwgnZmSPAFjE+KN3gYZfkZv4P+J8DA7XiotwI2GRpysPY0f7twxekuqMTOQjqwrL0L3buF4IPp+zJk5zejtkGAGkE5MSZ6AlEkT2n8uzF0Cuz3UwB3RYOsaHllm9CY6OuFhduyorkJQUGD77wICAmCz2fDHP/3FwJ2px8xAOuCQLiWL5s1C/359DdgRHWYAaYxSupzx9/dH8fPZOu+IFjOANMRx6/JE8sQxSHg4Tqcd0WMGkIa4ky4lpYW5sNl880/hm7v2ATxJl5IHBw3EE9NSNN6RNlhMM5We8DA7TtTsYco+Duq/uYb48am4+e13Gu6MHjMDaQCrdDnTo3s3ZD09X5sNaUiHDKCpKUmY/niyIWvzSJeSJRnp6BMVSbwjbelwEhbRsweOH34bVpsN41Nm49+Xr+i2toh0Kdl3oAZLclcS7kpbOlQGslgs2FhZArs9FCHBXfHKr9fAz2bTbX0R6VKSOjkRcbFDiXakPR0qgBamz8TY0Q+3/zxyxFDkZC3SZW010uWMxWJBaVEeLBYLwa60p8N4YQOi+6H6N+vh7393hcrI2GE4WXsaX9Z9rdnarrwuNURG9MSlzz7HPy9cJJlPSzpEBvKz2VC1vhyBgQEuX9u8sQIhwV01W59CupSUFGS7/PfIRocIoJysRRg+JMbt6337RKGyrFCTtamkS0lkRC8sXjCHfF5qfD6ABscMQvazGV6fm/54MvnVnsXrUsOyZxagV8/ums1PgU8HUGBgAF7d+CL8/dgqcyvLCtG3TxTZ+lpIlzNdgoJQmJul2fwU+HQAlRTkILp/P+bnKa/2WkmXkpnTUzA4ZpDm64jis7ew0aMeQsUL+dzX3ajeEWhta0Ptqb8Kr0196/KExWJB9P33YdfeA5qvJYJPZqDQkGBsqiwVfq8kJ2sRfjV8iPD6WkuXkvi4WCRPHKPbejz4ZACtK1+J3pG9hMerudrrJV1KSovy0KlTJ93X9YbPSdjUlCSsWL5Y9TyhISHoHdkLh/9wjHmMntKlxB4agqammzhz9pzua3vCpzJQRM8eqCS8NvNe7fWWLiU5WYsQHmY3bH1X+EwAORullLBe7Y2SLmdCQ4LxfM4zhu5Bic8EkNIopYLlaq/1G4Y8pM9Kwy8GDjB6G+34xBnInVFKhberfdWG1Rg22L1VoidW64/X+t37Dhq9FQA+kIE8GaWUuLvaU0vXwZqjqD11RtUcj8SPlKbDh/QB5M0opcLV1Z5auhqbbuKFNS/j5aotqudaveo5ZgtHS6QOIFajlAqla09963qh4mXUfX0VtafOqM5CsnT4kDaAeI1SKu781LOHWrpO1p6+69xCkYVk6PAhbQDxGqUUXLj4KYrK1pFL163mZqxYtQZtbf/7/AJFFrLbQ5G9ZKHa7alCygAaPeohzJ8zQ9c1bzU3I3NZAW41N5NLV8X6Knz+xb2fDqHIQkZ3+JAugNQapQCw//ARHHj3CNeYorJ1+PiTS+TSdebsOWzbudvlaxRZyOgOH9IFkFqj9PqNBqxcvQ4FJZWo/+Ya05hd7+zHrnf2k0vX7du3kVdUjtbWVrfPUGQhIzt8SBVAU1OSkDo5UdUcBSWV+ObadVy/0YD84he9Pu849wD0t64NVa/jwsVPPT5DkYUA4zp8SBNAFEapUrpqjh73KGXO5x5q6frHRxfwWvV2pmcpspBRHT6kCCAKo9QhXUo8SZnj3EMtXXdaWpBbtJq5jS9VFlr53FIEd+2ieh4epAggCqPUIV1K3EmZ49wD0EvX5i3bcO78R1xjKLKQER0+DA+gAdH9UJy/XNUc3m5dSilzPvdQS9elT/+Fja+8wT2OKgvp3eHD0ACiMErdSZcSh5Q5n3uopau1tRV5K8vx/fe3hcZTZKHOnTth1YplqudhxdAAojBK3UmXkh8DbX37uQegl65tO3fj1Jm/C4+nykKpkxMxYugvVc/DgmH9gQbHDMKhPW+q8rr2Hz6Cp5eLZZApyROwpcp75mLl8pU6PJo8A99+d0vVPPFxsdi7U30m+tuH5/FY2lN32SdaYEgGojBKWaXLFVpUGOYXV6gOHoAuCw0fEqP6PTUWDAkgCqOUVbpcQS1db+3Zj/dP/plsPoqzEKBPhw/dA4jCKBXxuhxQ37qu1l9D2dpNZPMBdFlIjw4fugYQhVEqm3QVlVWioaGRdE6ALgtp3eFD1wBSa5QCcknXwZqjOPQe+wcTeaDKQlp3+NAtgCiMUpmky1HfzEvS+EcxcgRbE02qLKRlhw9dAojCKJVNuhz1zTwEBgagvPg5PJs5j+l5qixktVpRVpSreh6Xc2syqxNUnyiVSbqU9c2s5C9fjL59opA4bjQGDujPNIYqC2nV4UPzAKIwSmWSLlf1zSz8/IFoZP50I7JYLFiSkc40jioLAdp0+NA0gCiMUtmky119sycsFgsqywrueuM0bepjzBcKqix038+ikJE+k2QuB5oFENUnSmWSLk/1zZ6YnfY44uNi7/qdv58fMtJnMY2nzELUHT40CyAKo1Qm6WKpb3aF3R6KVfmu3fF5T6YhNCSYaR6qLETd4UOTAKL4RKls0sVS3+yK0oIcdAsPc/lacNcumDuL7dOllFmIssMHeQBRfaJUJuniqW92Ji52KGalTfH4zOIFc9G5M9vBlioL2WxWrCleQTIXeQBRGKUySRdvfbMDP5sNL5UWerVtevbohmlTJjHNSZmFqDp8kAYQhVEqm3SJ1DcDwOKMuXhw0ECmZ5dmPgWrle1PQZWFAJoOH2QBRGGUAnJJl2h9c1TvCOQtzWR+Prp/P0wcm8D0LGUWoujwQRZAFEapTNKlpr75pdICdAkK4hqznKNJAmUWUtvhgySAKIxS2aRr6/ZdQvXNSeMfReK40dzjhg+JYTZZKbOQ2g4fqgOIqvWuTNJ1+Uod1m7czD3OYZaKwmqyArRZSE2HD1UBRGWUyiRdgHh9s8MsFYXHZKXMQmo6fKgKIAqjVDbpEq1vdjZLReExWQHaLCTa4UM4gCiMUkAu6RKtb3ZllorCY7JSZiFArMOHUABRGaWySZdofbMrs1QUHpMVoM1CIh0+hAKIwiiVTbpE65s9maWi8Jis1FmIt8MHdwBRtd6VSbpE65sBz2apKDwmK0CbhXg7fHAFEJVRKpt0idQ3A2xmqSg8Jit1FuLp8MEVQBRGqWzSJVrfzGqWisJjsgK0WYinwwdzAFG13pVJukTrmwE+s1QUHpOVOgulTk5EXKz3d8aZdkdllMomXSL1zQC/Wergq6v1yFxWgPziCqbyEB6TFaDNQhaLBaVFeV7/5kwBRGGUyiZdovXNAL9Z2traiu1v7cWoCVNx4N0j2P7WXszJWIbGxiavY3lMVuosxNLhw2sAURilgFzSJVrfDPCbpec/+hiPzZh/jz1y4oNTSJqWjk8ufeZxPI/JCtBmIcB7hw+PAURllMomXaL1zTxmaXPzf1CxoQqJqXNw9sPzLp/57PMvMPmJBTjxwSmPc/GYrNRZyFuHD7cBRGWUyiZdovXNALtZeuTYSYxKnIZXXt+GlhbPWa6xsQmzF2ah+s3fu32Gx2QF6LOQpw4fbgOI6jtKZZIu0fpmgM0sdRyS05/OxpUvv2Keu6WlFcVrNrg9XPOarNRZyFOHD5cBRGWUyiZdovXN3sxS5SFZFE+Hax6TFaDPQu46fNwTQFRGqWzSJVrfDHg2S90dkkVxd7jmNVmps5C7Dh/3BBDVd5TKJF1q6pvdmaUsh2RR3B2ueUxWgD4LuerwcVcAURmlskmXaH0z4Nos5Tkki+LqcM1rslJnIeDeDh/t3xsfGBiAt7f9VvX//Os3GjA3Mxu3mpu5x4aH2bGjugpBQYGq9uDM5St1WLQ0H7d/+IF7bFzsUFSUPN/+buxXV+uRW1iOtZs24+bNb8n26I62tjYcO1GLr6/WY0xCPGxWKwYNfABbd+xCS0sL0xxfXKnDzOl03+JjDw1BU9NNnDl7DoBTBqL6jlKZpAsQr292NkupDsmiOB+ueU1WLbKQc4cPK0BnlMomXWr6NzvMUupDsijOh2sekxWgPws5d/iwDByW0Pb+obdJvK6EpDSh7BMeZseJmj3k9c0Jk9KESlSjekfgvX078NrWHXi1+neanXNECA0NwRtV67B1+y7UHD3OPG7vzi1kZbfAj+9djUuZBSuFUQrIJ10rV68V7t/8SPxITEydo+khWZTGxiY8uXAp9zmROgvZbFaUFOYY92UrJh0Dw79wzsS3MQPIRBVmAJmowgwgE1WYAWSiCjOATFRhBpCJKswAMlHFfwFCyH85ACy1xAAAAABJRU5ErkJggg==";
const wrap64=s=>s.match(/.{1,76}/g).join("\r\n");
const b64=s=>wrap64(Buffer.from(s,"utf8").toString("base64"));
const escapeHtml=s=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
function buildMessage(owner,recipient,origin,sender){
  if(!addressPattern.test(recipient)||!addressPattern.test(owner)||!addressPattern.test(sender))throw Error("Invalid invitation address.");
  const link=origin+"/?membership=invite";
  const body="You've been invited to SUMMITS.\n\n"+owner+" has invited you to share their SUMMITS Premium membership.\n\nJoin the expedition: "+link+"\nSign in with Google using the email address that received this invitation. No payment is required to accept.\n\nIf you weren't expecting this invitation, you can ignore it.\n\nSUMMITS | An interactive mountain atlas";
  const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:#101722;color:#e7edf2;font-family:Arial,sans-serif"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#101722"><tr><td align="center" style="padding:32px 12px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#172331;border:1px solid #3b4b5d;border-radius:16px"><tr><td align="center" style="padding:30px 24px 22px;border-bottom:1px solid #3b4b5d"><img src="cid:summits-mark" width="72" height="51" alt="SUMMITS mountain logo" style="display:block;margin:0 auto 12px;border:0"><div style="font-size:19px;letter-spacing:5px;font-weight:bold;color:#ffffff">SUMMITS</div><div style="margin-top:8px;font-size:12px;color:#dfbd77;letter-spacing:2px">AN INTERACTIVE MOUNTAIN ATLAS</div></td></tr><tr><td style="padding:34px 28px 10px"><div style="font-size:13px;color:#dfbd77;letter-spacing:2px;font-weight:bold">YOUR INVITATION</div><h1 style="font-family:Georgia,serif;font-size:34px;line-height:1.15;color:#f5f1e8;margin:12px 0 20px;font-weight:normal">The next summit awaits.</h1><p style="font-size:16px;line-height:1.65;color:#e7edf2;margin:0 0 18px"><strong style="color:#fff;overflow-wrap:anywhere">${escapeHtml(owner)}</strong> has invited you to share their SUMMITS Premium membership.</p><p style="font-size:15px;line-height:1.6;color:#c4d0dc;margin:0 0 26px">Explore the world’s mountains, learn at your own pace, and discover what lies beyond the next ridge.</p><table role="presentation" cellspacing="0" cellpadding="0"><tr><td bgcolor="#e3bf72" style="border-radius:8px"><a href="${escapeHtml(link)}" style="display:inline-block;padding:15px 24px;color:#172331;font-size:15px;font-weight:bold;text-decoration:none">Join the expedition</a></td></tr></table><p style="margin:22px 0 0;font-size:14px;line-height:1.55;color:#c4d0dc">Sign in with Google using the email address that received this invitation. No payment is required to accept.</p></td></tr><tr><td style="padding:25px 28px 30px"><div style="border-top:1px solid #3b4b5d;padding-top:20px;font-size:12px;line-height:1.6;color:#aab9c8">If you weren't expecting this invitation, you can ignore it.<br><strong style="color:#e7edf2">SUMMITS</strong> · Every mountain has a story.</div></td></tr></table></td></tr></table></body></html>`;
  const alt="summits-alt-"+randomUUID(),related="summits-related-"+randomUUID();
  return Buffer.from([
    "From: SUMMITS <"+sender+">",
    "To: "+recipient,
    "Subject: Your invitation to SUMMITS",
    "MIME-Version: 1.0",
    'Content-Type: multipart/alternative; boundary="'+alt+'"',
    "",
    "--"+alt,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",b64(body),
    "--"+alt,
    'Content-Type: multipart/related; boundary="'+related+'"; type="text/html"',
    "",
    "--"+related,
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",b64(html),
    "--"+related,
    'Content-Type: image/png; name="summits-mark.png"',
    "Content-Transfer-Encoding: base64",
    "Content-ID: <summits-mark>",
    'Content-Disposition: inline; filename="summits-mark.png"',
    "",wrap64(logoPng),
    "--"+related+"--",
    "--"+alt+"--",""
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
