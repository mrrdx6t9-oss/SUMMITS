import React, { useEffect, useId, useRef, useState } from "react";
import { pages } from "./data";
import { initialPrefs, initialProgress, nextPractice, storePrefs, storeProgress } from "./learning";
import { pebbleRequest, timeText } from "./TrialGate";
import {memberRequest} from "./Membership";
import "./learning-dashboard.css";
const Expedition=React.lazy(()=>import("./expedition/Expedition.jsx"));

export function Crown() {
  return <svg className="premium-crown" width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m2 6 5.4 4.8L12 3l4.6 7.8L22 6l-2.7 12H4.7L2 6ZM5 20h14v2H5z"/></svg>;
}

export function PebbleArt({mood="idle",chapter=0,small=false}) {
  const id=useId(), svg=useRef(null);
  const [pose,setPose]=useState(0);
  useEffect(()=>{
    setPose(p=>p+1);
  },[chapter]);
  useEffect(()=>{
    const move=e=>{
      if(!svg.current || e.pointerType==="touch" || matchMedia("(prefers-reduced-motion: reduce)").matches)return;
      const r=svg.current.getBoundingClientRect();
      const dx=Math.min(3,Math.max(-3,(e.clientX-r.x-r.width/2)/90));
      const dy=Math.min(2,Math.max(-2,(e.clientY-r.y-r.height/2)/90));
      svg.current.style.setProperty("--look-x",dx+"px");svg.current.style.setProperty("--look-y",dy+"px");
    };
    window.addEventListener("pointermove",move,{passive:true});
    return ()=>window.removeEventListener("pointermove",move);
  },[]);
  const mouth=mood==="sad"?"M45 62 Q54 54 63 62":mood==="thinking"?"M50 60 L59 60":mood==="speaking"?"M49 58 Q55 54 61 58 Q55 68 49 58":"M47 58 Q55 67 63 58";
  return <svg ref={svg} className={"pebble-art pebble-chapter-"+chapter+(small?" tiny":"")} data-mood={mood} viewBox="0 0 108 104" aria-hidden="true">
    <defs><linearGradient id={id} x1="0" y1="0" x2=".9" y2="1"><stop className="pebble-light"/><stop offset="1" className="pebble-dark"/></linearGradient></defs>
    <ellipse className="pebble-shadow" cx="54" cy="91" rx="31" ry="5"/>
    <g className="pebble-motion" key={pose}>
      <g className="pebble-legs" fill={"url(#"+id+")"}><rect className="pebble-leg left" x="29" y="73" width="15" height="16" rx="7"/><rect className="pebble-leg right" x="64" y="73" width="15" height="16" rx="7"/></g>
      <path fill={"url(#"+id+")"} d="M12 59C9 40 19 20 42 13C58 8 76 13 88 25C101 38 103 58 93 70C84 82 69 83 51 83C33 83 16 78 12 59Z"/>
      <g className="pebble-eyes" fill="#17231f"><ellipse cx="39" cy="47" rx="5.1" ry={mood==="thinking"?2.4:6.2}/><ellipse cx="69" cy="47" rx="5.1" ry={mood==="thinking"?2.4:6.2}/></g>
      <path className="pebble-mouth" d={mouth} fill="none" stroke="#17231f" strokeWidth="3" strokeLinecap="round"/>
    </g>
  </svg>;
}

function Panel({mode,full,onClose,children}) {
  const node=useRef(null);
  useEffect(()=>{
    const dialog=node.current;
    dialog.showModal();
    return ()=>{if(dialog.open)dialog.close()};
  },[]);
  return <dialog ref={node} className={"pebble-panel "+(full?"pebble-full ":"")+(mode==="tour"?"pebble-tour-panel":mode==="learning"?"fs-fullscreen":"")} aria-labelledby="pebble-panel-title" data-lenis-prevent
    onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===node.current)onClose()}}>
    <div className="pebble-panel-inner">{children}</div>
  </dialog>;
}

