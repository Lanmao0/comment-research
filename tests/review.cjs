// Only synthetic review packages, intercepted locally.
const assert=require("node:assert/strict"),{chromium}=require("playwright"),path=require("node:path");
(async()=>{
 const b=await chromium.launch({channel:"chrome",headless:true});
 try{
  const p=await b.newPage();p.setDefaultTimeout(6500);
  await p.route("**/*",r=>{
    const name=new URL(r.request().url()).pathname.split("/").pop()||"index.html";
    return /^[a-z.]+$/.test(name)?r.fulfill({path:path.resolve("docs",name)}):r.abort();
  });
  const row={platform:"YouTube",video_id:"test",comment_id:"x1",text:"Merci",zh:"",manual:{memo:"保留"}};
  const ground={items:[{axis:"回应",code:"感谢",quote:"Merci",memo:"样例"}],origin:"AI 逐条研读",focus:"线索",label:"R001"};
  const item={...row,ground,previous:{ground:null,zh:""},zh:"谢谢",mt_lang:"法语"};
  const load=async rows=>{
    await p.setInputFiles("#g-file",{name:"test.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({format:"ground-review-v1",rows}))});
  };
  await p.goto("https://lanmao0.github.io/comment-research/#grounded");
  await p.evaluate(row=>{write({rows:[row],demo:false});reset()},row);
  await load([item,item]);await p.waitForFunction(()=>document.querySelector("#g-alert").textContent.includes("未更改"));
  assert.equal(await p.evaluate(()=>db.rows[0].zh),"");
  p.once("dialog",d=>d.accept());
  await load([item]);await p.waitForFunction(()=>db.rows[0].zh==="谢谢");
  await p.reload();
  assert.deepEqual(await p.evaluate(()=>[db.rows.length,db.rows[0].manual.memo,db.rows[0].ground.label,db.rows[0].mt_lang]),[1,"保留","R001","法语"]);
  await load([item]);await p.waitForFunction(()=>document.querySelector("#g-alert").textContent.includes("未更改"));
  console.log("PASS review, preservation, snapshot and duplicate checks");
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
