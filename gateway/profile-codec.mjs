import {normalizeStudy} from "./profile-plan.mjs";
import {subjects} from "./subjects.mjs";
import {normalizeBackup} from "../staging/backup.js";
import {normalizeFreehand} from "./freehand-codec.mjs";
export const maxProfileBytes=220000;
export function normalizeProfile(value){
  const check=ok=>{if(!ok)throw Error("Invalid profile data")};
  check(value?.format==="mbbs-profile-v1"&&value.settings&&typeof value.settings==="object");
  const {theme,readingFont,textSize,reading}=value.settings;
  check(theme===null||["light","dark"].includes(theme));
  check(readingFont===null||["hand","standard"].includes(readingFont));
  check(textSize===null||["85","90","100","110","125","140","160"].includes(textSize));
  let position=null;
  if(reading!==null){
    const id=v=>typeof v==="string"&&/^[-\w]{1,240}$/.test(v);
    const slug=reading?.key?.split("/")[0];
    check(reading&&Object.hasOwn(subjects,slug)&&reading.subject===subjects[slug]&&[1,2].includes(reading.paper)&&
      id(reading.chapter)&&["LAQ","SAQ","VSAQ"].includes(reading.category)&&
      reading.key===slug+"/"+reading.paper+"/"+reading.chapter+"/"+reading.category&&
      id(reading.id)&&id(reading.uid)&&
      [reading.offset,reading.ratio,reading.height].every(n=>Number.isFinite(n)&&Math.abs(n)<=1e8)&&reading.height>0);
    position={key:reading.key,subject:reading.subject,paper:reading.paper,chapter:reading.chapter,
      category:reading.category,id:reading.id,uid:reading.uid,offset:reading.offset,ratio:reading.ratio,height:reading.height};
  }
  const annotations=JSON.parse(normalizeBackup(value.annotations).payload);
  annotations.entries=annotations.entries.filter(e=>e.marks.length).sort((a,b)=>a.uid.localeCompare(b.uid));
  if(Object.hasOwn(value.annotations,"freehand"))annotations.freehand=normalizeFreehand(value.annotations.freehand);
  const clean={format:"mbbs-profile-v1",settings:{theme,readingFont,textSize,reading:position},annotations};
  if(Object.hasOwn(value,"study"))clean.study=normalizeStudy(value.study);
  check(new TextEncoder().encode(JSON.stringify(clean)).length<=maxProfileBytes-1000);
  return clean;
}
