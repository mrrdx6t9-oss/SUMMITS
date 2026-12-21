import React,{useRef,useState} from "react";
import "./about-contact.css";

const topics=["General","Bug report","Suggestion","Learning","Tour","Appearance"];

function ContactForm({kind,member}){
 const question=kind==="question",busyRef=useRef(false);
 const [busy,setBusy]=useState(false),[status,setStatus]=useState(null);
 async function submit(event){
  event.preventDefault();if(busyRef.current)return;
  const form=event.currentTarget,fields=new FormData(form),message=String(fields.get("message")||"").trim();
  if(message.length<10){setStatus({error:true,text:"Please enter at least 10 characters."});return}
  const payload={kind,message,website:String(fields.get("website")||""),...(question?{subject:String(fields.get("subject")||"").trim()}:{topic:fields.get("topic"),rating:Number(fields.get("rating")||0)})};
  busyRef.current=true;setBusy(true);setStatus(null);
  try{
   const response=await fetch("/api/contact",{method:"POST",credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),signal:AbortSignal.timeout(30000)});
   const result=await response.json().catch(()=>({}));
   if(!response.ok||result.status!=="submitted")throw Error(result.error||"Submission unavailable. Try again later.");
   form.reset();setStatus({error:false,text:question?"Question submitted to SUMMITS. Replies will go to your verified email.":"Thanks for helping improve SUMMITS. Your feedback was submitted."});
  }catch(error){setStatus({error:true,text:error.name==="TimeoutError"?"Submission could not be confirmed. Please try again later.":error.message||"Submission unavailable."})}
  finally{busyRef.current=false;setBusy(false)}
 }
 return <form className="summits-contact-form" onSubmit={submit}>
  {question?<><label>Subject<input name="subject" minLength={3} maxLength={80} required placeholder="What would you like to ask?"/></label><p className="contact-hint">Reply address: <strong>{member.email}</strong></p></>:<div className="contact-fields"><label>Category<select name="topic">{topics.map(t=><option key={t}>{t}</option>)}</select></label><label>Rating (optional)<select name="rating" defaultValue="0"><option value="0">Not rated</option>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} / 5</option>)}</select></label></div>}
  <label>{question?"Your question":"Your feedback"}<textarea name="message" minLength={10} maxLength={1500} rows={5} required placeholder={question?"Ask about SUMMITS, learning or expeditions…":"Tell us what worked or what could be better…"}/></label>
  <div className="contact-trap" aria-hidden="true"><label>Leave this blank<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
  <small>Do not include passwords, payment details or other sensitive information. {question?"Your verified email and message will be sent to the SUMMITS team.":"Saved anonymously to the SUMMITS feedback registry; no sign-in or email needed."}</small>
  <button type="submit" className="contact-submit" disabled={busy}>{busy?"Submitting…":question?"Send question ↗":"Submit feedback ↗"}</button>
  {status&&<p role={status.error?"alert":"status"} className={status.error?"contact-status contact-error":"contact-status"}>{status.text}</p>}
 </form>
}

export function AboutContact({member,onPremium,feedbackOnly=false}){
 if(feedbackOnly)return <details className="contact-expired"><summary>Submit feedback · Free</summary><ContactForm kind="feedback"/></details>;
 return <section className="section summits-contact" aria-labelledby="contact-heading">
  <div className="contact-heading"><small>CONNECT WITH SUMMITS</small><h2 id="contact-heading">Beyond the <em>summit.</em></h2><p>Ask us a question or share your experience.</p></div>
  <div className="contact-grid">
   <article className="contact-card"><div className="contact-card-head"><span className="contact-icon" aria-hidden="true">✉</span><span className="contact-tag">Premium</span></div><h3>Ask a question</h3><p>Send a private question directly to the SUMMITS team.</p>
    {member?.active?<ContactForm key={member.email} kind="question" member={member}/>:<div className="contact-locked"><p>Available to active Premium members. Sign in or explore Premium to ask a question.</p><button className="contact-submit" type="button" onClick={onPremium}>Explore Premium ↗</button></div>}
   </article>
   <article className="contact-card"><div className="contact-card-head"><span className="contact-icon" aria-hidden="true">✦</span><span className="contact-tag contact-free">Free</span></div><h3>Submit feedback</h3><p>Help us make the next version better. Feedback is open to everyone.</p><ContactForm kind="feedback"/></article>
  </div>
 </section>
}
