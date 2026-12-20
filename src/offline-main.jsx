import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/space-grotesk/latin-400.css";
import "@fontsource/space-grotesk/latin-600.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import FourSeasons from "./FourSeasons";
import "./offline.css";
function Offline(){
 const [day,setDay]=useState(()=>{try{return localStorage.getItem("summits-offline-light")==="day"}catch{return false}});
 function toggle(){setDay(!day);try{localStorage.setItem("summits-offline-light",day?"night":"day")}catch{}}
 return <main className={"offline-shell "+(day?"day":"night")}><header className="offline-header"><div><img src="./mark.svg" alt="" width="34" height="25"/><h1>SUMMITS</h1><span>Offline learning edition</span></div><button onClick={toggle} aria-label={day?"Switch to night mode":"Switch to day mode"}>{day?"Night mode":"Day mode"}</button></header><FourSeasons offline/></main>
}
createRoot(document.getElementById("root")).render(<Offline/>);
