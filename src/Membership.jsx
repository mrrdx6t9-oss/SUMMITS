import React,{useEffect,useState} from "react";

export async function memberRequest(payload){
  const r=await fetch("/api/member",{credentials:"same-origin",cache:"no-store",signal:AbortSignal.timeout(15000),...(payload?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}:{})});
  const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||"Membership service unavailable.");
  return data;
}
export function Membership({member,onChange,onLearning,onError,busy,setBusy}){
  const [email,setEmail]=useState(""),[name,setName]=useState("");
  const [rename,setRename]=useState("");
  const profiles=Object.entries(member.profiles||{}),accounts=Object.entries(member.accounts||{});
  const owner=member.role==="owner";
  const active=member.active;
  async function mutate(payload){
    if(busy)return;
    setBusy(true);onError("");
    try{const result=await memberRequest(payload);onChange(payload.action==="logout"?null:result);return true}
    catch(e){onError(e.message);return false}
    finally{setBusy(false)}
  }
  return <section className="membership-panel" aria-label="Premium membership">
    <div className="membership-heading"><div><small>YOUR MEMBERSHIP</small><h2>{member.plan==="permanent"?"Permanent":member.plan.replaceAll("-"," ")}</h2></div><button type="button" className="premium-secondary" disabled={busy} onClick={()=>mutate({action:"logout"})}>Sign out</button></div>
    <p>{member.email} · {owner?"Owner":"Authorized account"}</p>
    <p role="status">{active?(member.expiresAt===0?"Lifetime access":"Active until "+new Date(member.expiresAt).toLocaleString()):"Membership expired"}</p>
    <div className="membership-counts"><span>{member.accountCount} / {member.devices} Google accounts</span><span>{profiles.length} / {member.profileLimit} learning profiles</span></div>
    {active&&<>
      {owner&&<div className="membership-group"><h3>Authorized Google accounts</h3>
        {accounts.map(([slot,account])=><div key={slot} className="membership-row"><span>{account.email}<small>{account.role==="owner"?"Owner":account.verified?"Verified":"Awaiting Google sign-in"}</small></span>{account.role!=="owner"&&<button type="button" className="premium-secondary" disabled={busy} onClick={()=>mutate({action:"remove",slot})}>Remove</button>}</div>)}
        <form className="membership-form" onSubmit={async e=>{e.preventDefault();if(await mutate({action:"invite",email}))setEmail("")}}><label htmlFor="member-email">Invite Google account</label><div><input id="member-email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required disabled={busy||member.accountCount>=member.devices}/><button className="premium-secondary" disabled={busy||member.accountCount>=member.devices}>Invite</button></div><small>Each account may use one active session. Invited users sign in with their own Google account.</small></form>
      </div>}
      <div className="membership-group"><h3>Learning profiles</h3>
        {profiles.map(([profileId,profile])=><div className="membership-row" key={profileId}><span>{profile.name}<small>{profile.correct} / {profile.attempted} correct</small></span><button type="button" className="premium-secondary" aria-pressed={member.selectedProfile===profileId} disabled={busy||member.selectedProfile===profileId} onClick={()=>mutate({action:"select-profile",profileId})}>{member.selectedProfile===profileId?"Selected":"Choose"}</button></div>)}
        {owner&&<><form className="membership-form" onSubmit={async e=>{e.preventDefault();if(await mutate({action:"create-profile",name}))setName("")}}><label htmlFor="member-profile">Create learning profile</label><div><input id="member-profile" maxLength={40} value={name} onChange={e=>setName(e.target.value)} required disabled={busy||profiles.length>=member.profileLimit}/><button className="premium-secondary" disabled={busy||profiles.length>=member.profileLimit}>Create</button></div></form>
        <form className="membership-form" onSubmit={async e=>{e.preventDefault();if(await mutate({action:"rename-profile",profileId:member.selectedProfile,name:rename}))setRename("")}}><label htmlFor="member-rename">Rename selected profile</label><div><input id="member-rename" maxLength={40} value={rename} onChange={e=>setRename(e.target.value)} required disabled={busy}/><button className="premium-secondary" disabled={busy}>Rename</button></div></form></>}
      </div>
      <button type="button" className="premium-primary" disabled={busy} onClick={onLearning}>Continue Learning</button><p>Guided Tour content is not available yet.</p>
    </>}
  </section>;
}
