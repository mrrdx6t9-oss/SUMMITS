import React, { useState, useEffect, useLayoutEffect, useCallback, useRef } from "react";
import { AboutContact } from "./AboutContact";
import { PremiumGateway } from "./PremiumGateway";

export async function pebbleRequest(payload) {
  const response = await fetch("/api/pebble", {
    credentials:"same-origin", cache:"no-store",
    ...(payload ? {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)} : {}),
    signal:AbortSignal.timeout(55000),
  });
  const data = await response.json().catch(()=>({}));
  if (!response.ok) {
    const error = new Error(data.error || "Pebble service is unavailable.");
    error.expired = data.expired === true;
    throw error;
  }
  return data;
}

export function timeText(ms) {
  if(ms===Infinity)return "∞";
  const seconds=Math.max(0,Math.ceil(ms/1000));
  return String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
}

export function TrialGate({children}) {
  const [access,setAccess]=useState(null);
  const [premiumIntent,setPremiumIntent]=useState(()=>{
    const u=new URL(window.location.href),result=u.searchParams.get("membership");
    if(!result)return null;
    u.searchParams.delete("membership");window.history.replaceState(null,"",u.pathname+u.search+u.hash);
    return {mode:"access",season:"winter",authResult:result};
  });
  const [freeLearningRequest,setFreeLearningRequest]=useState(0);
  const [remaining,setRemaining]=useState(0);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const deadline=useRef(0);
  const active=useRef(false);
  const version=useRef(0);
  const lockRef=useRef(null);
  const appLaunch=useRef(new URLSearchParams(location.search).get("workspace")==="learning");
  const unlocking=useRef(false);
  const apply=useCallback((data)=>{
    const duration=data.unlimited===true ? Infinity : Math.max(0,data.expiresAt-data.serverNow);
    deadline.current=performance.now()+duration;
    setRemaining(duration);
    active.current=data.active===true && duration>0;
    setAccess(data);
    setError("");
  },[]);
  const refresh=useCallback(async ()=>{
    if(unlocking.current)return;
    const token=++version.current;
    try {
      const data=await pebbleRequest();
      if (version.current===token) apply(data);
    } catch(e) {
      if(version.current!==token)return;
      setError(e.message);
      // Existing access retains only the already-confirmed server deadline.
      if(!active.current) setAccess(null);
    }
  },[apply]);
  useEffect(()=>{
    refresh();
    const sync=()=>{if(!document.hidden)refresh()};
    document.addEventListener("visibilitychange",sync);
    window.addEventListener("focus",sync);
    const interval=setInterval(()=>{
      const ms=Math.max(0,deadline.current-performance.now());
      setRemaining(prev=>Math.ceil(prev/1000)===Math.ceil(ms/1000)?prev:ms);
      if(active.current && ms===0) {
        active.current=false;
        setAccess(prev=>prev?{...prev,active:false}:prev);
        refresh();
      }
    },250);
    const poll=setInterval(refresh,30000);
    return ()=>{clearInterval(interval);clearInterval(poll);document.removeEventListener("visibilitychange",sync);window.removeEventListener("focus",sync);version.current++};
  },[refresh]);

  useLayoutEffect(()=>{
    if(access && !access.active){document.title="SUMMITS — Interactive Mountain Atlas by Ritam Bag";if(!premiumIntent&&!lockRef.current?.contains(document.activeElement))lockRef.current?.focus();}
  },[access?.active,premiumIntent]);

  const unlock=async(e)=>{
    e.preventDefault();if(unlocking.current)return;
    const code=String(new FormData(e.currentTarget).get("code")||"").trim();
    if(!code){setError("Enter the access code.");return;}
    unlocking.current=true;setError("");setBusy(true);
    const token=++version.current;
    try {
      const data=await pebbleRequest({action:"unlock",code});
      if(version.current===token)apply(data);
    } catch(e){if(version.current===token)setError(e.message);}
    finally {unlocking.current=false;setBusy(false);}
  };

  const activeAccess=Boolean(access?.active&&remaining>0);
  useEffect(()=>{
    if(!access||!appLaunch.current||premiumIntent?.authResult)return;
    appLaunch.current=false;
    if(activeAccess&&access.member?.active){setFreeLearningRequest(n=>n+1);setPremiumIntent(null);}
    else setPremiumIntent({mode:"learning",season:"winter"});
  },[access,activeAccess,premiumIntent?.authResult]);
  return <>{activeAccess?children({remaining,access,refresh,openPremium:setPremiumIntent,freeLearningRequest}):<main ref={lockRef} tabIndex="-1" className="trial-lock" aria-labelledby="trial-title">
    <div className="trial-card">
      <a className="trial-brand" href="#home"><img src="./mark.svg" alt="" width="44" height="33"/> SUMMITS</a>
      <div className="trial-symbol" aria-hidden="true"><svg width="34" height="34" viewBox="0 0 24 24"><path fill="currentColor" d="m2 6 5.4 4.8L12 3l4.6 7.8L22 6l-2.7 12H4.7L2 6ZM5 20h14v2H5z"/></svg></div>
      <h1 id="trial-title">{access ? (access.extended ? "Your access has ended." : "Your trial has ended.") : error ? "Access unavailable." : "Opening the atlas."}</h1>
      {access ? <>
        <p className="trial-clock">00:00</p>
        <>
          <p>Enter an unused access code supplied by the project team to continue exploring.</p>
          <form onSubmit={unlock} className="trial-form">
            <label htmlFor="trial-code">Access code</label>
            <input id="trial-code" name="code" type="password" maxLength={100} autoComplete="off" required/>
            <button type="submit" disabled={busy}>{busy?"Checking…":"Unlock access"}</button>
          </form>
        </>
      </>: <p>{error?"The access service needs attention. Please try again later.":"Preparing your three-minute experience…"}</p>}
      {error&&<p role="alert" className="pebble-error">{error}</p>}
      {!access&&error&&<button className="trial-retry" onClick={refresh}>Try again</button>}
      <button type="button" className="trial-premium-button" onClick={()=>setPremiumIntent({mode:"access",season:"winter"})}>Explore Premium</button>
      <a href="/downloads.html" className="trial-download-link">Free FOUR SEASONS downloads ↗</a>
      <div className="trial-public-guide"><a href="/discover.html">Read the public mountain guide ↗</a><p>Explore the peaks, mountain formation and biodiversity without signing in.</p></div><AboutContact feedbackOnly/><small>Interactive mountain atlas · Ritam Bag</small>
    </div>
  </main>}
    {premiumIntent&&<PremiumGateway intent={premiumIntent} access={access} remaining={remaining} onClose={()=>setPremiumIntent(null)} onMembershipChange={refresh} onLearning={async()=>{await refresh();setPremiumIntent(null);setFreeLearningRequest(n=>n+1)}} onFree={mode=>{if(!activeAccess)return;setPremiumIntent(null);if(mode==="learning")setFreeLearningRequest(n=>n+1);}}/>}
  </>;
}

