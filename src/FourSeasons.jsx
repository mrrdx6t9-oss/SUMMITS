import React,{useEffect,useMemo,useState,useId,useRef} from "react";
import {courseSeasons,allLessons,wildlife,seasonPhotos} from "./courseData";
import {loadCourseProgress,saveCourseProgress,updateCourseProgress} from "./courseProgress";
import {peaks,sources} from "./data";
import peakPhotos from "./peakPhotos.json";
import fieldPhotos from "./fieldPhotos.json";
import "./course.css";

const capital=s=>s[0].toUpperCase()+s.slice(1);
const diagramOptions=[
 {id:"fold",title:"Fold mountain",before:"Initially horizontal sedimentary rock layers",after:"Convergence shortens and folds layers; uplift and erosion shape the range.",source:sources[1][0]},
 {id:"fault",title:"Fault-block mountain",before:"Crustal rock cut by faults",after:"Relative displacement along faults creates high blocks and low basins.",source:sources[1][6]},
 {id:"valley",title:"Glacial valley",before:"A narrow river-cut V-shaped valley",after:"Moving glacier ice broadens and deepens the valley into a U-shaped cross-section.",source:sources[1][4]},
 {id:"volcano",title:"Volcanic mountain",before:"Magma rises through an opening in the crust",after:"Lava and fragmented material accumulate as eruptions build a volcanic landform.",source:sources[1][8]}
];
function GeologyLab(){
 const [type,setType]=useState("fold"),[step,setStep]=useState(0);
 const d=diagramOptions.find(x=>x.id===type),t=step/100;
 const uid=useId().replace(/:/g,"");
 const fold=(y)=>`M 24 ${y} Q 110 ${y+48*t} 190 ${y-54*t} T 360 ${y} T 536 ${y}`;
 const fault=(y)=>`M24 ${y}H190 M220 ${y-44*t} H350 M380 ${y+35*t} H536`;
 const valley=(y)=>`M24 ${y-85} Q130 ${y-84} ${250-65*t} ${y+60*t} L${280+80*t} ${y+60*t} Q430 ${y-84} 536 ${y-85}`;
 return <section className="course-lab" aria-label="Interactive geology laboratory">
 <div className="course-section-heading"><div><p className="course-kicker">Field laboratory</p><h3>Shape a mountain.</h3></div><span>Conceptual cross-sections · not to scale</span></div>
 <div className="course-pill-row">{diagramOptions.map(x=><button key={x.id} aria-pressed={type===x.id} onClick={()=>{setType(x.id);setStep(0)}}>{x.title}</button>)}</div>
 <div className="course-diagram"><svg viewBox="0 0 560 260" role="img" aria-label={step===0?d.before:d.after}>
 <defs><marker id={uid} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#dfad72"/></marker></defs>
 <rect x="0" y="0" width="560" height="260" rx="13" fill="#142820"/>
 {type==="fold"&&<>{[140,164,188,212].map((y,i)=><path key={y} d={fold(y)} fill="none" stroke={["#d7b683","#ad8059","#79968a","#526f63"][i]} strokeWidth="18"/>)}<path d="M38 80H128" stroke="#dfad72" strokeWidth="3" markerEnd={`url(#${uid})`}/><path d="M522 80H432" stroke="#dfad72" strokeWidth="3" markerEnd={`url(#${uid})`}/><text x="280" y="38" textAnchor="middle">Compression</text></>}
 {type==="fault"&&<>{[120,145,170,195].map((y,i)=><path key={y} d={fault(y)} fill="none" stroke={["#d7b683","#ad8059","#79968a","#526f63"][i]} strokeWidth="21"/>)}<path d="M190 44L237 228M350 44L392 228" stroke="#f4dfb8" strokeDasharray="6 5"/><path d="M180 34H80" stroke="#dfad72" strokeWidth="3" markerEnd={`url(#${uid})`}/><path d="M380 34H480" stroke="#dfad72" strokeWidth="3" markerEnd={`url(#${uid})`}/><text x="280" y="34" textAnchor="middle">Extension</text></>}
 {type==="valley"&&<>{[135,160,185,210].map((y,i)=><path key={y} d={valley(y)} fill="none" stroke={["#acbd9c","#aa976e","#79968a","#526f63"][i]} strokeWidth="17"/>)}{t>0&&<path d={`M${250-65*t} ${135+60*t} Q280 ${150+55*t} ${280+80*t} ${135+60*t}`} stroke="#a9daec" strokeWidth="22" fill="none" opacity=".9"/>}<text x="280" y="32" textAnchor="middle">{step===0?"River-cut valley":"Glacial erosion"}</text></>}
 {type==="volcano"&&<><path d={`M24 210 H536 V244 H24Z`} fill="#866a52"/><path d={`M80 210 L${265-95*t} ${210-140*t} L280 ${210-125*t} L${295+95*t} ${210-140*t} L480 210 Z`} fill="#ad8059" stroke="#d7b683" strokeWidth="3"/><path d={`M280 244V${212-125*t}`} stroke="#d9855e" strokeWidth="12"/><ellipse cx="280" cy="241" rx="62" ry="13" fill="#d9855e"/><text x="280" y="35" textAnchor="middle">Volcanic accumulation</text></>}
 </svg></div>
 <label className="course-slider">Change through time <strong>{step===0?"Before":step===100?"After":step+"%"}</strong><input type="range" min="0" max="100" step="10" value={step} onChange={e=>setStep(Number(e.target.value))}/></label>
 <p>{step===0?d.before:d.after}</p><a className="course-reference" href={d.source[1]} target="_blank" rel="noreferrer">{d.source[0]}</a>
 </section>
}
function Reference({reference}){return <a className="course-reference" href={reference[1]} target="_blank" rel="noreferrer">{reference[0]}</a>}
function Lesson({lesson,progress,change}){
 const [answer,setAnswer]=useState(null);
 const q=lesson.quiz;
 const heading=useRef(null);
 useEffect(()=>{heading.current?.focus({preventScroll:true});heading.current?.scrollIntoView({block:"start",behavior:"instant"});},[lesson.id]);
 return <article className="course-lesson">
 <div className="course-section-heading"><div><p className="course-kicker">{capital(lesson.season)} · Lesson</p><h3 tabIndex={-1} ref={heading}>{lesson.title}</h3></div><button className="course-outline" aria-pressed={progress.bookmarks.includes(lesson.id)} onClick={()=>change(lesson.id,"bookmark")}>{progress.bookmarks.includes(lesson.id)?"Bookmarked":"Bookmark"}</button></div>
 <p className="course-lede">{lesson.summary}</p>
 {lesson.body.map((p,i)=><p key={i}>{p}</p>)}
 <Reference reference={lesson.ref}/>
 <div className="course-quiz">
 <p className="course-kicker">Check your understanding</p><h4>{q.question}</h4>
 <div className="course-options">{q.options.map((option,i)=><button disabled={answer!==null} key={option} data-result={answer!==null?(i===q.answer?"correct":i===answer?"incorrect":""):""} onClick={()=>{setAnswer(i);change(lesson.id,i===q.answer?"correct":"incorrect")}}>{option}</button>)}</div>
 {answer!==null&&<div role="status" className="course-feedback"><strong>{answer===q.answer?"Correct":"Keep learning"}</strong><p>{q.explanation}</p><button className="course-outline" onClick={()=>setAnswer(null)}>Try again</button></div>}
 </div>
 <button className="course-primary" onClick={()=>change(lesson.id,"complete")} disabled={progress.completed.includes(lesson.id)}>{progress.completed.includes(lesson.id)?"Lesson complete":"Mark lesson complete"}</button>
 </article>
}
function Encyclopaedia(){
 const [filter,setFilter]=useState("All"),[query,setQuery]=useState("");
 const list=useMemo(()=>[
 ...peaks.map(p=>({name:p.name,type:"Mountains",image:peakPhotos[p.name].src,summary:p.text,detail:p.height.toLocaleString("en-US")+" m · "+p.range,ref:sources[0][p.ref-1],photo:peakPhotos[p.name]})),
 ...wildlife.map(p=>({...p,photo:p.field?fieldPhotos.find(x=>x.id===p.field):null}))
 ],[]);
 const shown=list.filter(p=>(filter==="All"||filter===p.type)&&[p.name,p.summary,p.detail].filter(Boolean).join(" ").toLowerCase().includes(query.toLowerCase().trim()));
 return <section className="course-library">
 <div className="course-section-heading"><h3>Mountain encyclopaedia</h3><span role="status">{shown.length} entries</span></div>
 <label className="course-search">Search the field guide<input value={query} placeholder="Search mountains, habitats, wildlife…" onChange={e=>setQuery(e.target.value)}/></label>
 <div className="course-pill-row">{["All","Mountains","Wildlife","Flora"].map(f=><button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f}</button>)}</div>
 <div className="course-encyclopaedia-grid">{shown.map(p=><article className="course-specimen" key={p.name}>
 <img src={p.image.startsWith("./")?p.image:"./"+p.image} alt={p.name} loading="lazy"/>
 <div><p className="course-kicker">{p.type}</p><h4>{p.name}</h4>{p.detail&&<strong>{p.detail}</strong>}<p>{p.summary}</p><Reference reference={p.ref}/>
 <small className="course-credit">{p.photo?<><a href={p.photo.url} target="_blank" rel="noreferrer">{p.photo.author} / Wikimedia Commons</a> · {p.photo.terms?<a href={p.photo.terms} target="_blank" rel="noreferrer">{p.photo.license}</a>:p.photo.license} · Resized WebP; display cropped</>:p.credit?<><a href={p.credit[1]} target="_blank" rel="noreferrer">{p.credit[0]}</a> · <a href="https://unsplash.com/license" target="_blank" rel="noreferrer">Unsplash License</a></>:null}</small>
 </div></article>)}</div>{!shown.length&&<p>No entries match. Try a different search.</p>}
 </section>
}
export default function FourSeasons({initialSeason=0,practice,offline=false}){
 const [season,setSeason]=useState(courseSeasons[initialSeason]?.id||"spring"),[tab,setTab]=useState("Lessons");
 const [selected,setSelected]=useState(null),[revision,setRevision]=useState("Bookmarked");
 const [progress,setProgress]=useState(loadCourseProgress),[storageOK,setStorageOK]=useState(true);
 const current=courseSeasons.find(s=>s.id===season);
 const lesson=allLessons.find(l=>l.id===selected);
 useEffect(()=>setStorageOK(saveCourseProgress(progress)),[progress]);
 const change=(id,action)=>setProgress(p=>updateCourseProgress(p,id,action));
 const openLesson=l=>{setSelected(l.id);setSeason(l.season||season);setTab("Lessons")};
 const rev=revision==="Bookmarked"?progress.bookmarks:revision==="Needs practice"?progress.review:progress.completed;
 return <div className="four-seasons-course" data-course-season={season}>
 <div className="course-content">
 <section className="course-hero">
 <img key={season} className="course-hero-photo" src={"./art/"+season+".webp"} srcSet={"./art/"+season+"-mobile.webp 640w, ./art/"+season+".webp 1300w"} sizes="(max-width:700px) 100vw, 1120px" alt={seasonPhotos[season][0]}/>
 <div className="course-hero-overlay"><p className="course-kicker">SUMMITS · Four Seasons</p><h2>{current.title}</h2><p>{current.summary}</p></div>
 <a className="course-hero-credit" href={seasonPhotos[season][1]} target="_blank" rel="noreferrer">Photo: Unsplash</a>
 </section>
 <div className="course-season-picker" aria-label="Choose a season">{courseSeasons.map(s=><button key={s.id} aria-pressed={season===s.id} onClick={()=>{setSeason(s.id);setSelected(null);setTab("Lessons")}}><img src={"./art/"+s.id+"-mobile.webp"} alt=""/><span>{s.name}<small>{s.lessons.filter(l=>progress.completed.includes(l.id)).length} / {s.lessons.length}</small></span></button>)}</div>
 <div className="course-progress"><div><strong>{progress.completed.length} of {allLessons.length} lessons complete</strong><progress aria-label="Seasonal lesson progress" value={progress.completed.length} max={allLessons.length}/></div><span>{progress.bookmarks.length} bookmarked · {progress.correct.length} quizzes mastered</span></div>
 {!storageOK&&<p role="status">Progress could not be saved on this device. Keep this window open to continue.</p>}
 <div role="navigation" className="course-tabs" aria-label="Learning navigation">{["Lessons","Encyclopaedia","Revision",...(!offline&&practice?["Practice"]:[])].map(t=><button key={t} aria-current={tab===t?"page":undefined} onClick={()=>{setTab(t);setSelected(null)}}>{t}</button>)}</div>
 {tab==="Lessons"&&<><div className="course-section-heading"><h3>{current.name} lessons</h3><span>Choose a lesson to begin</span></div>
 <div className="course-lesson-grid">{current.lessons.map(l=><button key={l.id} aria-pressed={selected===l.id} onClick={()=>setSelected(l.id)}><span className="course-kicker">{progress.completed.includes(l.id)?"Completed":"Lesson"}</span><strong>{l.title}</strong><span>{l.summary}</span><span className="course-card-link">{selected===l.id?"Reading":"Explore lesson"}</span></button>)}</div>
 {lesson&&<Lesson key={lesson.id} lesson={lesson} progress={progress} change={change}/>}
 {season==="summer"&&<GeologyLab/>}
 </>}
 {tab==="Encyclopaedia"&&<Encyclopaedia/>}
 {tab==="Revision"&&<section className="course-revision"><h3>Your field notebook</h3><div className="course-pill-row">{["Bookmarked","Needs practice","Completed"].map(x=><button key={x} aria-pressed={revision===x} onClick={()=>setRevision(x)}>{x}</button>)}</div>{!rev.length?<p>No lessons in this collection yet.</p>:<div className="course-lesson-grid">{allLessons.filter(l=>rev.includes(l.id)).map(l=><button key={l.id} onClick={()=>openLesson(l)}><span className="course-kicker">{capital(l.season)}</span><strong>{l.title}</strong><span>Review lesson</span></button>)}</div>}</section>}
 {practice&&<div hidden={tab!=="Practice"}>{practice}</div>}
 <div className="course-footer">Course notes use the atlas bibliography. Seasons vary by latitude, elevation and local climate. Progress stays on this device. {offline?"Online AI, online research and account features are not included in this offline edition.":"Online AI is subject to your current access and availability."} <a href="https://unsplash.com/license" target="_blank" rel="noreferrer">Season photo license</a></div>
 </div></div>
}
