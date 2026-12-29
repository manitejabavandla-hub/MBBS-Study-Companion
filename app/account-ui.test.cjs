const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const source=require('node:fs').readFileSync(__dirname+'/account.js','utf8');
function setup(){
  const fields={password:{type:'password',value:'example'},show:{setAttribute(k,v){this[k]=v}},otp:{value:'012345',reportValidity(){this.invalid=true}}};
  const ctx={$:id=>fields[id],setTimeout(fn,ms){ctx.timer={fn,ms};return 1},clearTimeout(){ctx.timer=null}};
  vm.runInNewContext(source.slice(source.indexOf('let revealTimer;'),source.indexOf('function mode(value)')),ctx);
  return {ctx,...fields};
}
test('password masks on timeout and page exit clears transient credentials',()=>{
  const {ctx,password,show,otp}=setup();
  ctx.togglePassword();
  assert.equal(password.type,'text');
  assert.equal(show['aria-label'],'Hide password');
  assert.equal(ctx.timer.ms,15000);
  ctx.timer.fn();
  assert.equal(password.type,'password');
  assert.equal(password.value,'example');
  ctx.togglePassword();
  ctx.clearSignInFields();
  assert.equal(ctx.timer,null);
  assert.equal(password.value,'');
  assert.equal(otp.value,'');
  assert.equal(show['aria-label'],'Show password');
});
test('OTP paste keeps leading zeroes and never truncates an invalid code',()=>{
  const {ctx,otp}=setup();
  for(const [text,value] of [[' 012 345 ','012345'],['1234567',''],['12345x','']]){
    let stopped=false;
    ctx.pasteCode({currentTarget:otp,clipboardData:{getData:()=>text},preventDefault(){stopped=true}});
    assert.ok(stopped);
    assert.equal(otp.value,value);
  }
});
