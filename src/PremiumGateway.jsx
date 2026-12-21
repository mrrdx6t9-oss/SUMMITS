import React, { useEffect, useRef, useState } from "react";
import "./premium.css";
import {Membership,memberRequest} from "./Membership";

const usd=cents=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:0,maximumFractionDigits:2}).format(cents/100);
const inr=paise=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",minimumFractionDigits:0,maximumFractionDigits:2}).format(paise/100);
const clock=ms=>ms===Infinity?"Unlimited":`${String(Math.floor(Math.max(0,Math.ceil(ms/1000))/60)).padStart(2,"0")}:${String(Math.max(0,Math.ceil(ms/1000))%60).padStart(2,"0")}`;
const duration=p=>p.durationUnit==="forever"?"Lifetime":p.durationUnit==="current"?"Current access":`${p.durationCount} ${p.durationUnit}${p.durationCount===1?"":"s"}`;

async function premiumRequest(payload){
  const response=await fetch("/api/premium",{credentials:"same-origin",cache:"no-store",signal:AbortSignal.timeout(15000),...(payload?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}:{})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(data.error||"Premium service is unavailable.");
  return data;
}

function TestQr({qr,onRegenerate}){
  const canvas=useRef(null);
  const [now,setNow]=useState(Date.now());
  const [standard,setStandard]=useState(false);
  useEffect(()=>{
    setNow(Date.now());
    const timer=setInterval(()=>setNow(Date.now()),1000);
    return ()=>clearInterval(timer);
  },[qr]);
  const expired=now>=qr.expiresAt;
  useEffect(()=>{
    if(expired||!canvas.current)return;
    const ctx=canvas.current.getContext("2d");
    const size=qr.matrix.length, scale=6, quiet=4;
    canvas.current.width=canvas.current.height=(size+quiet*2)*scale;
    // Match the coffee portrait QR. Keep modules crisp and preserve the quiet zone.
    const tone=getComputedStyle(canvas.current).getPropertyValue("--tone").trim()||"#a4e4ff";
    ctx.fillStyle=standard?"#fff":"#080e1b";ctx.fillRect(0,0,canvas.current.width,canvas.current.height);
    ctx.fillStyle=standard?"#111":tone;
    qr.matrix.forEach((row,y)=>[...row].forEach((bit,x)=>{if(bit==="1")ctx.fillRect((x+quiet)*scale,(y+quiet)*scale,scale,scale)}));
  },[qr,expired,standard]);
  return <div className="premium-qr-panel" aria-label="Test QR checkout">
    <div className="premium-qr-copy">
      <span className="premium-qr-status">TEST MODE · NO REAL PAYMENT</span>
      <strong>{qr.planName} · {inr(qr.amountPaise)}</strong>
      <p>{expired?"Test QR expired. Generate another to continue.":"Scan with your camera or a normal QR reader to inspect the test amount. PhonePe and other payment scanners will reject this non-payable QR."}</p>
      <small>Reference: {qr.reference}</small>
      {!expired&&<span className="premium-qr-clock">Expires in {clock(qr.expiresAt-now)}</span>}
      <div className="premium-qr-buttons">
        <button type="button" className="premium-secondary" onClick={onRegenerate}>Generate new test QR</button>
        {!expired&&<button type="button" className="premium-secondary" aria-pressed={standard} onClick={()=>setStandard(v=>!v)}>{standard?"Seasonal QR":"Standard QR"}</button>}
      </div>
    </div>
    {!expired&&<div className="premium-qr-frame" data-standard={standard}><canvas ref={canvas} role="img" aria-label="Scannable test QR, no real payment"/></div>}
  </div>;
}

export function PremiumGateway({intent,access,remaining,onClose,onFree,onMembershipChange,onLearning}){
  const dialog=useRef(null),alive=useRef(true),appliedCode=useRef("");
  const [qr,setQr]=useState(null);
  const [account,setAccount]=useState(access?.member||null),[authEnabled,setAuthEnabled]=useState(false),[checkingMember,setCheckingMember]=useState(true);
  const [catalog,setCatalog]=useState(null),[quote,setQuote]=useState(null),[selected,setSelected]=useState("temporary-i"),[code,setCode]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
  useEffect(()=>{
    alive.current=true;
    const node=dialog.current;
    node.showModal();
    return ()=>{alive.current=false;if(node.open)node.close()};
  },[]);
  async function load(){
    setLoading(true);setError("");
    try{const data=await premiumRequest();if(alive.current)setCatalog(data)}
    catch(e){if(alive.current)setError(e.message)}
    finally{if(alive.current)setLoading(false)}
  }
  useEffect(()=>{
    load();
    memberRequest().then(data=>{if(alive.current){setAccount(data.member);setAuthEnabled(data.enabled)}}).catch(()=>{}).finally(()=>{if(alive.current)setCheckingMember(false)});
  },[]);
  async function signIn(claim=false){
    if(busy||!authEnabled)return;
    setBusy(true);setError("");
    try{
      const result=await memberRequest({action:"start",code:claim?appliedCode.current:""});
      window.location.assign(result.url);
    }catch(e){if(alive.current)setError(e.message);setBusy(false)}
  }
  function memberChanged(next){
    setAccount(next);onMembershipChange?.();if(!next&&account?.active)onClose();
  }
  const plans=quote?.plans||catalog?.plans||[];
  const plan=plans.find(p=>p.id===selected);
  const current=Boolean(access?.active&&remaining>0&&!access?.member);
  const master=quote?.discountPercent===100;
  async function apply(e){
    e.preventDefault();if(busy||!catalog||!code.trim())return;
    setBusy(true);setError("");setQuote(null);setQr(null);appliedCode.current="";
    try{
      const data=await premiumRequest({action:"quote",code});
      if(!alive.current)return;
      setQuote(data);appliedCode.current=code;if(data.selectedPlan)setSelected(data.selectedPlan);
      setCode("");
    }catch(e){if(alive.current)setError(e.message)}
    finally{if(alive.current)setBusy(false)}
  }
  async function generateQr(){
    if(busy||!plan||plan.id==="free"||master)return;
    setBusy(true);setError("");setQr(null);
    try{
      const data=await premiumRequest({action:"test-qr",planId:plan.id,code:appliedCode.current});
      if(!alive.current)return;
      if(data.mode!=="test"||data.planId!==plan.id||data.currency!=="INR"||data.amountPaise!==plan.quotedPaise||!Array.isArray(data.matrix))throw Error("Price changed. Reopen Premium to refresh your quote.");
      setQr(data);
    }catch(e){if(alive.current)setError(e.message)}
    finally{if(alive.current)setBusy(false)}
  }
  const memberOnly=Boolean(account?.active)||checkingMember&&(intent.mode==="membership"||intent.authResult==="signed-in");
  return <dialog ref={dialog} data-season={intent.season||"winter"} className="premium-gateway" aria-labelledby="premium-title" data-lenis-prevent onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===dialog.current)onClose()}}>
    <div className="premium-shell">
      <div className="premium-top">
        <div><div className="premium-kicker">SUMMITS / {intent.mode==="learning"?"LEARNING":intent.mode==="tour"?"TOUR":"EXPEDITION ACCESS"}</div><h1 id="premium-title">{memberOnly?<>Your <em>Membership.</em></>:<>Explore <em>Premium.</em></>}</h1></div>
        <button className="premium-close" type="button" onClick={onClose} aria-label="Close premium">×</button>
      </div>
      {intent.authResult&&!["signed-in","invite"].includes(intent.authResult)&&<p role="alert" className="premium-error">{intent.authResult==="no-membership"?"No membership found for this Google account. Use an eligible code or ask the owner to invite you.":"Google sign-in could not complete. Try again."}</p>}
      {account&&<Membership member={account} onChange={memberChanged} onLearning={onLearning} onError={setError} busy={busy} setBusy={setBusy}/>}
      {memberOnly&&!account&&<p role="status">Opening your membership…</p>}
      {memberOnly&&error&&<p className="premium-error" role="alert">{error}</p>}
      {!memberOnly&&<>
      <p className="premium-intro">Choose your expedition pass. Unlock Learning and guided Tours.</p>
      {loading&&<p role="status">Loading plans…</p>}
      {!loading&&!catalog&&<button className="premium-secondary" type="button" onClick={load}>Try again</button>}
      {plans.length>0&&<div className="premium-plans" role="group" aria-label="Premium plans">
        {plans.map(p=><button type="button" key={p.id} className={"premium-plan "+(p.id==="permanent"?"lifetime":"")} aria-pressed={selected===p.id} onClick={()=>{setSelected(p.id);setQr(null);setError("")}} disabled={busy||(master&&p.id!=="permanent"&&p.id!=="free")}>
          <span className="premium-plan-name">{p.name}{p.id==="permanent"&&<span aria-hidden="true">✧</span>}</span>
          <span className="premium-price">{p.discountPercent>0&&<del>{usd(p.priceCents)}</del>}{usd(p.quotedCents)}</span>
          <span className="premium-duration">{duration(p)}</span>
          {p.id==="free"?<span className="premium-free-status" aria-live="off">{access===null?"Checking access…":access?.member?"Premium active":current?clock(remaining):"Expired"}<small>{current?"Current access":"Free trial status"}</small></span>:<><span className="premium-inr">{inr(p.quotedPaise)} checkout</span><span className="premium-limits">{p.devices} {p.devices===1?"device":"devices"}<br/>{p.profiles} learning {p.profiles===1?"profile":"profiles"}</span></>}
        </button>)}
      </div>}
      {catalog&&<form className="premium-discount" onSubmit={apply}>
        <label htmlFor="premium-code">Special expedition code</label>
        <div><input id="premium-code" type="password" value={code} onChange={e=>setCode(e.target.value)} maxLength={100} autoComplete="off" placeholder="Enter code" disabled={busy}/><button className="premium-secondary" type="submit" disabled={busy||!code.trim()}>{busy?"Checking…":"Apply"}</button></div>
        {quote&&<p className="premium-success" role="status">{master?(quote.ownerMaster?"Owner master pass accepted. Sign in with the approved Google account.":"Permanent pass discount accepted. Google sign-in is required to claim it."):`${quote.discountPercent}% discount applied.`} <button type="button" className="premium-text-link" disabled={busy} onClick={()=>{setQuote(null);setQr(null);setError("");appliedCode.current=""}}>Remove</button></p>}
      </form>}
      {error&&<p className="premium-error" role="alert">{error}</p>}
      {plan&&<div className="premium-checkout">
        <div><strong>{plan.name}</strong><div className="premium-total">{plan.id==="free"?"Current free access":`${usd(plan.quotedCents)} · ${inr(plan.quotedPaise)}`}</div></div>
        {plan.id==="free"?<button className="premium-primary" type="button" disabled={!current} onClick={()=>onFree(intent.mode)}>Continue free{intent.mode==="learning"?" Learning":""}</button>:master?<div className="premium-provider-group"><button type="button" className="premium-primary" disabled={busy||!authEnabled||Boolean(account&&(account.role!=="owner"||(account.plan==="permanent"&&!quote.ownerMaster)))} onClick={()=>signIn(true)}>Claim with Google</button><small>{authEnabled?"Sign in to claim the pass.":"Google account setup is pending. No pass has been granted."}</small></div>:<div className="premium-provider-group"><span>UPI QR · Pay in INR</span><button className="premium-primary" type="button" disabled={busy} onClick={generateQr}>{busy?"Please wait…":"Generate test QR"}</button><small>Merchant setup pending. Test QR only; no payment collected.</small></div>}
      </div>}
      {qr&&<TestQr qr={qr} onRegenerate={generateQr}/>}
      <div className="premium-returning"><span>Already a premium member?</span><button type="button" className="premium-secondary" disabled={busy||!authEnabled||Boolean(account)} onClick={()=>signIn(false)}>Sign in with Google</button><small>{account?"Signed in":authEnabled?"Use your purchase or invited Google account.":"Account setup pending."}</small></div>
      </>}
    </div>
  </dialog>;
}
