import React,{useEffect,useMemo,useRef} from "react";
import template from "./atlas.html?raw";
import rewardsCode from "./rewards.js?raw";
import campCode from "./camp.js?raw";
import weatherCode from "./weather.js?raw";
import {readRewards,saveReward} from "./rewards.js";
import gamesCode from "./games.js?raw";
import terrainCode from "./terrain.js?raw";
import photos from "../peakPhotos.json";
import {createTourDocument,readJournal,recordPeak,tourJournalKey,validTourMessage,terrainSlug} from "./core.js";
import "./tour.css";

function Atlas({member,onClose}){
  const frame=useRef(null);
  const key=tourJournalKey(member.id,member.selectedProfile);
  const initial=useMemo(()=>{
    let journal=[],rewards=null;
    try{journal=readJournal(window.localStorage,key);rewards=readRewards(window.localStorage,key,journal)}catch{}
    return createTourDocument(template,photos,window.location.origin,journal,terrainCode,gamesCode,rewardsCode,campCode,weatherCode,rewards);
  },[key]);
  useEffect(()=>{
    let pending=null;
    const handler=async event=>{
      const message=validTourMessage(event,frame.current?.contentWindow);
      if(!message||!member.active)return;
      if(message.type==="close"){onClose();return}
      if(message.type==="terrain"){
        pending?.abort();
        const controller=new AbortController();pending=controller;
        const target=event.source;
        try{
          const response=await fetch("/terrain/"+terrainSlug(message.peak)+".json",{signal:controller.signal});
          if(!response.ok)throw Error("Elevation unavailable");
          const data=await response.json();
          if(data.name!==message.peak)throw Error("Wrong elevation dataset");
          if(!controller.signal.aborted&&frame.current?.contentWindow===target)target.postMessage({type:"summits-terrain-response",request:message.request,peak:message.peak,data},"*");
        }catch{
          if(!controller.signal.aborted&&frame.current?.contentWindow===target)target.postMessage({type:"summits-terrain-response",request:message.request,peak:message.peak,error:true},"*");
        }
        return;
      }
      try{
        const storage=window.localStorage,legacy=readJournal(storage,key);
        if(message.type==="reward"){saveReward(storage,key,legacy,message.action);return}
        if(message.type==="complete"){saveReward(storage,key,legacy,{type:"complete",peak:message.peak});recordPeak(storage,key,message.peak)}
      }catch{}
    };
    window.addEventListener("message",handler);
    return()=>{pending?.abort();window.removeEventListener("message",handler)};
  },[key,member.active,onClose]);
  return <iframe ref={frame} className="summits-tour-frame" title="SUMMITS expedition atlas" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer" srcDoc={initial}/>;
}
export default function Tour({member,onClose}){
  if(!member?.active)return <div className="pebble-tour"><h3>Premium access required.</h3><p>Sign in to an active membership to explore expeditions.</p><button type="button" className="pebble-primary" onClick={onClose}>Return to atlas</button></div>;
  return <Atlas key={tourJournalKey(member.id,member.selectedProfile)} member={member} onClose={onClose}/>;
}
