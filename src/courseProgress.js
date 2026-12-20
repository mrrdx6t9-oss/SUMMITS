import {lessonIds} from "./courseData.js";
export const KEY="summits-four-seasons-v1";
export function sanitizeCourseProgress(value){
 const p=value&&typeof value==="object"?value:{};
 const ids=a=>Array.isArray(a)?[...new Set(a.filter(id=>lessonIds.has(id)))]:[];
 return {completed:ids(p.completed),bookmarks:ids(p.bookmarks),review:ids(p.review),correct:ids(p.correct)};
}
export function loadCourseProgress(storage){
 try {return sanitizeCourseProgress(JSON.parse((storage||globalThis.localStorage).getItem(KEY)))}catch{return sanitizeCourseProgress(null)}
}
export function saveCourseProgress(progress,storage){
 try{(storage||globalThis.localStorage).setItem(KEY,JSON.stringify(sanitizeCourseProgress(progress)));return true}catch{return false}
}
export function updateCourseProgress(p,id,action){
 if(!lessonIds.has(id))return p;
 const toggle=(list)=>list.includes(id)?list.filter(x=>x!==id):[...list,id];
 const add=(list)=>[...new Set([...list,id])];
 switch(action){
 case "bookmark":return {...p,bookmarks:toggle(p.bookmarks)};
 case "complete":return {...p,completed:add(p.completed)};
 case "correct":return {...p,correct:add(p.correct),review:p.review.filter(x=>x!==id)};
 case "incorrect":return {...p,review:add(p.review)};
 default:return p;
 }
}
