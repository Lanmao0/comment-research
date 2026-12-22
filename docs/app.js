"use strict";
const $=id=>document.getElementById(id);
function el(name,text,cls){
  const e=document.createElement(name);
  if(text!=null)e.textContent=text;
  if(cls)e.className=cls;
  return e;
}
function options(node,items,placeholder,keep=true){
  const previous=keep?node.value:"";
  const list=placeholder?[["",placeholder],...items]:items;
  node.replaceChildren(...list.map(([k,v])=>new Option(v,k)));
  if(list.some(([k])=>k===previous))node.value=previous;
}
const storageKey="comments.research.web.v1", shareURL="https://lanmao0.github.io/comment-research/";
let stored=null,local=true,db={rows:[],profile:{...defaults},demo:true};
let pool=[],shown=[],page=0,platformView=false,fileMode=false,busy=false;
const warn=s=>$("notice").textContent=s;
const message=(id,text)=>$(id).querySelector(".message").textContent=text;
try{
  stored=localStorage.getItem(storageKey);
  if(stored)db=JSON.parse(stored);
  if(!Array.isArray(db.rows)||!db.profile)throw Error();
  localStorage.setItem(storageKey+".check","1");localStorage.removeItem(storageKey+".check");
}catch{
  local=false;db={rows:[],profile:{...defaults},demo:true};
  warn("本浏览器无法保存数据，本次操作仅在当前页面有效，离开前请导出。");
}
function write(changes){
  const next={...db,...changes};
  if(local){
    const raw=JSON.stringify(next);
    if(localStorage.getItem(storageKey)!==stored)throw Error("另一个页面修改了数据。请刷新后重试。");
    try{localStorage.setItem(storageKey,raw);}catch{throw Error("本地存储空间不足，未写入。请分批导入或先做好备份。");}
    stored=raw;
  }
  db=next;
}
function patchRows(changes){
  const rows=db.rows.map(row=>changes.has(row)?{...row,...changes.get(row)}:row);
  const original=db.rows;
  write({rows});
  for(const row of original)if(changes.has(row))Object.assign(row,changes.get(row));
  db.rows=original;
}
function reset(){
  if(local)warn("");
  for(const id of ["source","platform","category","tr-filter","search"])$(id).value="";
  page=0;render();
}
function render(){
  const demo=db.demo,all=demo?sample:db.rows;
  $("topic").textContent=db.profile.title;
  $("mode").classList.toggle("sample",demo);
  $("modeText").textContent=demo?"演示模式 · 12 条虚构评论，采集后自动切换":"我的数据 · "+db.rows.length+" 条，保存在当前浏览器";
  $("switch").textContent=demo?(db.rows.length?"返回我的数据":"开始使用"):"查看演示";
  $("export").disabled=demo||!all.length;
  const networks=[...new Set(all.map(r=>r.platform))];
  options($("platform"),networks.map(n=>[n,n]),"全部平台");
  const filtered=all.filter(r=>!$("platform").value||r.platform===$("platform").value);
  const sources=new Map(filtered.map(r=>[srcKey(r),srcName(r)]));
  options($("source"),[...sources],"全部视频");
  const terms=db.profile.terms.toLowerCase().split(/[、,，；;\n]/).map(s=>s.trim()).filter(Boolean);
  const selected=filtered.filter(r=>!$("source").value||srcKey(r)===$("source").value);
  pool=selected.map(r=>({...classify(r,terms),_raw:r}));
  CommentMethods.update({rows:pool,demo,desktop:false,title:db.profile.title,
    setting:JSON.stringify([db.profile.title,db.profile.terms]),
    scope:[$("platform").selectedOptions[0].text,$("source").selectedOptions[0].text].join(" · "),
    saveGround:changes=>{
      const live=new Set(db.rows),updates=new Map();
      for(const [item,ground,translation,review] of changes){
        const row=item._raw;
        if(!live.has(row))throw Error("原评论已变更，请刷新。");
        updates.set(row,{ground,zh:row.zh||translation||"",...review});
      }
      patchRows(updates);render();
    },
    saveWeb:(item,manual)=>{
      const idx=db.rows.indexOf(item._raw);
      if(idx<0)throw Error("原评论已变更，请重新打开。");
      patchRows(new Map([[item._raw,{manual}]]));render();
    }
  });
  $("scope").textContent=(pool.length?new Set(pool.map(srcKey)).size:0)+" 个来源 · "+pool.length+" 条评论";
  $("empty").hidden=!!pool.length;$("report").hidden=!pool.length;
  const m=metrics(pool);
  const count=label=>pool.filter(r=>r.category===label).length;
  $("metrics").replaceChildren(...[
    ["全部评论",m.n,"无效 "+count(labels[3])+" 条"],
    ["核心评论",m.k,"占全部 "+ratio(m.k,m.n)],
    ["明确受阻率",ratio(m.b,m.k),m.b+" 条受阻，含弃看"],
    ["兴趣表达率",ratio(m.i,m.k),m.i+" 条表达兴趣"]
  ].map(([title,val,hint])=>{
    const item=el("div",null,"metric");item.append(el("span",title),el("strong",val),el("span",hint,"sub"));return item;
  }));
  $("note").textContent=(m.k?"核心评论中，"+m.both+" 条同时表达兴趣和受阻。":"暂无核心评论，比例留空。")+
    "计数单位为评论，不代表人数。"+(count(labels[4])?count(labels[4])+" 条待译。":"")+(pool.some(r=>r.translation==="原文初筛"&&r.category!==labels[3])?"部分外语按原文初筛。":"");
  function bars(id,names,values,total){
    $(id).replaceChildren(...names.map((name,j)=>{
      const bar=el("button",null,"bar"),rail=el("i"),fill=el("b");
      fill.style.width=(total?values[j]/total*100:0)+"%";rail.append(fill);
      bar.append(el("span",name),rail,el("span",values[j]+" 条 · "+ratio(values[j],total)));
      bar.onclick=()=>{$("category").value=name;$("search").value=$("tr-filter").value="";page=0;records();$("details").scrollIntoView();};
      return bar;
    }));
  }
  bars("rel",labels,labels.map(count),m.n);
  bars("levels",levels,levels.map(name=>m.core.filter(r=>r.level===name).length),m.k);
  const langs=new Map();
  for(const r of pool)if(r.mt_lang)langs.set(r.mt_lang,(langs.get(r.mt_lang)||0)+1);
  options($("tr-filter"),[...langs].sort((a,b)=>b[1]-a[1]).map(([k,n])=>[k,k+" · "+n+" 条"]),"全部语种");
  $("tr-filter").hidden=!langs.size;
  table();records();window.CommentTranslate?.refresh();
}
function table(){
  const [header,...body]=comparison(pool,platformView);
  const tr=(fields,type)=>{const row=el("tr");row.append(...fields.map(f=>el(type,f)));return row;};
  $("sumHead").replaceChildren(tr(header,"th"));
  $("sumBody").replaceChildren(...body.map(r=>tr(r,"td")));
  $("compare").textContent=platformView?"按维度对照":"按平台对照";
  $("dimensionNote").textContent=(platformView?"各平台单独统计。":"同一条评论可涉及多个维度。")+"受阻率和兴趣率均以本组核心评论为分母。";
}
function records(){
  const cat=$("category").value,q=$("search").value.trim().toLowerCase();
  shown=pool.filter(r=>(!$("tr-filter").value||r.mt_lang===$("tr-filter").value)&&(!cat||(cat==="外语未译"&&needsChinese(r))||r.category===cat||r.level===cat||(cat==="兴趣表达"&&r.interest))&&
    (!q||[r.text,r.zh,r.video_title].some(s=>(s||"").toLowerCase().includes(q))));
  const pages=Math.max(1,Math.ceil(shown.length/8));
  page=Math.min(page,pages-1);
  $("hits").textContent=shown.length+" 条";
  $("clear").disabled=db.demo||!shown.length;
  $("comments").replaceChildren(...shown.slice(page*8,page*8+8).map(r=>{
    const item=el("div",null,"comment");
    item.append(el("p",r.zh||r.text));
    if(r.zh&&r.zh!==r.text)item.append(el("p",r.text,"sub"));
    const line=el("div",null,"sub");
    line.append(el("span",r.category,r.level?"tag core":"tag"),[r.reason,r.level,r.interest?"表达兴趣":"",r.bridge].filter(Boolean).join(" · "));
    item.append(line,el("div",[srcName(r),r.comment_level,r.mt_lang,r.translation,!r.zh&&r.mt_issue].filter(Boolean).join(" · "),"sub"));return item;
  }));
  if(!shown.length)$("comments").append(el("p","当前筛选没有匹配评论。","sub"));
  $("counter").textContent=(page+1)+" / "+pages;
  $("prev").disabled=page===0;$("next").disabled=page===pages-1;
}
function errorNotice(e){warn(e.message);window.scrollTo(0,0);}
$("switch").onclick=()=>{try{write({demo:!db.demo});reset();}catch(e){errorNotice(e);}};
$("platform").onchange=()=>{$("source").value="";page=0;render();};
$("source").onchange=()=>{page=0;render();};
$("compare").onclick=()=>{platformView=!platformView;table();};
$("prev").onclick=()=>{page--;records();$("details").scrollIntoView();};
$("next").onclick=()=>{page++;records();$("details").scrollIntoView();};
$("search").oninput=$("category").onchange=$("tr-filter").onchange=()=>{page=0;records();};
options($("category"),[...labels,...levels,"兴趣表达","外语未译"].map(t=>[t,t]),"全部分类");
options($("network"),platforms.map(t=>[t,t]),"自动识别");
for(const btn of document.querySelectorAll("[data-close]"))btn.onclick=()=>btn.closest("dialog").close();
for(const btn of document.querySelectorAll("[data-open]"))btn.onclick=()=>{
  const id=btn.dataset.open;
  if($(id).querySelector(".message"))message(id,"");
  if(id==="settings"){$("thesis").value=db.profile.title;$("terms").value=db.profile.terms;}
  if(id==="downloads")$("exportNote").textContent="Excel 和 CSV 包含所选平台与视频的 "+pool.length+" 条评论，不受下方分类或搜索限制。JSON 备份包含全部 "+db.rows.length+" 条真实评论。";
  if(id==="deletion"){
    if(db.demo||!shown.length)return;
    const sources=new Map(shown.map(r=>[srcKey(r),srcName(r)]));
    options($("pick"),[...sources],sources.size>1?"请选择视频":"",false);plan();
  }
  $(id).showModal();
};
const pcURL=shareURL+"#start";
const invitation=["视频评论研究台 · 电脑使用入口",pcURL,
  "用 Chrome 或 Edge 打开，无需注册。首次采集按页面提示安装助手，刷新后粘贴视频链接，点「打开并采集」。",
  "已有评论文件可以直接导入。点「扎根编码与 NVivo」查看候选编码和导出工程。数据保存在自己的浏览器，请及时备份。"].join("\n");
