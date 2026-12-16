// Start translation_bridge.py with the local models first. Only synthetic comments.
"use strict";
const {chromium}=require("playwright"),path=require("node:path"),assert=require("node:assert/strict");
const home="https://lanmao0.github.io/comment-research/";
(async()=>{
  const b=await chromium.launch({channel:"chrome",headless:true});
  try{
    const ctx=await b.newContext();
    const p=await ctx.newPage(),errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.on("console",m=>{if(m.type()==="error")console.log(m.text())});
    p.on("requestfailed",r=>console.log(r.url(),r.failure()));
    await ctx.grantPermissions(["local-network-access"],{origin:new URL(home).origin}).catch(()=>{});
    if(!process.env.ONLINE)await ctx.route(home+"**",r=>{
      const name=new URL(r.request().url()).pathname.split("/").pop()||"index.html";
      return /^[a-z.]+$/.test(name)?r.fulfill({path:path.resolve("docs",name)}):r.abort();
    });
    await p.goto(home+"#offline");
    assert.equal(await p.inputValue("#tr-engine"),"nllb");
    await p.click("[data-open=intake]");
    const comments=["I want to learn more about the costumes.","この作品を友達にも紹介したいです。","이 드라마를 친구들에게도 추천하고 싶어요.",
      "Мне понравился этот сериал, я отправил его друзьям.","أحببت هذا المسلسل وأرسلته إلى أصدقائي.","ฉันชอบเรื่องนี้มาก อยากดูตอนต่อไปแล้ว",
      "Me encanta esta serie, por favor añadan subtítulos en español.","Adorei essa série e já compartilhei com todos os meus amigos.",
      "Tôi thích bộ phim này và muốn chia sẻ với bạn bè.","मुझे यह कहानी पसंद आई और मैंने इसे अपने दोस्तों के साथ साझा किया।",
      "Saya sangat suka cerita ini dan ingin membagikannya kepada teman saya.","J’ai découvert cette série grâce à une amie qui me l’a envoyée.",
      "字幕我看不懂。","👏👏","Already translated\t已有人工译文"];
    await p.fill("#lines",comments.join("\n"));await p.click("#analyze");
    await p.locator("#tr-bar").waitFor({state:"hidden",timeout:180000});
    console.log(await p.innerText("#tr-status"));
    const rows=await p.evaluate(()=>db.rows);
    console.log(rows.map(r=>[r.mt_lang,r.zh]));
    assert.equal(rows.length,comments.length);
    assert.equal(rows.filter(r=>r.mt&&r.zh).length,12);
    assert.equal(new Set(rows.slice(0,12).map(r=>r.mt_lang)).size,12);
    assert.equal(rows[14].zh,"已有人工译文");
    assert.match(rows[2].zh,/推荐/);
    await p.selectOption("#tr-filter",{label:"泰语 · 1 条"});
    assert.equal(await p.innerText("#hits"),"1 条");
    assert.deepEqual(errors,[]);
    await p.reload();assert.equal(await p.evaluate(()=>db.rows[1].mt_engine),"NLLB 离线翻译");
    console.log("PASS: local bridge with 12 languages, existing translation, Chinese and emoji preserved.");
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
