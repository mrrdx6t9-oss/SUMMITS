import React,{useLayoutEffect,useRef} from "react";
import {seasons} from "./Seasons";
import "./atlas-map.css";

const atlas=[
  {id:"Home",name:"Home",description:"Mountain panorama · ten summit profiles"},
  {id:"Formation",name:"Formation",description:"How mountains rise",details:["Plate movement and geological mechanisms","Everest, Mount Stanley and Ojos del Salado"]},
  {id:"Biodiversity",name:"Biodiversity",description:"Alpine habitats · limestone caves",details:["Six global mountain regions","Altitude zones, wildlife and cave descent"]},
  {id:"About",name:"About",description:"Creator · Sikkim field notes · support",details:["Buy Me a Coffee","Feedback, contact and photography"]}
];
const premium=[
  {id:"learning",name:"Learning",description:"Lessons · practice · progress",details:["Pebble-assisted learning and quizzes","Personal learning profiles and an achievement trail","Milestones, medals and certificates earned through progress"]},
  {id:"tour",name:"Tour",description:"3D atlas · field challenges · base camp",details:["Guided peak expeditions and terrain exploration","Passport stamps, XP and rank milestones","Arcade field challenges and field treasures"]}
];

function RouteNode({entry,onChoose}){
  return <li className="map-route">
    <div className="map-route-card">
      <button type="button" className="map-route-open" data-map-destination={entry.id}
        onClick={()=>onChoose(entry.id)}>
        <span><strong>{entry.name}</strong><small>{entry.description}</small></span>
        <span className="map-arrow" aria-hidden="true">↗</span>
      </button>
      {entry.details&&<details className="map-specifications">
        <summary>Specifications</summary>
        <ul>{entry.details.map(detail=><li key={detail}>{detail}</li>)}</ul>
      </details>}
    </div>
  </li>
}

export function AtlasMap({climate,onClose,onChapter,onPremium,member}){
  const ref=useRef(null);
  const seasonName=seasons[climate.season];
  useLayoutEffect(()=>{
    const dialog=ref.current;
    const root=document.documentElement;
    const lockedBefore=root.classList.contains("locked");
    dialog.showModal();
    root.classList.add("locked");
    return ()=>{
      if(dialog.open)dialog.close();
      if(!lockedBefore)root.classList.remove("locked");
    };
  },[]);
  const dismiss=()=>{
    if(ref.current?.open)ref.current.close();
    onClose();
  };
  const select=(action,id)=>{
    dismiss();
    action(id);
  };
  return <dialog ref={ref} className="atlas-map" aria-labelledby="atlas-map-title" data-lenis-prevent
    onCancel={e=>{e.preventDefault();dismiss()}}
    onClick={e=>{if(e.target===ref.current)dismiss()}}>
    <div className="atlas-map-sheet">
      <header className="map-header">
        <div className="map-heading">
          <span className="map-eyebrow">SUMMITS / NAVIGATION</span>
          <h2 id="atlas-map-title">Map<em>.</em></h2>
          <p>Choose a destination, or unfold its specifications.</p>
        </div>
        <div className="map-header-tools">
          <button type="button" className="map-season" title="Next season" aria-label={"Change backdrop to next season; current season "+seasonName}
            onClick={()=>climate.choose((climate.season+1)%seasons.length)}>
            <span aria-hidden="true" className="map-season-light"/><span>{seasonName}</span><span aria-hidden="true">↻</span>
          </button>
          <button type="button" autoFocus className="map-dismiss" aria-label="Close map" onClick={dismiss}>×</button>
        </div>
      </header>
      <div className="map-graph">
        <div className="map-origin"><img src="./mark.svg" width="34" height="26" alt=""/><strong>SUMMITS</strong></div>
        <div className="map-fork">
          <section className="map-branch" aria-labelledby="map-atlas-branch">
            <div className="map-branch-head map-atlas-head">
              <div><span className="map-branch-label">Explore</span><h3 id="map-atlas-branch">Atlas</h3></div>
              <span className="map-branch-mark" aria-hidden="true">◇</span>
            </div>
            <ul className="map-routes">{atlas.map(entry=><RouteNode key={entry.id} entry={entry} onChoose={id=>select(onChapter,id)}/>)}</ul>
          </section>
          <section className="map-branch map-branch-premium" aria-label="Premium branch">
            <button type="button" className="map-branch-head map-premium-head" data-map-destination="access" onClick={()=>select(onPremium,"access")}>
              <div><span className="map-branch-label">{member?"Your membership":"Expedition access"}</span><strong>Premium</strong></div>
              <span className="map-branch-mark map-crown" aria-hidden="true"><svg width="25" height="20" viewBox="0 0 24 20"><path fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" d="M2 4l5.4 4.7L12 1l4.6 7.7L22 4l-2 11H4L2 4ZM4 18h16"/></svg><span>↗</span></span>
            </button>
            <ul className="map-routes">{premium.map(entry=><RouteNode key={entry.id} entry={entry} onChoose={id=>select(onPremium,id)}/>)}</ul>
            <div className="map-access-note">{member?"Learning and Tour open with your active membership.":"Learning and Tour follow your existing access plan."}</div>
          </section>
        </div>
      </div>
      <footer className="map-footer">
        <span>FOUR SEASONS · OFFLINE ACADEMY</span>
        <a href="/downloads.html" onClick={dismiss}>Free Android &amp; Windows apps <span aria-hidden="true">↗</span></a>
      </footer>
    </div>
  </dialog>;
}
