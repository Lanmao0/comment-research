"use strict";
(()=>{
 const $=id=>document.getElementById(id),T=TextStudy,cacheKey="research.semantic.labels.v1";
 const node=(name,s="")=>{const n=document.createElement(name);n.textContent=s;return n};
 const btn=(label,fn)=>{const n=node("button",label);n.onclick=fn;return n};
 const inline=document.getElementById("local-project");
 const project=inline?JSON.parse(inline.textContent):null;
 let labels=new Map(),db=[],all=[],set=[],base=[],view=[],page=0,selection="",words=[],summary=[],lenses=[];
 function message(txt,error=false){$("info").textContent=txt;$("info").dataset.error=error?"yes":"no";}
 const signature=r=>JSON.stringify([r.platform||"",r.video_id||r.video_url||"",r.comment_id||"",r.text]);
 const rules=[
  [/^[\s\d:：.]+$/u,"非文字与语境不足","时间点或数字"],
  [/^[^\p{L}\p{N}]*$/u,"非文字与语境不足","非文字回应"],
  [/译名|改名|名字|姓名|人名|姓氏|方言|口音|粤语|语言|英语|地名|names?\b/iu,"语言、命名与身份","命名、语言与身份"],
  [/字幕|音量|配音|翻译|背景音乐|声音|音频|口型|画幅|不同步|audio|subtitles?|dubb/iu,"字幕、声音与播放","译制与视听条件"],
  [/科举|君臣|赐婚|恩师|效忠|拒婚|仁义|家国|契约|同袍/u,"制度、伦理与价值","制度与角色责任"],
  [/改写|改变历史|拯救|救下|靖康之耻|要是我|换成我/u,"改写历史与代入","历史想象"],
  [/朝代|宋朝|历史|年号|南宋|北宋|岳飞|秦桧|皇帝|宋史|正史|史料|史实|科普|博物馆|族谱|西夏|大宋|宋代/u,"历史知识与时代背景","历史线索"],
  [/枪|弹药|弓弩|战术|武器|火药|火器|耳机|装备|眼镜|燃料|器物/u,"器物与行动的可信度","技术与物质条件"],
  [/版本|真人版|仿真|动画版|山寨|盗版|改编|原著|翻版|漫画版/u,"版本差异与改编","版本或原著"],
  [/穿越|重生|金手指|外挂|系统|让我想起|很像|类似|就像/u,"类型惯例与跨文本联想","类型或类比"],
  [/人物|林昭|配角|王浩川|陈素|颜值|心疼|结婚|可爱|好帅|漂亮|公主|角色/u,"人物形象与关系","人物或关系"],
  [/剧情|故事|情节|开头|结局|节奏|画面|特写|镜头|编剧|演技|台词|剧本|分镜|story|historia/iu,"剧情与视听表达","叙事与制作"],
  [/\bai\b|模型|建模|人工智能|制作|导演|团队/iu,"AI创作与制作条件","技术或创作"],
  [/更新|续集|后续|下一|下集|等到|待更|催更|求更|敲碗|想看|期待|第.{1,4}[季集部]|part|season|temporada|continu/iu,"连载进度与更新","发布与续看"],
  [/推荐|感谢|谢谢|评论|博主|分享|推广|请问|gracias|thank/iu,"对话、推荐与分享","面向他人表达"],
  [/看完|一口气|刷到|熬夜|二刷|看到|看过|追剧|哪里看/u,"观看经历与渠道","观看实践"],
  [/好看|糟糕|喜欢|难看|不行|很好|好|绝了|赞|牛|精彩|厉害|棒|感动|不错|太差|great|good|nice|love|excelente/iu,"总体评价与偏好","一般评价"]
 ];
 function suggest(r,i){
  const s=T.norm(r.zh||r.text),hit=rules.filter(([re])=>re.test(s)).slice(0,4);
  const topics=[...new Set(hit.map(h=>h[1]))],sub=hit.map(h=>h[2]);
  if(!hit.length){topics.push("语境待复核");sub.push("未能可靠判断");}
  return {id:r.ground?.label||r.comment_id||"R"+(i+1),main:topics[0],topics,sub,origin:"自动建议",focus:"",why:"",note:hit.length?"可辨词句　"+hit.map(([re])=>s.match(re)[0]).join("、"):"保留原文，暂不推断。",uncertain:true};
 }
 function accept(pack){
  if(pack?.version!=="semantic-1"||!Array.isArray(pack.items)||!pack.items.length)throw Error("请选择本研究台的语义分组 JSON 文件。");
  const next=new Map(),available=new Set(keys);
  for(const it of pack.items){
   if(![it.text,it.id,it.platform,it.cid,it.video,it.main,it.origin,it.focus,it.why,it.note,it.zh].every(x=>typeof x==="string")||![it.topics,it.sub].every(a=>Array.isArray(a)&&a.length&&a.every(v=>typeof v==="string"))||!it.topics.includes(it.main))throw Error("分组格式不完整。");
   const occurrence=it.occurrence??1;
   if(!Number.isSafeInteger(occurrence)||occurrence<1)throw Error("同文序号有误。");
   const key=signature({platform:it.platform,video_id:it.video,comment_id:it.cid,text:it.text})+"#"+occurrence;
   if(next.has(key))throw Error("出现重复记录，请核对分组。");
   if(available.has(key))next.set(key,it);
  }
  if(!next.size)throw Error("这份分组和本浏览器中的评论不匹配，未更改数据。");
  labels=new Map([...labels,...next]);
 }
 function init(){
  let stored;
  try{stored=project||JSON.parse(localStorage.getItem("comments.research.web.v1")||"{}");}
  catch{message("无法读取本浏览器的研究台数据。请在采集时使用的浏览器打开。",true);return;}
  db=(stored.rows||[]).filter(r=>!r.is_demo);
  const counts=new Map();
  keys=db.map(r=>{const k=signature(r),n=(counts.get(k)||0)+1;counts.set(k,n);return k+"#"+n});
  let warning="";
  try{
   const pack=project?.pack||JSON.parse(localStorage.getItem(cacheKey)||"null");
   if(pack&&db.length)accept(pack);
  }catch(e){warning=e.message}
  if(project){$("back").href=project.back||"./";$("back").textContent="‹　视频评论研究台";}
  refresh();if(warning)message(warning,true);
 }
 function refresh(){
  const model=T.analyze(db.map((r,i)=>{const it=labels.get(keys[i]);return it?{...r,zh:it.zh,mt_issue:it.issue}:r}));
  all=model.docs.map((d,i)=>{
    const it=labels.get(keys[i]);
    return {...d,meta:it||suggest(db[i],i),reviewed:!!it,hit:d.hits.some(a=>a.length)};
  });
  const n=all.filter(x=>x.reviewed).length;
  sources=model.bySource;dictionary=model.groups.map(g=>g.name);
  message(!db.length?"当前浏览器没有真实评论。请回到采集平台，在采集所用的浏览器中打开本页。":"全库 "+all.length+" 条　·　已载入逐条语义分组 "+n+" 条　·　自动建议 "+(all.length-n)+" 条。"+(n<all.length?" 可载入本地分组文件。自动建议未经逐条复核。":" 所有原始记录均保留。分组为研究辅助，需结合原文复核。"));
  $("rule").textContent=T.rule+" "+T.limits;
  reset();
  const preset=new URLSearchParams(location.search).get("platform");
  const desired=preset==="douyin"?"抖音":preset==="youtube"?"YouTube":"";
  if(desired&&all.some(d=>platformOf(d)===desired))changePlatform(desired);
 }
 function aggregate(arr,key){
  const map=new Map();
  for(const d of arr)for(const name of new Set([d.meta[key]].flat().filter(Boolean))){
   if(!map.has(name))map.set(name,[]);map.get(name).push(d);
  }
  return [...map].sort((a,b)=>b[1].length-a[1].length);
 }
 function plot(id,groups){
  const max=groups[0]?.[1].length||1;
  $(id).replaceChildren(...groups.map(([name,arr])=>{
    const b=btn("",()=>pick(name,arr)),track=node("i"),fill=node("em");
    fill.style.width=(100*arr.length/max)+"%";track.append(fill);
    b.append(node("span",name),node("b",arr.length+" · "+T.num(arr.length,set.length)),track);return b;
  }));
  $(id).scrollTop=0;
 }
 let platform="",keys=[],sources=[],dictionary=[];
 const platformOf=d=>d.r.platform||"未标注";
 function changePlatform(p){
  platform=p;
  const options=sources.filter(s=>!p||platformOf(s.docs[0])===p);
  $("video").replaceChildren(new Option("全部视频 · "+options.length+" 个来源",""),...options.map(s=>new Option(s.docs.length+" 条 · "+s.name,s.key)));
  $("scope").value="";render();
 }
 function platformTabs(){
  const counts=new Map([["",all.length]]);
  for(const d of all)counts.set(platformOf(d),(counts.get(platformOf(d))||0)+1);
  $("platforms").replaceChildren(...[...counts].map(([p,n])=>{
   const b=btn((p||"全部平台")+" · "+n,()=>changePlatform(p));
   b.setAttribute("aria-pressed",String(p===platform));return b;
  }));
 }
 function compare(){
  const groups=new Map(),twoPlatforms=!platform&&new Set(set.map(platformOf)).size>1;
  for(const d of set){
   const key=twoPlatforms?platformOf(d):d.source;
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(d);
  }
  $("comparison").hidden=groups.size<2;
  if(groups.size<2)return;
  const key=$("metric").value;
  $("compTitle").textContent=(twoPlatforms?"分平台":"分视频")+"对照";
  const table=node("table"),head=table.createTHead().insertRow(),body=table.createTBody();
  head.append(node("th",key==="words"?"词语 · 前 30":"类别"));
  const columns=[...groups].map(([k,rows])=>{
   const name=twoPlatforms?k:rows[0].r.video_title||rows[0].r.video_id||k;
   const th=node("th"),label=node("span",name+" · "+rows.length);
   label.title=name;label.textContent=rows.length+" 条 · "+name;th.append(label);head.append(th);
   return {name,docs:new Set(rows)};
  });
  const data=key==="words"?[...words].sort((a,b)=>b.docs.length-a.docs.length).slice(0,30).map(f=>[f.word,f.docs]):
   key==="groups"?dictionary.map((name,i)=>[name,set.filter(d=>d.hits[i].length)]):aggregate(set,key);
  if(!data.length){$("matrix").textContent="当前范围没有该指标的记录。";return}
  for(const [name,arr] of data){
   const row=body.insertRow();row.insertCell().textContent=name;
   for(const col of columns){
    const subset=arr.filter(d=>col.docs.has(d)),pct=T.num(subset.length,col.docs.size);
    const b=btn(subset.length+" · "+pct,()=>pick(col.name+" / "+name,subset));
    b.style.setProperty("--pct",pct);b.disabled=!subset.length;row.insertCell().append(b);
   }
  }
  $("matrix").replaceChildren(table);$("matrix").scrollTop=0;
 }
 $("metric").onchange=compare;
 function reset(){
  $("unique").value="";$("metric").value=$("kind").value="main";changePlatform("");
 }
 function render(){
  platformTabs();
  const scope=$("scope").value,v=$("video").value;
  const seen=new Set();
  set=all.filter(d=>{
   if((platform&&platformOf(d)!==platform)||(v&&d.source!==v))return false;
   if(scope&&!(scope==="miss"?!d.hit:scope==="hit"?d.hit:d.r.comment_level==="回复"))return false;
   const key=JSON.stringify([d.source,d.original]);
   if($("unique").value&&seen.has(key))return false;
   seen.add(key);return true;
  });
  const n=set.length,focus=set.filter(d=>d.meta.focus),extra=focus.filter(d=>!d.hit),miss=set.filter(d=>!d.hit);
  $("download").disabled=!set.length;
  $("stats").replaceChildren(...[["当前评论",n],["已逐条归类",set.filter(d=>d.reviewed).length],["有多个含义",set.filter(d=>d.meta.sub.length>1).length],["文化释义线索",focus.length]].map(([name,k])=>{const a=node("div");a.append(node("span",name),node("b",k));return a}));
  const kind=$("kind").value;summary=aggregate(set,kind);lenses=aggregate(set,"focus");
  $("hints").textContent=summary.length+" 组。"+(kind==="main"?"每条只计一次，合计 "+n+" 条。":"一条可在不同组各计一次。")+"点击任一组查看相似表达。";
  plot("bars",summary);plot("focus",lenses);
  $("lensTitle").textContent=focus.length+" 条线索，涉及 "+lenses.length+" 个方向";
  $("lensNote").textContent=focus.length?"其中 "+extra.length+" 条未命中原词表。按具体文化对象与解释行为选取，不能直接当作文化适应率。":"没有已确认的文化线索。只统计已载入的逐条分组。";
  $("allLens").disabled=!focus.length;$("extra").disabled=!extra.length;
  $("allLens").onclick=()=>pick("文化释义线索",focus);$("extra").onclick=()=>pick("原词表外的文化线索",extra);
  const vocab=new Map();
  for(const d of set)for(const word of d.tokens){
   if(!vocab.has(word))vocab.set(word,{word,tf:0,docs:[]});
   const f=vocab.get(word);f.tf++;if(f.docs.at(-1)!==d)f.docs.push(d);
  }
  words=[...vocab.values()];compare();renderWords();pick("全部",set,false);
 }
 function renderWords(){
  words.sort((a,b)=>$("order").value==="tf"?b.tf-a.tf||b.docs.length-a.docs.length:b.docs.length-a.docs.length||b.tf-a.tf);
  const box=$("words");box.replaceChildren();box.scrollTop=0;
  let start=0;
  function more(){box.querySelector(".more")?.remove();
   for(const f of words.slice(start,start+60)){
    const b=btn("",()=>pick("出现「"+f.word+"」",f.docs));b.className="words";
    b.append(node("span",f.word),node("span",f.tf),node("span",f.docs.length));box.append(b);
   }
   start+=60;if(start<words.length){const b=btn("更多词语",more);b.className="more";box.append(b);}
  }more();
 }
 function pick(name,arr,scroll=true){
  selection=name;base=arr;$("q").value="";filter();
  const subs=aggregate(arr,"sub").filter(([k,list])=>list.length<arr.length);
  $("slices").replaceChildren(...subs.slice(0,12).map(([k,list])=>btn(k+" · "+list.length,()=>pick(k,list))));
  if(scroll)$("evidence").scrollIntoView();
 }
 function filter(){
  const q=T.norm($("q").value.trim());
  view=base.filter(d=>!q||T.norm([d.meta.id,d.original,d.zh,d.meta.note,d.meta.main,...d.meta.sub,d.meta.focus,d.r.comment_id].join(" ")).includes(q));page=0;list();
 }
 function list(){
  const last=Math.max(1,Math.ceil(view.length/8));$("selected").textContent=selection+" · "+view.length+" 条";
  $("prev").disabled=page===0;$("next").disabled=page+1>=last;$("csv").disabled=!view.length;$("pg").textContent=(page+1)+" / "+last;
  $("list").replaceChildren(...view.slice(page*8,page*8+8).map(d=>{
    const a=node("article"),m=d.meta;
    a.append(node("strong",[platformOf(d),m.id,m.main,m.origin,m.uncertain?"语境待核":""].filter(Boolean).join(" · ")),node("blockquote",d.original));
    if(d.zh&&d.zh!==d.original)a.append(node("p","参考译文　"+d.zh));
    a.append(node("p","相近含义　"+m.sub.join(" / ")));
    if(m.note!==m.sub.join(" · "))a.append(node("p","判断依据　"+m.note));
    if(m.focus){const note=node("p",m.focus+"　"+m.why);note.className="gold";a.append(note);}
    a.append(node("small",[d.hit?"原词表命中":"原词表未命中",d.r.comment_level,d.r.video_title||d.r.video_id].filter(Boolean).join(" · ")));return a;
  }));
 }
 const detail=arr=>[["编号","视频","链接","评论ID","层级","原文","参考译文","主要语义","涉及主题","相近含义","判读说明","文化线索","解释边界","原词表","来源","语境待核","平台","视频ID"],...arr.map(d=>[d.meta.id,d.r.video_title,d.r.video_url,d.r.comment_id,d.r.comment_level,d.original,d.zh,d.meta.main,d.meta.topics.join(" / "),d.meta.sub.join(" / "),d.meta.note,d.meta.focus,d.meta.why,d.hit?"命中":"未命中",d.meta.origin,d.meta.uncertain?"是":"否",platformOf(d),d.r.video_id])];
 function exportAll(){
  const all=set,files={},csv=(name,rows)=>{files[name+".csv"]="\ufeff"+rows.map(row=>row.map(v=>{
   let s=String(v??"");if(/^\s*[=+@\-]|^[\r\t\n]|^\d{15,}$/.test(s.normalize("NFKC")))s="'"+s;return '"'+s.replaceAll('"','""')+'"';
  }).join(",")).join("\r\n")};
  for(const [key,label] of [["main","01-主要语义"],["topics","02-多重主题"],["sub","03-相近表达"],["focus","04-文化线索"]]){
    csv(label,[["分组","条数","占所选","原词表未命中","逐条归类","自动建议"],...aggregate(all,key).map(([k,arr])=>[k,arr.length,T.num(arr.length,all.length),arr.filter(d=>!d.hit).length,arr.filter(d=>d.reviewed).length,arr.filter(d=>!d.reviewed).length])]);
  }
  csv("05-所选逐条证据",detail(all));csv("06-原词表外的文化线索",detail(all.filter(d=>!d.hit&&d.meta.focus)));
  csv("07-按语义排列原文", [detail([])[0],...aggregate(all,"sub").flatMap(([k,arr])=>detail(arr).slice(1).map(r=>{r[9]=k;return r}))]);
  const model=T.analyze(all.map(d=>({...d.r,zh:d.zh,mt_issue:d.meta.issue??d.r.mt_issue})));
  csv("08-所选高频词",[["词语","出现次数","涉及评论数","占比"],...model.freq.sort((a,b)=>b.tf-a.tf).map(f=>[f.word,f.tf,f.docs.length,T.num(f.docs.length,all.length)])]);
  csv("09-各视频主要语义",[["视频","链接","总评论数","主类","条数","页内占比"],...model.bySource.flatMap(s=>aggregate(all.filter(d=>d.source===s.key),"main").map(([k,arr])=>[s.name,arr[0].r.video_url,s.docs.length,k,arr.length,T.num(arr.length,s.docs.length)]))]);
  const sliceBy=(name,fn)=>{
   const groups=new Map();
   for(const d of all){const k=fn(d);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(d)}
   const table=[["范围","记录数","指标","项目","涉及评论数","占比","词频或共现并集"]];
   for(const [k,rows] of groups){
    for(const [key,label] of [["main","主类"],["focus","文化线索"],["sub","细分含义"]])
     for(const [topic,a] of aggregate(rows,key))table.push([k,rows.length,label,topic,a.length,T.num(a.length,rows.length),""]);
    const m=T.analyze(rows.map(d=>d.r));
    for(const f of m.freq)table.push([k,rows.length,"词频",f.word,f.docs.length,T.num(f.docs.length,rows.length),f.tf]);
    for(const f of m.groups)table.push([k,rows.length,"词组",f.name,f.docs.length,T.num(f.docs.length,rows.length),""]);
    for(const f of m.pairs)table.push([k,rows.length,"词组共现",f.a.name+" × "+f.b.name,f.both.length,T.num(f.both.length,rows.length),f.union]);
   }
   csv(name,table);
  };
  sliceBy("10-分平台对照",platformOf);
  sliceBy("11-分视频对照",d=>[platformOf(d),d.r.video_id||d.r.video_url,d.r.video_title].join(" · "));
  files["说明.txt"]=[platform||"全部平台",...["video","scope","unique"].map(k=>$(k).selectedOptions[0].textContent),all.length+" 条"].join(" / ")+"\n"+document.querySelector("details").textContent+"\n主类合计等于所选条数。多主题和按语义排列原文允许同一条多次出现。自动建议未经人工确认。文化线索仅基于载入的分组。\n"+T.rule+"\n"+T.dictionary;
  saveFile(archive(files),"application/zip",(platform||"跨平台")+"-语义分布与同义评论.zip");
 }
 $("unique").onchange=$("video").onchange=$("scope").onchange=$("kind").onchange=render;$("reset").onclick=reset;$("order").onchange=renderWords;
 $("q").oninput=filter;$("prev").onclick=()=>{page--;list();$("evidence").scrollIntoView()};$("next").onclick=()=>{page++;list();$("evidence").scrollIntoView()};
 $("clear").onclick=()=>pick("全部",set);$("csv").onclick=()=>csvDownload(detail(view),"当前语义分组");$("download").onclick=exportAll;
 $("load").onclick=()=>$("file").click();
 $("file").onchange=async()=>{
   const f=$("file").files[0];if(!f)return;
   try{
    if(f.size>20000000)throw Error("请使用不超过 20 MB 的语义分组文件。");
    accept(JSON.parse(await f.text()));refresh();
    if(!project)try{localStorage.setItem(cacheKey,JSON.stringify({version:"semantic-1",items:[...labels.values()]}))}catch{message("载入成功，但本地空间不足。请保留文件，下次重新载入。",true)}
   }catch(e){message(e.message,true)}
   $("file").value="";
 };
 if(!project)window.addEventListener("storage",e=>{if(!e.key||e.key===cacheKey||e.key==="comments.research.web.v1"){labels=new Map();init();}});
 init();
})();
