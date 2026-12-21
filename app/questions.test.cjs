const test=require('node:test'), assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const questions=require('./questions.cjs');
const paths=['theory.html',...['thyroid','parathyroid','breast','uppergi','intestine','obstruction','appendix','rectum'].map(x=>'paper2/'+x+'.html')];
const rows=questions(__dirname+'/..',paths);
test('each HAQ maps to the correct reader disclosure without duplicate standalone chapters',()=>{
  assert.equal(rows.length,203);
  assert.equal(new Set(rows.map(q=>q.id)).size,203);
  for(const path of paths){
    const entries=readFileSync(__dirname+'/../'+path,'utf8').split('<details class="entry"').slice(1);
    const group=rows.filter(q=>q.path===path);
    assert.equal(entries.length,group.length);
    for(const q of group){
      const title=entries[q.position].split('</span>')[1].split('</div>')[0].replaceAll('&amp;','&').trim();
      assert.equal(q.title,title);
      assert.ok(q.points.length>=1&&q.points.length<=3);
      assert.doesNotMatch(q.points.join(' '),/<[a-z]+>/i);
    }
  }
});
test('preserves HAQ subpart ratings and alternative prompts',()=>{
  assert.equal(rows.filter(q=>q.stars>0).length,116);
  const thyroid=rows.find(q=>q.path===paths[1]);
  assert.equal(thyroid.stars,7);
  assert.match(thyroid.label,/B ★★★★ · C ★★★★★★★/);
  assert.match(rows[0].ask,/classify shock/i);
  assert.equal(rows[1].type,'LAQ');
  assert.equal(rows[1].title,'Septic shock');
});
test('all 203 HAQs have focused prompts bound to real source lines, with 3 for each LAQ',()=>{
  const keys=new Set();
  for(const q of rows){
    assert.equal(q.recall.length,q.type==='LAQ'?3:1);
    assert.equal(q.recall[0].id,q.id);
    for(const c of q.recall){
      assert.match(c.front,/^[^?]{1,105}\?$/);
      assert.ok(q.sections[c.section].lines[c.line].length>5);
      assert.ok(!keys.has(c.id));
      keys.add(c.id);
    }
  }
  assert.equal(keys.size,239);
  const thyroid=rows.find(q=>q.stars===7);
  assert.match(thyroid.recall[1].front,/goitre/);
  assert.match(thyroid.sections[thyroid.recall[1].section].lines[thyroid.recall[1].line],/^Goitre/);
});
