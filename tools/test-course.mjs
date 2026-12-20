import assert from "node:assert/strict";
import {courseSeasons,allLessons,lessonIds,wildlife,seasonPhotos} from "../src/courseData.js";
import {sanitizeCourseProgress,updateCourseProgress,loadCourseProgress,saveCourseProgress} from "../src/courseProgress.js";
import {existsSync} from "node:fs";
assert.deepEqual(courseSeasons.map(s=>s.id),["spring","summer","autumn","winter"]);
assert.equal(allLessons.length,24);
assert.equal(lessonIds.size,allLessons.length);
for(const l of allLessons){
 assert.ok(l.body.length>=2 && l.summary && l.title);
 assert.equal(new URL(l.ref[1]).protocol,"https:");
 assert.equal(l.quiz.options.length,4);
 assert.equal(new Set(l.quiz.options).size,4);
 assert.ok(Number.isInteger(l.quiz.answer)&&l.quiz.answer>=0&&l.quiz.answer<4&&l.quiz.explanation);
}
for(const s of courseSeasons){
 assert.equal(s.lessons.length,6);
 assert.ok(existsSync("public/art/"+s.id+".webp"));
 assert.ok(existsSync("public/art/"+s.id+"-mobile.webp"));
 assert.equal(new URL(seasonPhotos[s.id][1]).hostname,"unsplash.com");
}
for(const animal of wildlife){assert.ok(existsSync("public/"+animal.image));assert.equal(new URL(animal.ref[1]).protocol,"https:")}
let p=sanitizeCourseProgress({completed:["bogus","spring-treeline","spring-treeline"],bookmarks:null});
assert.deepEqual(p.completed,["spring-treeline"]);
p=updateCourseProgress(p,"spring-flowers","bookmark");
p=updateCourseProgress(p,"spring-flowers","incorrect");
assert.deepEqual(p.review,["spring-flowers"]);
p=updateCourseProgress(p,"spring-flowers","correct");
assert.deepEqual(p.review,[]);assert.deepEqual(p.correct,["spring-flowers"]);
p=updateCourseProgress(p,"spring-flowers","complete");
assert.equal(p.completed.length,2);
const memory={setItem(k,v){this.value=v},getItem(k){return this.value}};
assert.equal(saveCourseProgress(p,memory),true);
assert.deepEqual(loadCourseProgress(memory),p);
memory.value="broken";assert.deepEqual(loadCourseProgress(memory),sanitizeCourseProgress(null));
console.log("Four Seasons: 24 unique lessons, 24 validated quizzes, photo references, bookmarks, progress and revision persistence passed.");