function InlineSources({message}) {
  const refs=(message.citations||[]).filter(c=>Number.isInteger(c.end)&&c.end>0&&c.end<=message.content.length).sort((a,b)=>a.end-b.end);
  const spans=[];
  let pos=0;
  refs.forEach((c,i)=>{
    spans.push(<React.Fragment key={i}>{message.content.slice(pos,c.end)}<a className="pebble-citation" href={c.url} target="_blank" rel="noreferrer" aria-label={"Source "+(i+1)+": "+c.title}>[{i+1}]</a></React.Fragment>);
    pos=c.end;
  });
  spans.push(message.content.slice(pos));
  return <>{message.researchRequested&&<p className="pebble-muted" role="status">{message.researched?"Web-researched answer":"Web research did not return verified citations for this answer. It may rely on model knowledge."}</p>}<p className="pebble-answer">{spans}</p>
    {refs.length>0&&<div className="pebble-sources"><strong>Sources</strong>{refs.map((c,i)=><a href={c.url} key={i} target="_blank" rel="noreferrer">{i+1}. {c.title} ↗</a>)}</div>}
    {message.suggestions&&<iframe title="Google Search suggestions" className="google-suggestions" sandbox="allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer" srcDoc={'<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data: https:; base-uri \'none\'; form-action \'none\'"><base target="_blank">'+message.suggestions}/>}
  </>;
}

function LearningDashboard({member,profile,progress,next,go,onManage,quota}){
  const total=pages.length,explored=progress.visited.length,completion=Math.round(explored/total*100);
  const accuracy=progress.attempted?Math.round(progress.correct/progress.attempted*100):0;
  return <div className="summit-dashboard">
    <section className="summit-learning-hero">
      <div className="summit-hero-copy"><span className="summit-eyebrow">SUMMITS / LEARNING</span>
        <h3>Every ascent<br/> <em>begins here.</em></h3>
        <p>Welcome, {profile}. Your mountain classroom awaits.</p>
        <div className="summit-hero-actions"><button className="pebble-primary" onClick={()=>document.getElementById("learning-practice")?.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}>Start practice</button><button className="pebble-secondary" onClick={onManage}>Manage membership</button></div>
      </div>
      <div className="summit-pass"><img src="./mark.svg" alt="" width="44" height="33"/><strong>{member.plan==="permanent"?"Permanent":member.plan.replaceAll("-"," ")}</strong><span>{member.expiresAt===0?"Lifetime access":new Date(member.expiresAt).toLocaleDateString(undefined,{dateStyle:"medium"})+" expiry"}</span></div>
    </section>
    <section className="summit-metrics" aria-label="Learning dashboard statistics">
      <div className="summit-metric summit-completion"><div className="summit-ring" style={{"--completion":completion+"%"}}><strong>{completion}%</strong></div><div><small>Journey progress</small><strong>{explored} / {total}</strong><span>Chapters explored</span></div></div>
      <div className="summit-metric"><small>Quiz accuracy</small><strong>{progress.attempted?accuracy+"%":"—"}</strong><span>{progress.correct} correct answers</span><progress value={progress.correct} max={Math.max(1,progress.attempted)} aria-label="Quiz accuracy"/></div>
      <div className="summit-metric"><small>Practice attempts</small><strong>{progress.attempted}</strong><span>Questions completed</span></div>
      <div className="summit-metric"><small>Pebble AI</small><strong>{quota}</strong><span>Requests left today</span></div>
    </section>
    <div className="summit-route">
      <section className="summit-chapters"><h3>Your learning trail</h3><div className="summit-trail-list">{pages.map(name=><button key={name} onClick={()=>go(name)} className={progress.visited.includes(name)?"visited":""}><span aria-hidden="true">{progress.visited.includes(name)?"✓":"◯"}</span><div><strong>{name}</strong><small>{progress.visited.includes(name)?"Explored":"Not explored yet"}</small></div><span aria-hidden="true">↗</span></button>)}</div></section>
      <section className="summit-next"><small>YOUR NEXT ASCENT</small><h3>{next}</h3><p>{explored<total?"Follow the trail to a new chapter.":"Revisit a chapter and deepen your understanding."}</p><button className="pebble-primary" onClick={()=>go(next)}>Explore {next}</button></section>
    </div>
  </div>;
}
function Learning({progress,onAnswer,requestAI,available,busy,error,go,chapter,premiumProfile,member,onManage,quota}) {
  const [topic,setTopic]=useState(chapter===0?"Home":chapter===1?"Formation":"Biodiversity");
  const [question,setQuestion]=useState(()=>nextPractice(topic));
  const [answer,setAnswer]=useState(null);
  const [kind,setKind]=useState("practice");
  const switchTopic=t=>{setTopic(t);setQuestion(nextPractice(t));setAnswer(null);setKind("practice")};
  const generate=async()=>{
    const q=await requestAI({action:"quiz",question:topic});
    if(q?.quiz){setQuestion({...q.quiz,id:"generated"});setAnswer(null);setKind("AI-generated");}
  };
  const select=i=>{
    if(answer!==null)return;
    setAnswer(i);
    onAnswer(i===question.answer);
  };
  const next=pages.find(x=>!progress.visited.includes(x)) || (progress.correct<progress.attempted?"Formation":"Biodiversity");
  return <div className={"pebble-learning"+(member?" premium-learning":"")}>
    {member?<LearningDashboard member={member} profile={premiumProfile||"Explorer"} progress={progress} next={next} go={go} onManage={onManage} quota={quota}/>:<>
    <div className="learning-progress">
      <div><small>Chapters explored</small><strong>{progress.visited.length} / 4</strong><progress value={progress.visited.length} max="4" aria-label="Chapter progress"/></div>
      <div><small>Correct answers</small><strong>{progress.correct} / {progress.attempted}</strong><progress value={progress.correct} max={Math.max(1,progress.attempted)} aria-label="Quiz accuracy"/></div>
    </div>
    <section className="learning-next">
      <small>PERSONALISED RECOMMENDATION</small><h3>Explore {next}</h3><p>{progress.visited.length<4?"Continue with a chapter you haven't visited.":"Revisit a chapter and deepen your understanding."}</p>
      <button className="pebble-secondary" onClick={()=>go(next)}>Open {next} ↗</button>
    </section>
    </>}
    <section className="learning-quiz" id="learning-practice">
      <label htmlFor="learning-topic">Quiz topic</label>
      <select id="learning-topic" value={topic} onChange={e=>switchTopic(e.target.value)} disabled={busy}>
        <option>Home</option><option>Formation</option><option>Biodiversity</option>
      </select>
      <div className="quiz-heading"><small>{kind==="practice"?"Practice question":"AI-generated question"} · Multiple choice</small></div>
      <h3>{question.question}</h3>
      <div className="quiz-options">{question.options.map((text,i)=><button key={i} disabled={answer!==null||busy} className={answer!==null?(i===question.answer?"correct":i===answer?"incorrect":""):""} onClick={()=>select(i)}><span>{String.fromCharCode(65+i)}</span>{text}</button>)}</div>
      {answer!==null&&<div className="quiz-feedback" role="status"><strong>{answer===question.answer?"Correct!":"Not quite."}</strong><p>{question.explanation}</p></div>}
      <div className="pebble-actions"><button className="pebble-secondary" onClick={()=>{setQuestion(nextPractice(topic,question.id));setAnswer(null);setKind("practice")}} disabled={busy}>Next practice question</button><button className="pebble-primary" disabled={busy||!available} onClick={generate}>{busy?"Generating…":"Generate AI quiz"}</button></div>
      {error&&<p role="alert" className="pebble-error">{error}</p>}
      {!available&&<p className="pebble-muted">AI quiz generation requires a configured Gemini connection. Practice questions are available.</p>}
    </section>
    <p className="pebble-muted">{premiumProfile?"Learning progress syncs to "+premiumProfile+".":"Learning progress is stored in this browser."} Guided Tours are reserved for a future release.</p>
  </div>;
}

