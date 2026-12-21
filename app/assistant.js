// Local extractive search. Weight uncommon terms, question titles and section headings.
// Show only original excerpts. Optional generative AI is restricted to study prompts.
const stopWords=new Set('a an the i me my can you what which is are does do of in by with for on and or to as give how why when about explain list describe tell discuss please show from write short note notes'.split(' '));
const tokens=text=>(text.toLowerCase().match(/[a-z0-9]+/g)||[]).filter(w=>!stopWords.has(w));
const examTerms=new Set(tokens('definition causes management clinical features symptoms signs treatment presentation diagnosis tests investigations pathogenesis classification complications anatomy'));
let passages,frequency;
function findPassages(text){
  const terms=Array.from(new Set(tokens(text)));
  if(!terms.length)return [];
  if(!passages){
    frequency=new Map();
    passages=bank.flatMap(q=>q.sections.map(section=>{
      const title=new Set(tokens(q.title)),heading=new Set(tokens(section.heading));
      const words=new Set([...title,...heading,...tokens(section.lines.join(' '))]);
      for(const word of words)frequency.set(word,(frequency.get(word)||0)+1);
      return {q,section,title,heading,words};
    }));
  }
  const weights=terms.map(word=>Math.log(1+passages.length/(frequency.get(word)||1))*(examTerms.has(word)?0.45:1));
  const required=weights.reduce((a,b)=>a+b,0)*0.55;
  const ranked=[];
  for(const p of passages){
    let score=0,coverage=0;
    terms.forEach((word,i)=>{
      if(p.words.has(word)){
        coverage+=weights[i];
        score+=weights[i]*(1+Number(p.title.has(word))*3+Number(p.heading.has(word))*4);
      }
    });
    if(coverage<required)continue;
    const lines=p.section.lines;
    const lineScores=lines.map(line=>tokens(line).reduce((sum,w)=>sum+(weights[terms.indexOf(w)]||0),0));
    const start=Math.max(0,Math.min(lines.length-3,lineScores.indexOf(Math.max(...lineScores))-1));
    ranked.push({q:p.q,heading:p.section.heading,lines:lines.slice(start,start+3),passage:lines,score});
  }
  return ranked.sort((a,b)=>b.score-a.score).slice(0,3);
}
const aiOptions={expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]};
let aiReady=false;
async function checkAI(){
  try{
    aiReady=!!globalThis.LanguageModel&&await LanguageModel.availability(aiOptions)==='available';
  }catch{aiReady=false}
  $('aiInfo').textContent=aiReady?'On-device AI can create a viva question from a passage. Verify it against the full answer.':
    'Search and recall work offline. This browser has no ready AI model. Copy a viva prompt to use in ChatGPT.';
}
async function viva(p,button,output){
  let model;
  button.disabled=true;
  output.textContent='Preparing a practice question…';
  try{
    model=await LanguageModel.create(aiOptions);
    const question=await model.prompt('Write one concise university viva question in English, answerable entirely from this student revision excerpt. Output only the question. Do not provide clinical advice or the answer.\nTopic: '+p.q.title+'\n'+p.lines.join('\n'));
    output.textContent='AI practice question · '+question.trim();
  }catch{
    output.textContent='AI unavailable. Use the recall exercise instead.';
  }finally{model?.destroy();button.disabled=false}
}
// A manual alternative for phones without a built-in model. No query, progress
// or personal flashcard content is included and no third-party request is sent.
function studyPrompt(p){
  return [
    'Act as my MBBS university viva examiner. Use only the student-note excerpt below.',
    'Ask one short recall question and wait for my answer. Then give feedback using the excerpt and ask the next question.',
    'If the excerpt is insufficient, say so. Do not provide patient-specific advice.',
    'General Surgery · Paper '+paperNumber(p.q)+' · '+p.q.chapter+' · '+p.q.type,
    p.q.title,p.heading,...p.lines
  ].filter(Boolean).join('\n');
}
async function copyStudyPrompt(p,output){
  const prompt=studyPrompt(p);
  try{
    await navigator.clipboard.writeText(prompt);
    output.textContent='Copied. Paste into ChatGPT to start a viva. Only the public topic and excerpt are included.';
  }catch{
    const field=element('textarea','');
    field.readOnly=true;
    field.rows=6;
    field.value=prompt;
    field.setAttribute('aria-label','Viva prompt');
    output.replaceChildren(element('p','Select and copy this prompt, then paste it into ChatGPT.'),field);
    field.select();
  }
}
function recallExercise(p,output){
  const line=p.lines[0];
  const key=tokens(line).filter(t=>t.length>4).sort((a,b)=>b.length-a.length)[0];
  if(!key){output.textContent=p.q.ask||p.q.title;return}
  const blank=line.replace(new RegExp('\\b'+key+'\\b','ig'),'_____');
  const answer=element('input','');
  answer.setAttribute('aria-label','Missing term');
  answer.placeholder='Fill in the missing term';
  const feedback=element('p','');
  feedback.setAttribute('role','status');
  output.replaceChildren(element('p',blank),answer,
    action('Check',()=>{feedback.textContent=answer.value.toLowerCase().trim()===key?'Correct. '+line:'Review the excerpt. '+line}),feedback);
  answer.focus();
}
$('askForm').onsubmit=event=>{
  event.preventDefault();
  const hits=findPassages($('ask').value);
  const list=$('matches');
  list.replaceChildren();
  if(!hits.length)list.append(element('p','No close match. Try a specific term from a Surgery HAQ.'));
  for(const p of hits){
    const source=element('details','');
    source.append(element('summary','Read excerpt'),...p.passage.map(line=>element('p',line)));
    const output=panel('exercise');
    output.setAttribute('aria-live','polite');
    const buttons=panel('row',action('Try recall',()=>{source.open=false;recallExercise(p,output)}));
    buttons.append(action('Copy viva prompt',()=>copyStudyPrompt(p,output)));
    if(aiReady){
      const b=action('AI viva',()=>{source.open=false;viva(p,b,output)});
      buttons.append(b);
    }
    const sheet=panel('sheet',element('small','Paper '+paperNumber(p.q)+' · '+p.q.chapter),
      element('h3',p.q.title),element('strong',p.heading||p.q.type),source,buttons,output,
      panel('row',linkTo('Full answer →',questionRoute(p.q)),action('Flashcard',()=>practiceQuestion(p.q))));
    list.append(sheet);
  }
};
checkAI();
