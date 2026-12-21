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
