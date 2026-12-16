// Synthetic browser integration. Stub both APIs, never transmit a key or comment.
"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),{chromium}=require("playwright");
const home="https://lanmao0.github.io/comment-research/";
(async()=>{
  const b=await chromium.launch({channel:"chrome",headless:true});
  try{
    const ctx=await b.newContext(),p=await ctx.newPage(),errors=[],cloud=[];
    p.setDefaultTimeout(12000);
    p.on("pageerror",e=>errors.push(e.message));
    await ctx.route("**/*",async r=>{
      const request=r.request(),url=request.url();
      if(url.startsWith(home)){
        if(process.env.ONLINE)return r.continue();
        const name=new URL(url).pathname.split("/").pop()||"index.html";
        return /^[a-z.]+$/.test(name)?r.fulfill({path:path.resolve("docs",name)}):r.abort();
      }
      if(url.startsWith("https://api.cognitive.microsofttranslator.com/translate?")){
        const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*"};
        if(request.method()==="OPTIONS")return r.fulfill({status:204,headers});
        assert(url.includes("to=zh-Hans")&&!url.includes("from="));
        assert.equal(request.headers()["ocp-apim-subscription-key"],"synthetic-test-value");
        const batch=request.postDataJSON();cloud.push(batch);
        return r.fulfill({headers,json:batch.map(()=>({detectedLanguage:{language:"fa",score:0.99},translations:[{to:"zh-Hans",text:"我想了解汉服。"}]}))});
      }
      return r.abort();
    });
    await p.addInitScript(()=>{
      window.calls=[];
      Object.defineProperty(window,"LanguageDetector",{value:undefined});
      Object.defineProperty(window,"Translator",{value:{
        availability:async({sourceLanguage:s})=>s==="fa"?"unavailable":s==="ru"?"downloadable":"available",
        create:async({sourceLanguage:s,targetLanguage:t})=>{
          if(t!=="zh")throw Error("wrong translation target");
          if(s==="ru"&&!window.ready)throw new DOMException("click","NotAllowedError");
          return {translate:async text=>{
            window.calls.push([s,text]);
            if(window.slow)await new Promise(r=>setTimeout(r,500));
            return {ja:"我看不懂字幕。",es:"我想了解宋朝历史。",ar:"我喜欢这个习俗。",ru:"我不理解字幕。",en:"我对古装感兴趣。"}[s]||"";
          },destroy(){}};
        }
      }});
    });
    const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(storageKey)).rows);
    const done=()=>p.locator("#tr-bar").waitFor({state:"hidden"});
    async function paste(lines){
      await p.click("[data-open=intake]");await p.fill("#lines",lines.join("\n"));await p.click("#analyze");
      await p.waitForSelector("#intake",{state:"hidden"});await done();
    }
    await p.goto(home+"#translation");await p.waitForSelector("#tr-fill");
    const ja="日本語の字幕が分かりません。",es="Me encanta esta serie, por favor añadan subtítulos en español.",fa="این سریال را برای دوستم فرستادم و خیلی خوشش آمد.";
    await paste([ja,es,es,"这部 AI 微短剧很好看。","👏👏","Do not replace me\t人工保留","مرحبا","Привет!",fa]);
    let rows=await read();
    assert.deepEqual(rows.map(r=>r.zh),["我看不懂字幕。","我想了解宋朝历史。","我想了解宋朝历史。","","","人工保留","我喜欢这个习俗。","",""]);
    assert.equal(await p.evaluate(()=>calls.filter(([s])=>s==="es").length),1);
    assert.equal(await p.evaluate(()=>pool[0].level),"明确受阻");
    assert(await p.evaluate(()=>Grounded.analyze(pool)[0].g.items.some(it=>it.quote===pool[0].text&&it.code==="报告理解困难")));
    assert.match(rows[8].mt_issue,/不支持/);
    await p.evaluate(()=>window.ready=true);await p.click("#tr-resume");await done();
    assert.equal((await read())[7].zh,"我不理解字幕。");
    await p.click("#tr-review");assert.equal(await p.innerText("#hits"),"1 条");
    await p.selectOption("#category","");
    const columns=await p.evaluate(()=>detailTable(pool));assert.equal(columns[1][6],rows[0].zh);
    assert.equal(columns[1][columns[0].indexOf("识别语种")],"日语");
    assert.equal(await p.evaluate(()=>normalizeRow(db.rows[0],{}).mt_engine),"浏览器本机翻译");
    await p.click("#auto-zh");await p.reload();assert.equal(await p.isChecked("#auto-zh"),false);
    await p.evaluate(text=>document.dispatchEvent(new CustomEvent("research-capture",{detail:{type:"result",platform:"YouTube",reason:"测试",video_id:"test",video_url:"https://www.youtube.com/watch?v=XRUCcB9aJMU",rows:[{text,comment_id:"9"}]}})),ja);
    assert.equal((await read()).at(-1).zh,"");
    await p.evaluate(()=>{
      const row=db.rows.at(-1);
      patchRows(new Map([[row,{manual:{memo:"人工判断"},ground:{origin:"研究者修订",focus:"线索",items:[{quote:row.text,axis:"人工",code:"已有编码",memo:"原备忘"}]}}]]));
    });
    await p.click("#tr-fill");await done();
    const last=(await read()).at(-1);assert.equal(last.zh,rows[0].zh);assert.equal(last.manual.memo,"人工判断");assert.equal(last.ground.items[0].code,"已有编码");
    await p.click("#auto-zh");
    await p.evaluate(text=>document.dispatchEvent(new CustomEvent("research-capture",{detail:{type:"result",platform:"TikTok",reason:"测试",video_id:"second",video_url:"https://www.tiktok.com/@demo/video/7340000000000000001",rows:[{text,comment_id:"10"}]}})),es);
    await done();assert.equal((await read()).at(-1).zh,rows[1].zh);
    await p.selectOption("#platform","");
    await p.selectOption("#tr-engine","azure");
    await p.fill("#tr-key","synthetic-test-value");await p.click("#tr-fill");await done();
    assert.equal(cloud.length,0);assert.match(await p.innerText("#tr-status"),/授权/);
    await p.check("#tr-consent");await p.click("#tr-fill");await done();
    assert.deepEqual(cloud,[[{Text:fa}]]);assert.equal((await read())[8].mt_engine,"Azure 云翻译");
    assert(!await p.evaluate(()=>JSON.stringify(localStorage).includes("synthetic-test-value")));
    await p.reload();assert.equal(await p.inputValue("#tr-engine"),"browser");
    assert.equal(await p.inputValue("#tr-key"),"");assert(!await p.isChecked("#tr-consent"));
    await p.evaluate(()=>window.slow=true);
    await p.click("[data-open=intake]");await p.fill("#lines","Amazing!!!");await p.click("#analyze");await p.click("#tr-stop");
    await done();assert.equal((await read()).at(-1).zh,"");
    await p.evaluate(()=>window.slow=false);await p.click("#tr-fill");await done();assert.equal((await read()).at(-1).zh,"我对古装感兴趣。");
    await p.setViewportSize({width:390,height:830});await p.selectOption("#tr-engine","azure");
    assert(await p.evaluate(()=>document.body.scrollWidth<=window.innerWidth));
    assert.deepEqual(errors,[]);
    console.log("PASS: mixed import, activation & retry, scopes, capture, cancellation, backups, manual codes, analysis, export, mobile, cloud opt-in and privacy.");
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
