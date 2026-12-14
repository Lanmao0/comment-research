const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path');
const home="https://lanmao0.github.io/comment-research/";
(async()=>{
 const browser=await chromium.launch({channel:"chrome",headless:true});
 try{
  const ctx=await browser.newContext({permissions:['clipboard-read','clipboard-write']});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.message));
  if(!process.env.ONLINE)await ctx.route("**/*",route=>{
    const u=new URL(route.request().url());
    if(u.protocol==="file:")return route.continue();
    if(!u.href.startsWith(home))return route.abort();
    const name=u.pathname.split("/").pop()||"index.html";
    return /^[a-z.]+$/.test(name)?route.fulfill({path:path.resolve("docs",name)}):route.abort();
  });
  await p.goto(home+"#start");
  await p.waitForSelector('#setup[open] .pc-guide');
  assert.match(await p.innerText("#modeText"),/演示/);
  for(const browser of ['chrome','edge']){
    await p.click('[data-address^="'+browser+'"]');
    await p.waitForFunction(b=>document.querySelector('#address-status').textContent.includes('已复制 '+b),browser);
    assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),browser+'://extensions/');
  }
  await p.click('[data-open=sharing]');await p.click('#copy-pc');
  await p.waitForFunction(()=>document.querySelector('#sharing .message').textContent.includes("已复制"));
  assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),home+"#start");
  await p.click('#copy-invite');await p.waitForFunction(async()=> (await navigator.clipboard.readText()).includes("NVivo"));
  assert((await p.evaluate(()=>navigator.clipboard.readText())).includes(home+"#start"));
  await p.click('#sharing [data-close]');
  await p.click('[data-research-mode=ground]');await p.waitForSelector('#m-groundwork');
  assert.deepEqual(errors,[]);console.log('PASS: install guide, links, clipboard, private-by-default demo and coding');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