export function Pebble({page,remaining,access,refresh,mode,setMode,onManageMembership}) {
  const [prefs,setPrefs]=useState(initialPrefs),[progress,setProgress]=useState(initialProgress);
  const member=access.member;
  const displayRemaining=member?.active?Infinity:remaining;
  const profileId=member?.selectedProfile;
  const profile=member?.profiles?.[profileId];
  const displayedProgress=profile?{attempted:profile.attempted,correct:profile.correct,visited:Object.keys(profile.visited||{})}:progress;
  const [messages,setMessages]=useState([]),[question,setQuestion]=useState("");
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[full,setFull]=useState(false);
  const [listening,setListening]=useState(false),[speaking,setSpeaking]=useState(false);
  const [quota,setQuota]=useState(access.requestsRemaining);
  const [happy,setHappy]=useState(false);
  const [classicLearning,setClassicLearning]=useState(false);
  useEffect(()=>{if(mode!=="learning")setClassicLearning(false)},[mode]);
  const recognition=useRef(null),log=useRef(null),alive=useRef(true),busyRef=useRef(false);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;recognition.current?.abort();window.speechSynthesis?.cancel()}},[]);
  useEffect(()=>{setQuota(access.requestsRemaining)},[access.requestsRemaining]);
  useEffect(()=>{
    if(profileId){
      if(!profile?.visited?.[pages[page]])memberRequest({action:"progress",profileId,chapter:pages[page]}).then(()=>refresh()).catch(e=>setError(e.message));
    }else setProgress(p=>p.visited.includes(pages[page])?p:{...p,visited:[...p.visited,pages[page]]});
  },[page,profileId]);
  useEffect(()=>{if(!profileId)storeProgress(progress)},[progress,profileId]);
  useEffect(()=>storePrefs(prefs),[prefs]);
  useEffect(()=>{log.current?.scrollTo({top:log.current.scrollHeight,behavior:"instant"})},[messages,busy]);
  useEffect(()=>{setError("");if(!mode){setFull(false);recognition.current?.abort();window.speechSynthesis?.cancel();setListening(false);setSpeaking(false)}},[mode]);
  const available=access.aiAvailable && quota>0;
  const speak=text=>{
    if(!("speechSynthesis" in window))return;
    window.speechSynthesis.cancel();
    const utterance=new SpeechSynthesisUtterance(text);
    utterance.rate=.95;utterance.lang="en-US";
    utterance.onstart=()=>alive.current&&setSpeaking(true);
    utterance.onend=utterance.onerror=()=>alive.current&&setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };
  const listen=()=>{
    if(listening){recognition.current?.stop();return;}
    const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!Speech){setError("Voice input is not supported in this browser. You can type your question instead.");return;}
    try{
      const r=new Speech();recognition.current=r;r.lang="en-US";r.interimResults=false;
      r.onresult=e=>{if(alive.current)setQuestion(q=>(q+" "+e.results[0][0].transcript).trim().slice(0,1200))};
      r.onstart=()=>setListening(true);
      r.onend=()=>setListening(false);
      r.onerror=e=>{setListening(false);if(e.error!=="aborted")setError("Microphone unavailable. Check permission or type your question.")};
      r.start();
    }catch{setError("Voice input could not start.");}
  };
  const requestAI=async(payload)=>{
    if(busyRef.current||!available)return;
    busyRef.current=true;setBusy(true);setError("");
    try{
      const data=await pebbleRequest({...payload,chapter:pages[page],level:prefs.level});
      if(!alive.current)return;
      setQuota(data.requestsRemaining);
      return data;
    }catch(e){
      if(!alive.current)return;
      setError(e.message);
      refresh();
    }finally{busyRef.current=false;if(alive.current)setBusy(false)}
  };
  const send=async(e)=>{
    e?.preventDefault();
    const prompt=question.trim();
    if(!prompt||busyRef.current||!available)return;
    const history=messages.map(({role,content})=>({role,content})).slice(-6);
    setMessages(m=>[...m,{role:"user",content:prompt}]);setQuestion("");
    const result=await requestAI({action:"chat",question:prompt,history,research:prefs.research});
    if(result){
      setMessages(m=>[...m,{role:"assistant",content:result.answer,citations:result.citations,suggestions:result.suggestions,researchRequested:prefs.research,researched:result.researched===true}]);
      if(prefs.voice)speak(result.answer);
    } else if(alive.current) {
      // Keep a failed prompt editable, and avoid including it twice in history.
      setMessages(m=>m.slice(0,-1));setQuestion(prompt);
    }
  };
  const close=()=>setMode(null);
  const go=name=>{close();location.hash=name.toLowerCase()};
  const mood=busy?"thinking":speaking||listening?"speaking":error?"sad":happy?"happy":"idle";
  return <>
    <aside className="pebble-dock" aria-label="Pebble assistant and time remaining">
      <button className="pebble-launch" aria-label="Open Pebble AI assistant" onClick={()=>setMode("chat")}><PebbleArt mood={mood} chapter={page}/><span>Pebble</span></button>
      <span className={"pebble-trial-time "+(displayRemaining<30000?"low":"")} aria-label={member?"Premium access":displayRemaining===Infinity?"Unlimited access":"Trial time remaining"}><span aria-hidden="true">◷ </span>{timeText(displayRemaining)}</span>
    </aside>
    {mode&&<Panel key={mode} mode={mode} full={full||mode==="learning"} onClose={close}>
      <div className="pebble-panel-top">
        <div className="pebble-panel-name"><PebbleArt mood={mood} chapter={page} small/><div><h2 id="pebble-panel-title">{mode==="chat"?"Pebble":mode==="learning"?"Learning":"Tour"}</h2><p>{mode==="chat"?"Mountain companion":mode==="learning"?"Your mountain classroom":"Premium experience"}</p></div></div>
        <div className="pebble-panel-controls"><span className="pebble-countdown" aria-label={displayRemaining===Infinity?"Unlimited access":"Access time remaining"}>{timeText(displayRemaining)}</span>{mode==="chat"&&<button aria-label={full?"Restore assistant size":"Expand assistant"} onClick={()=>setFull(f=>!f)}><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={full?"M4 9h5V4m6 16v-5h5M9 9 4 4m11 11 5 5":"M14 4h6v6m0-6-7 7M10 20H4v-6m0 6 7-7"}/></svg></button>}<button aria-label="Close Pebble panel" onClick={close}>×</button></div>
      </div>
      {mode==="tour"?<div className="pebble-tour">{!member&&<Crown/>}<h3>Guided tours are coming.</h3><p>Your guided expeditions are not available yet.</p><button className="pebble-primary" onClick={()=>setMode("learning")}>Explore Learning</button></div>:
       mode==="learning"?(!classicLearning?<React.Suspense fallback={<div className="fs-loading">Preparing base camp…</div>}><Expedition key={profileId||"guest"} member={member} profileName={profile?.name} quota={quota} onQuota={setQuota} onManage={onManageMembership} legacy={()=>setClassicLearning(true)}/></React.Suspense>:<><div style={{padding:"10px 20px"}}><button className="pebble-secondary" onClick={()=>setClassicLearning(false)}>← Back to expedition</button></div><Learning progress={displayedProgress} premiumProfile={profile?.name} member={member} onManage={onManageMembership} quota={quota} onAnswer={correct=>{
        if(profileId)memberRequest({action:"progress",profileId,correct}).then(()=>refresh()).catch(e=>setError(e.message));
        else setProgress(p=>({...p,attempted:p.attempted+1,correct:p.correct+(correct?1:0)}));
        setHappy(correct)}} requestAI={requestAI} available={available} busy={busy} error={error} go={go} chapter={page}/></>):
       <>
        <div className="pebble-chat-tools">
          <label><input type="checkbox" checked={prefs.research} disabled={busy} onChange={e=>setPrefs(p=>({...p,research:e.target.checked}))}/> Research web</label>
          <label><input type="checkbox" checked={prefs.voice} onChange={e=>setPrefs(p=>({...p,voice:e.target.checked}))}/> Speak replies</label>
          <select aria-label="Explanation style" value={prefs.level} onChange={e=>setPrefs(p=>({...p,level:e.target.value}))}><option value="simple">Simple</option><option value="detailed">Detailed</option></select>
        </div>
        <div className="pebble-chat-log" ref={log} role="log" aria-label="Conversation" aria-live="polite">
          {messages.length===0?<div className="pebble-welcome"><PebbleArt chapter={page}/><h3>Every mountain has a story.</h3><p>Ask about geology, high-altitude life or this chapter. I can make difficult ideas simpler.</p><div className="pebble-starters">{["How do mountains form?","Explain mountain biodiversity simply.","What should I explore next?"].map(q=><button key={q} onClick={()=>setQuestion(q)}>{q}</button>)}</div><button className="pebble-secondary" onClick={()=>setMode("learning")}>Try a quiz in Learning</button></div>:messages.map((message,i)=><div key={i} className={"pebble-message "+message.role}><small>{message.role==="user"?"You":"Pebble"}</small>{message.role==="assistant"?<><InlineSources message={message}/><button className="pebble-read" onClick={()=>{if(speaking){window.speechSynthesis?.cancel();setSpeaking(false)}else speak(message.content)}}>{speaking?"Stop speaking":"Read aloud"}</button></>:<p>{message.content}</p>}</div>)}
          {busy&&<p className="pebble-thinking">Pebble is thinking…</p>}
        </div>
        <div className="pebble-compose">
          {error&&<p role="alert" className="pebble-error">{error}</p>}
          {!access.aiAvailable&&<p className="pebble-muted">Gemini connection not configured.</p>}
          {access.aiAvailable&&quota===0&&<p className="pebble-muted">Your AI request limit has been reached.</p>}
          <form onSubmit={send}><label className="pebble-sr-only" htmlFor="pebble-question">Ask Pebble</label><textarea rows="2" id="pebble-question" value={question} maxLength={1200} onChange={e=>setQuestion(e.target.value)} placeholder="Ask Pebble about mountains…" disabled={busy||!available}/><button type="button" className="pebble-mic" aria-label={listening?"Stop voice input":"Start voice input"} aria-pressed={listening} onClick={listen} disabled={busy||!available}><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-5 0h10"/></svg></button><button className="pebble-primary" type="submit" disabled={busy||!available||!question.trim()}>Send</button></form>
          <small>{quota??0} AI requests remaining · Avoid sharing private information.{listening?" Listening…":""}</small>
        </div>
       </>}
    </Panel>}
  </>;
}

