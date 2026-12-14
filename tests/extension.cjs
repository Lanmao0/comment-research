// Launch an isolated browser profile. The mock pages are intercepted locally.
// Run from repository root with Playwright installed: node tests/extension.cjs
const {chromium}=require("playwright");
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const home="https://lanmao0.github.io/comment-research/";
const sites=[
  ["https://www.douyin.com/video/7340000000000000001",'<div data-e2e="comment-item"><div class="comment-item-info-wrap">作者</div><div>悟空为什么要离开天庭？</div></div>',"抖音"],
  ["https://www.youtube.com/watch?v=XRUCcB9aJMU",'<ytd-comment-view-model><a href="?v=XRUCcB9aJMU&lc=abc">时间</a><div id="content-text">我想了解汉服。</div></ytd-comment-view-model>',"YouTube"],
  ["https://www.xiaohongshu.com/explore/659111111111111111111111",'<div class="comments-container"><div class="comment-item" id="comment-99"><div class="content">宋朝的礼节看不懂</div></div></div>',"小红书"],
  ["https://www.kuaishou.com/short-video/abcd123",'<div class="comment-item"><span class="comment-text">我喜欢传统建筑</span></div>',"快手"],
  ["https://www.tiktok.com/@demo/video/7340000000000000001",'<div><p data-e2e="comment-level-1">Why is Wukong angry?</p></div>',"TikTok"],
  ["https://www.bilibili.com/video/BV1xx411c7mD/",'<bili-comments></bili-comments><script>const a=document.querySelector("bili-comments").attachShadow({mode:"open"});a.innerHTML="<bili-comment-renderer></bili-comment-renderer>";a.firstChild.attachShadow({mode:"open"}).innerHTML="<div id=content>我喜欢历史。</div>"</script>',"哔哩哔哩"]
];
(async()=>{
 const ctx=await chromium.launchPersistentContext('',{channel:"chrome",headless:true,ignoreDefaultArgs:["--disable-extensions"],args:["--enable-unsafe-extension-debugging"]});
 try{
   const cdp=await ctx.browser().newBrowserCDPSession();
   await cdp.send("Extensions.loadUnpacked",{path:path.resolve(process.env.READER_PATH||"extension")});
   const errors=[],videoLinks=[];
   ctx.on("page",p=>p.on("pageerror",e=>errors.push(e.message)));
   await ctx.route("**/*",async route=>{
     const u=route.request().url();
     if(u.startsWith(home)){
       if(process.env.ONLINE)return route.continue();
       const name=u.slice(home.length)||"index.html";
       if(!/^[a-z.]+$/.test(name))return route.abort();
       return route.fulfill({path:path.resolve("docs",name)});
     }
     if(u==="https://v.douyin.com/demo123/")return route.fulfill({contentType:"text/html",body:"<script>location.replace("+JSON.stringify(sites[0][0])+")</script>"});
     const item=sites.find(([url])=>url===u);
     if(!item)return route.abort();
     videoLinks.push(item[0]);
     const html='<title>样例视频</title><body>'+item[1]+'<p id="extra"></p></body>';
     return route.fulfill({contentType:"text/html",body:html});
   });
   const page=await ctx.newPage();
   page.setDefaultTimeout(13000);
   await page.goto(home);
   await page.waitForSelector("#start-capture[data-helper=ready]",{timeout:4500});
   async function capture(input,stop="done"){
     await page.fill("#video-input",input);
     const next=ctx.waitForEvent("page",{timeout:6500});
     await page.click("#start-capture");
     const tab=await next;
     const badge=tab.locator("#comment-research-reader-v1");
     try { await badge.waitFor({timeout:8500}); }catch(e){console.log(tab.url(),await tab.title(),await page.innerText("#capture-progress"),errors,videoLinks);throw e;}
     if(stop==="done")await badge.getByText("结束并返回").click();
     if(stop==="cancel")await badge.getByText("取消采集").click();
     await page.waitForSelector("#start-capture:not([hidden])",{timeout:16000});
     const status=await page.innerText("#capture-progress");
     console.log(status);await tab.close();
     return status;
   }
   let count=0;
   for(const [url,html,platform] of sites){
     const status=await capture(count===0?"分享 https://v.douyin.com/demo123/ 测试":url,count===0?"auto":"done");
     assert(status.includes(platform+" 读取 1 条，新增 1 条"),status);
     count++;
   }
   assert.match(await capture(sites[0][0]),/新增 0 条，重复 1 条/);
   assert.match(await capture(sites[0][0],"cancel"),/取消/);
   await page.fill("#video-input","https://www.douyin.com.invalid/video/123456789");
   await page.click("#start-capture");
   await page.waitForFunction(()=>document.querySelector("#capture-progress").textContent.includes("不支持主页"));
   assert.equal(videoLinks.length,8);
   await page.reload();await page.waitForSelector("#metrics strong");
   assert.equal(await page.locator("#metrics strong").first().innerText(),"6");
   assert.deepEqual(errors,[]);
   console.log("PASS: six synthetic sites, automatic stop, short redirect, deduplication, cancellation, invalid host, isolated storage.");
 } finally {await ctx.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