for(const [id,content] of [["copy",shareURL],["copy-pc",pcURL],["copy-invite",invitation]]){
  $(id).onclick=async()=>{
    try{await navigator.clipboard.writeText(content);message("sharing","已复制，可以直接发给朋友。");}
    catch{message("sharing",content);window.getSelection().selectAllChildren($("sharing").querySelector(".message"));}
  };
}
$("profile").onsubmit=e=>{
  e.preventDefault();
  try{
    write({profile:{title:$("thesis").value.trim()||defaults.title,terms:$("terms").value.trim()}});
    $("settings").close();reset();
  }catch(err){$("settings").close();errorNotice(err);}
};
function tab(file){
  fileMode=file;
  $("fileTab").classList.toggle("active",file);$("pasteTab").classList.toggle("active",!file);
  $("pasted").hidden=file;$("upload").hidden=!file;
  message("intake","");
}
$("fileTab").onclick=()=>tab(true);$("pasteTab").onclick=()=>tab(false);
$("url").oninput=()=>{const info=identify($("url").value);if(info.platform)$("network").value=info.platform;};
$("template").onclick=()=>csvDownload([["平台","视频标题","视频链接","视频ID","评论ID","评论原文","中文译文"]],"评论导入模板");
$("intake").oncancel=e=>{if(busy)e.preventDefault();};
$("addForm").onsubmit=async e=>{
  e.preventDefault();
  if(busy)return;
  busy=true;
  const controls=[...$("intake").querySelectorAll("button,input,textarea,select")];
  controls.forEach(b=>b.disabled=true);
  try{
    const info=identify($("url").value);
    if($("url").value.trim()&&!info.url)throw Error("未识别到支持的视频链接，可留空并填写平台与视频标题。");
    const base={url:info.url,platform:info.platform||$("network").value,title:$("title").value.trim()};
    let raw;
    if(fileMode){
      const f=$("file").files[0];
      if(!f||f.size>5*1024*1024)throw Error("请选择不超过 5 MB 的评论文件。");
      const buffer=await f.arrayBuffer();
      let text;
      try{text=new TextDecoder("utf-8",{fatal:true}).decode(buffer);}catch{text=new TextDecoder("gb18030").decode(buffer);}
      raw=readFileText(text,f.name);
    }else{
      raw=$("lines").value.trim().split(/\r?\n/).map(s=>{const [text,zh]=s.split("\t");return {text,zh};});
    }
    if(raw.length>10000)throw Error("一次最多处理 1 万条，请分批添加。");
    const ids=new Set(db.rows.filter(r=>r.comment_id).map(r=>srcKey(r)+r.comment_id));
    const batch=raw.map(r=>normalizeRow(r,base)).filter(r=>{
      if(!r)return false;
      if(!r.comment_id)return true;
      const key=srcKey(r)+r.comment_id;
      if(ids.has(key))return false;ids.add(key);return true;
    });
    if(!batch.length)throw Error("没有可添加的评论。请核对评论原文列、空行及重复的评论 ID。");
    if(batch.some(r=>r.text.length>32000||r.zh.length>32000))throw Error("单条评论或译文过长，请检查文件分列。");
    const untitled=batch.filter(r=>!r.video_url&&!r.video_title&&!r.video_id);
    if(untitled.length){
      const label="导入批次 "+new Date().toLocaleString("zh-CN",{hour12:false});
      untitled.forEach(r=>r.video_title=label);
    }
    const translationMode=$("translate").value;
    write({rows:[...db.rows,...batch],demo:false});
    $("intake").close();$("addForm").reset();reset();
    if(local)warn("已添加 "+batch.length+" 条评论。"+(raw.length>batch.length?"已跳过空白、演示或重复编号的记录 "+(raw.length-batch.length)+" 条。":""));
    window.scrollTo(0,0);
    window.CommentTranslate?.added(batch,translationMode);
  }catch(err){message("intake",err instanceof SyntaxError?"JSON 格式不正确，请检查文件。":err.message);}
  finally{busy=false;controls.forEach(b=>b.disabled=false);}
};
function plan(){
  const key=$("pick").value;
  const group=db.rows.filter(r=>srcKey(r)===key);
  $("confirm").disabled=!group.length;
  $("confirm").textContent=group.length?"确认清除 "+group.length+" 条":"确认清除";
  if(!group.length){$("plan").textContent="每次只清除一个视频的数据。";return;}
  const r=group[0];
  $("plan").textContent=srcName(r)+" "+(r.video_id||r.video_url||"（按同平台、同标题合并）")+"。筛选匹配 "+shown.filter(r=>srcKey(r)===key).length+" 条，将清除这个来源的全部 "+group.length+" 条评论及译文。操作无法撤销。";
}
$("pick").onchange=plan;
$("confirm").onclick=()=>{
  const key=$("pick").value;
  if(!key||db.demo)return;
  try{
    const rows=db.rows.filter(r=>srcKey(r)!==key),n=db.rows.length-rows.length;
    write({rows});
    if(local){
      const cache="research.semantic.labels.v1";
      try{
        const pack=JSON.parse(localStorage.getItem(cache)||"null");
        if(pack){
          const keep=new Set(rows.map(r=>JSON.stringify([r.platform,r.video_id,r.comment_id,r.text])));
          pack.items=pack.items.filter(it=>keep.has(JSON.stringify([it.platform,it.video,it.cid,it.text])));
          if(pack.items.length)localStorage.setItem(cache,JSON.stringify(pack));else localStorage.removeItem(cache);
        }
      }catch{localStorage.removeItem(cache);}
    }
    $("deletion").close();reset();if(local)warn("已清除 "+n+" 条评论，统计已更新。");window.scrollTo(0,0);
  }catch(e){message("deletion",e.message);}
};
$("json").onclick=$("saveFirst").onclick=()=>saveFile(JSON.stringify({format:"comment-research-web-1",rows:db.rows}),"application/json","评论备份.json");
$("csv").onclick=()=>csvDownload(detailTable(pool),"评论明细");
$("xlsx").onclick=()=>{try{xlsxDownload(pool,db.profile);}catch{message("downloads","无法生成 Excel，请尝试 CSV 或缩小所选范围。");}};
render();
