import React,{useEffect,useMemo,useRef} from "react";
import template from "./atlas.html?raw";
import photos from "../peakPhotos.json";
import {createTourDocument,readJournal,recordPeak,tourJournalKey,validTourMessage} from "./core.js";
import "./tour.css";

function Atlas({member,onClose}){
  const frame=useRef(null);
  const key=tourJournalKey(member.id,member.selectedProfile);
  const initial=useMemo(()=>{
    let journal=[];
    try{journal=readJournal(window.localStorage,key)}catch{}
    return createTourDocument(template,photos,window.location.origin,journal);
  },[key]);
  useEffect(()=>{
    const handler=event=>{
      const message=validTourMessage(event,frame.current?.contentWindow);
      if(!message||!member.active)return;
      if(message.type==="close"){onClose();return}
      try{recordPeak(window.localStorage,key,message.peak)}catch{}
    };
    window.addEventListener("message",handler);
    return()=>window.removeEventListener("message",handler);
  },[key,member.active,onClose]);
  return <iframe ref={frame} className="summits-tour-frame" title="SUMMITS expedition atlas" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer" srcDoc={initial}/>;
}
export default function Tour({member,onClose}){
  if(!member?.active)return <div className="pebble-tour"><h3>Premium access required.</h3><p>Sign in to an active membership to explore expeditions.</p><button type="button" className="pebble-primary" onClick={onClose}>Return to atlas</button></div>;
  return <Atlas key={tourJournalKey(member.id,member.selectedProfile)} member={member} onClose={onClose}/>;
}
