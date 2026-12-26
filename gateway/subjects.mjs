// Permanent route keys. Keep the reader's two additional electives available.
export const subjects=Object.freeze({
  surgery:"General Surgery",medicine:"General Medicine",obg:"Obstetrics & Gynaecology",
  paediatrics:"Paediatrics",orthopaedics:"Orthopaedics",dermatology:"Dermatology, Venereology & Leprosy",
  psychiatry:"Psychiatry",anaesthesia:"Anaesthesiology",radiology:"Radiodiagnosis",
  respiratory:"Respiratory Medicine",dentistry:"Dentistry",community:"Community Medicine",
  forensic:"Forensic Medicine & Toxicology",ophthalmology:"Ophthalmology",ent:"Otorhinolaryngology",
  pathology:"Pathology",pharmacology:"Pharmacology",microbiology:"Microbiology",
  anatomy:"Anatomy",physiology:"Physiology",biochemistry:"Biochemistry"
});
export const chapterKey=c=>(c.subjectId??"surgery")+"/"+c.paper+"/"+c.id;

// A trusted private compiler may supply extra chapter metadata alongside
// the pinned Surgery build. Never send the raw manifest to a browser.
export function appendSubjects(base,extra){
  if(extra?.format!=="mbbs-subjects-v1"||extra.ref!==base.ref||
     Object.keys(extra).length!==3||!Array.isArray(extra.chapters)||!extra.chapters.length||
     extra.chapters.some(c=>!Object.hasOwn(subjects,c?.subjectId)||c.subjectId==="surgery"))
    throw Error("Invalid subject supplement");
  base.chapters.push(...extra.chapters);
}
