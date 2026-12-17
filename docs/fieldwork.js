"use strict";
function fieldwork(root){
  const G=Grounded, by=id=>root.querySelector("#g-"+id);
  const el=(tag,text,cls)=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
  root.innerHTML=`
    <div class="m-intro"><h3>扎根理论取向的质性分析</h3><div class="g-tools">
    <button id="g-load">载入研读编码</button><input type="file" id="g-file" accept=".json" hidden>
    <button id="g-project" class="m-primary">导出 NVivo 工程</button>
    <button id="g-book">代码本 QDC</button><button id="g-table">证据表 CSV</button><button id="g-backup">编码备份</button></div></div>
    <p id="g-stats"></p><p id="g-alert" role="status"></p>
    <details><summary>如何解释编码，怎样导入 NVivo？</summary>
      <p>以单条评论为语境，用连续原句标记行动或判断。一条可有多处开放码。先比较相似与不同的片段，修订主轴范畴，再提出核心范畴、解释条件与反例。对新材料进行理论抽样，记录哪一轮改变了解释。</p>
      <p>新评论使用句式初筛，未命中时按本范围已研读片段的连续双字重合度提示相似编码。它不能独立理解反讽或证明因果。载入研读编码时按来源、编号和原文匹配已有记录，保留已有修订。网页版可载入带旧版记录的复核包，全部匹配且确认后才会更新 AI 编码和机译。网页版新增样本可从顶部「导入已有数据」导入研读 JSON。</p>
      <p>NVivo 15 用「文件 → 打开项目」转换 QDPX，可保留原文、节点和编码位置。QDC 只含树状代码本。导出按上方平台与视频范围，包含暂排和待判材料，列表筛选只用于浏览。请对照 CSV 检查表情、换行附近的引文。文件含原文和来源，请妥善保管。</p>
      <p>方法参考　<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6318722/" target="_blank" rel="noreferrer">持续比较与理论抽样</a>　<a href="https://community.lumivero.com/s/article/NV15Mac-Content-projects-teamwork-refi-qda-standard?language=en_US" target="_blank" rel="noreferrer">NVivo 导入说明</a></p>
    </details>
    <section class="g-hyp"><div class="m-intro"><h3>选择性编码 · 比较解释与反例</h3><button id="g-reset">显示全部材料</button></div>
    <p class="m-sub">点选下列证据回看原句。不同评论不能拼成同一个人的变化过程。</p><div id="g-pairs"></div>
    <details id="g-contrast"><summary>自选两个开放码，比较共现与差异</summary>
      <div class="m-fields"><select id="g-left" aria-label="比较开放码一"></select><select id="g-right" aria-label="比较开放码二"></select></div>
      <div id="g-diff" class="g-case"></div><div class="m-contrasts" id="g-example"></div>
    </details>
    <details><summary>写下核心范畴与理论备忘</summary><p class="m-sub">记录支持材料、反例、替代解释和下一轮抽样。保存在当前浏览器，按选题和来源区分，随工程及编码备份导出。</p><textarea id="g-memo" rows="4" maxlength="6000" placeholder="在什么条件下，观众借助什么资源，采取了什么行动？哪条评论会推翻这个解释？"></textarea><button id="g-save">保存备忘</button></details></section>
    <div class="g-grid"><div><h3>主轴范畴</h3><p class="m-sub">按评论计数，可跨范畴</p><div id="g-tree"></div></div>
    <div><div class="m-intro"><h3>开放编码 · 原文与判读</h3><span id="g-n"></span></div>
    <div class="g-filters"><select aria-label="材料角色" id="g-role"></select><input type="search" id="g-search" placeholder="编号、开放码、原句或备忘" aria-label="搜索编码"></div>
    <div id="g-items"></div><div class="m-intro"><button id="g-prev">上一页</button><span id="g-page"></span><button id="g-next">下一页</button></div></div></div>
    <dialog id="g-edit"><form id="g-form"><div class="m-intro"><h3>修订片段与范畴</h3><button type="button" id="g-close">取消</button></div>
    <blockquote id="g-text"></blockquote><label>对当前解释的作用<select id="g-kind"></select></label>
    <div id="g-fields"></div><datalist id="g-axes"></datalist><datalist id="g-codes"></datalist>
    <p id="g-error" role="alert"></p><div class="m-intro"><button type="button" id="g-add">再编码一处</button><button class="m-primary" type="submit">保存修订</button></div></form></dialog>`;
  const key="comment.research.ground.1",dkey=key+".desktop";
  let params,records=[],axis="",page=0,subset=null,active,axes,session="",scopeKey="",notes={},dirty=false;
  const say=s=>by("alert").textContent=s;
  const names=()=>G.roles.map(n=>new Option(n,n));
  by("role").replaceChildren(new Option("全部材料角色",""),...names());by("kind").replaceChildren(...names());
  function reset(){axis="";subset=null;page=0;by("role").value=by("search").value="";}
  function update(opts){
    params=opts;
    if(opts.desktop&&!opts.demo){
      try{
        const live=new Set(opts.live),stored=localStorage.getItem(dkey);
        notes=JSON.parse(stored||"{}");
        for(const id in notes)if(!live.has(id))delete notes[id];
        if(stored&&JSON.stringify(notes)!==stored)localStorage.setItem(dkey,JSON.stringify(notes));
      }catch{notes={};}
    }
    const now=JSON.stringify([opts.title,opts.scope,opts.demo,opts.desktop,[...new Set(opts.rows.map(r=>r.video_id||r.video_url||r.video_title))].sort()]);
    if(now!==session){session=now;reset();say("");}
    if(!root.hidden)render();
  }
  const getGround=r=>params.demo?null:params.desktop?notes[r.row_id]:r.ground;
  function store(changes){
    if(params.demo)throw Error("演示评论不能保存。");
    if(!params.desktop)return params.saveGround(changes);
    const next=JSON.parse(localStorage.getItem(dkey)||"{}");
    for(const [r,g] of changes){
      if(JSON.stringify(notes[r.row_id])!==JSON.stringify(next[r.row_id]))throw Error("编码已被其他窗口修改，请刷新。");
      next[r.row_id]=g;
    }
    localStorage.setItem(dkey,JSON.stringify(next));notes=next;render();
  }
  function render(){
    if(!params)return;
    records=G.analyze(params.rows,getGround);axes=G.tree(records);
    const coded=records.filter(x=>["AI 逐条研读","研究者修订"].includes(x.g.origin)).length;
    const n=records.length,rev=records.filter(x=>x.g.origin==="研究者修订").length;
    by("stats").textContent=(params.demo?"虚构演示 · 不可导出　":"")+n+" 条评论　"+records.reduce((a,x)=>a+x.g.items.length,0)+" 处编码　"+axes.size+" 个范畴　"+(coded-rev)+" 条 AI 研读　"+rev+" 条研究者修订　"+(n-coded)+" 条自动候选";
    for(const id of ["project","book","table","backup","load","save"])by(id).disabled=params.demo||!n;
    const mk=key+session;
    if(scopeKey!==mk){scopeKey=mk;dirty=false;try{by("memo").value=params.demo?"":localStorage.getItem(mk)||"";}catch{by("memo").value="";}}
    const t=by("tree");t.replaceChildren();
    const groups=[...axes].map(([a,b])=>[a,new Set([...b.values()].flat().map(l=>l.row)).size]).sort((x,y)=>y[1]-x[1]);
    if(!axes.has(axis))axis="";
    for(const [a,k] of groups){
      const b=el("button","","g-axis");b.append(el("span",a),el("b",k));
      b.style.setProperty("--n",(100*k/groups[0][1])+"%");b.setAttribute("aria-pressed",String(axis===a));
      b.onclick=()=>{const toggle=axis===a;reset();if(!toggle)axis=a;render();by("n").scrollIntoView({block:"center"});};
      t.append(b);
    }
    if(subset&&!records.some(x=>subset.has(x.r)))subset=null;
    const pairs=by("pairs");pairs.replaceChildren();
    function link(label,re){
      const group=records.filter(({g})=>g.items.some(it=>re.test(it.code)));
      if(!group.length)return null;
      const b=el("button",label+" · "+group.length+" 条");
      b.onclick=()=>{reset();subset=new Set(group.map(x=>x.r));render();by("n").scrollIntoView({block:"center"});};
      return b;
    }
    const models=[
      ["历史知识是观看前提，还是观看后才产生的需求？",["预设知识门槛",/欣赏条件|欣赏前提/],["看片后查史",/由追剧转向查史|边看边查证/],["淡化历史仍追看",/淡化历史仍/],["爱历史却弃看",/喜欢历史仍未/]],
      ["观众查找的究竟是什么？",["家族记录",/家谱|家族记录/],["借 AI 讨论",/与 AI 讨论|借助 AI/],["为追剧情换载体",/转向另一载体/],["检索待核",/描述查找行为/]],
      ["理解困难会带来什么后果？",["翻译困难仍期待",/遇到译介困难仍/],["调整速度",/放慢播放|调整播放速度/],["形式与弃看",/镜头和叙事疲劳/],["困难待核",/报告理解困难/]],
      ["观众凭什么判断历史可信？",["时代限制",/时代条件|叙事克制/],["生成影像",/生成影像当作/],["场景疑点",/场景内在合理性/]]
    ];
    for(const [question,...cases] of models){
      const list=cases.map(c=>link(...c)).filter(Boolean);
      if(list.length){const p=el("div","","g-case");p.append(el("strong",question),...list);pairs.append(p);}
    }
    if(!pairs.childElementCount)pairs.append(el("p","当前未出现可自动配对的线索。可比较同一范畴内的不同原句，记录反例。"));
    const choices=[...axes].flatMap(([a,m])=>[...m].map(([c,links])=>({key:JSON.stringify([a,c]),title:c+" · "+a,links})));
    for(const id of ["left","right"]){
      const selector=by(id),prev=selector.value;
      selector.replaceChildren(...choices.map(x=>new Option(x.title,x.key)));
      selector.value=choices.find(x=>x.key===prev)?.key||choices[id==="right"?1:0]?.key||"";
      selector.onchange=compare;
    }
    function compare(){
      const [a,b]=["left","right"].map(k=>choices.find(x=>x.key===by(k).value));
      const target=by("diff"),cards=by("example");target.replaceChildren();cards.replaceChildren();
      if(!a||!b||a===b){target.textContent="请选择两个不同的开放码。";return;}
      const [l,r]=[a,b].map(x=>new Set(x.links.map(y=>y.row.r)));
      for(const [name,items] of [["仅第一码",[...l].filter(x=>!r.has(x))],["同条共现",[...l].filter(x=>r.has(x))],["仅第二码",[...r].filter(x=>!l.has(x))]]){
        const btn=el("button",name+" · "+items.length+" 条");btn.disabled=!items.length;
        btn.onclick=()=>{reset();subset=new Set(items);render();by("n").scrollIntoView({block:"center"});};target.append(btn);
      }
      for(const entry of [a,b]){
        const {row,it}=entry.links.find(y=>l.has(y.row.r)&&r.has(y.row.r))||entry.links[0];
        const card=el("div","");card.append(el("strong",row.id+" · "+it.code),el("blockquote",it.quote),el("p",it.memo,"m-sub"));
        cards.append(card);
      }
      target.append(el("small","优先展示同条共现，其次展示各组首例。共现本身不能确定因果。","m-sub"));
    }
    compare();list();
  }
  function list(){
    const f=by("role").value,q=by("search").value.trim().toLowerCase();
    const visible=records.filter(({r,id,g})=>(!subset||subset.has(r))&&(!axis||g.items.some(it=>it.axis===axis))&&(!f||g.focus===f)&&
      (!q||[r.text,r.zh,id,g.origin,...g.items.flatMap(it=>Object.values(it))].some(x=>x?.toLowerCase().includes(q))));
    const pages=Math.max(1,Math.ceil(visible.length/5));page=Math.max(0,Math.min(page,pages-1));
    by("n").textContent=(axis|| (subset?"比较组":"全部"))+" · "+visible.length+" 条";
    by("page").textContent=(page+1)+" / "+pages;by("prev").disabled=!page;by("next").disabled=page+1===pages;
    const target=by("items");target.replaceChildren();
    for(const a of visible.slice(page*5,page*5+5)){
      const {r,g,id}=a,card=el("article","","m-item"),head=el("div","","m-intro"),edit=el("button","修订");
      edit.disabled=params.demo;edit.onclick=()=>open(a);
      head.append(el("strong",[id,r.platform,g.focus,g.origin].join(" · ")),edit);
      card.append(head,el("small",r.video_title||r.video_id||"来源未标注","m-sub"));
      for(const it of g.items){
        card.append(el("blockquote",it.quote),el("strong",it.axis+"　›　"+it.code),el("p",it.memo,"m-sub"));
      }
      if(r.zh&&r.zh!==r.text)card.append(el("p","中文参考　"+r.zh,"m-sub"));
      if(!g.items.some(it=>it.quote===r.text)){const d=el("details","");d.append(el("summary","展开完整原文"),el("p",r.text,"m-raw"));card.append(d);}
      target.append(card);
    }
    if(!visible.length)target.append(el("p","暂无匹配评论。可显示全部材料或先采集评论。"));
  }
  function field(it){
    const wrap=el("fieldset","");wrap.innerHTML='<label>原文连续片段<textarea rows="2" maxlength="32000" required></textarea></label><div class="m-fields"><label>开放码<input list="g-codes" maxlength="120" required></label><label>主轴范畴<input list="g-axes" maxlength="100" required></label></div><label>解释与反例依据<textarea rows="2" maxlength="2500" required></textarea></label><button type="button">移除此处</button>';
    wrap.querySelectorAll("textarea,input").forEach((n,i)=>n.value=it[["quote","code","axis","memo"][i]]||"");
    wrap.querySelector("button").onclick=()=>wrap.remove();by("fields").append(wrap);
  }
  function open(a){
    active=a;by("text").textContent=a.r.text;by("kind").value=a.g.focus;
    by("fields").replaceChildren();a.g.items.forEach(field);
    by("axes").replaceChildren(...[...axes.keys()].map(x=>new Option(x,x)));
    by("codes").replaceChildren(...[...axes.values()].flatMap(m=>[...m.keys()].map(x=>new Option(x,x))));
    by("error").textContent="";by("edit").showModal();
  }
  by("form").onsubmit=e=>{
    e.preventDefault();
    const items=[...by("fields").children].map(n=>{
      const [quote,code,axis,memo]=[...n.querySelectorAll("textarea,input")].map(t=>t.value.trim());
      return {quote,code,axis,memo};
    });
    try{
      if(!params.rows.includes(active.r))throw Error("样本已变更，请重新打开。");
      const g=G.clean({items,label:active.id,focus:by("kind").value,origin:"研究者修订",updated:new Date().toISOString()},active.r.text);
      if(!g)throw Error("至少保留一处完整编码，证据必须是原文连续片段。");
      store([[active.r,g]]);by("edit").close();say("已保存该条修订。");
    }catch(e){by("error").textContent=e.message;}
  };
  by("close").onclick=()=>by("edit").close();by("add").onclick=()=>field({quote:active.r.text});
  by("reset").onclick=()=>{reset();render();};
  by("role").onchange=by("search").oninput=()=>{page=0;list();};
  for(const [id,n] of [["prev",-1],["next",1]])by(id).onclick=()=>{page+=n;list();by("n").scrollIntoView({block:"center"});};
  by("memo").oninput=()=>dirty=true;
  by("save").onclick=()=>{try{localStorage.setItem(scopeKey,by("memo").value);dirty=false;say("已保存本范围的理论备忘。");}catch{say("未能保存，请下载编码备份。");}};
  by("load").onclick=()=>by("file").click();
  by("file").onchange=async e=>{
    const f=e.target.files[0];e.target.value="";if(!f)return;
    try{
      if(f.size>25000000)throw Error("编码文件过大，请分批载入。");
      const data=JSON.parse(await f.text());
      const revision=data.format==="ground-review-v1"&&!params.desktop&&!params.demo;
      if((!revision&&data.format!=="ground-v1")||!Array.isArray(data.rows))throw Error("请选择研究台导出的研读编码 JSON。");
      const match=r=>JSON.stringify([r.platform,r.video_id||r.video_url||r.video_title,r.comment_id||(params.desktop?r.row_id:"")||"",r.text]);
      const map=new Map(),freq=new Map();
      for(const r of data.rows){const k=match(r);map.set(k,map.has(k)?null:r);}
      for(const r of params.rows){const k=match(r);freq.set(k,(freq.get(k)||0)+1);}
      const changes=[];
      for(const r of params.rows){
        const k=match(r),hit=map.get(k);if(!hit||freq.get(k)!==1)continue;
        if(revision){
          // Only explicit review packages may revise an AI pass. Check a snapshot
          // of the target first so notes, other versions and manual edits survive.
          const raw=r._raw,old=hit.previous,g=G.clean(hit.ground,r.text);
          if(!raw||!old||!g||g.origin!=="AI 逐条研读"||!r.comment_id||
             (raw.ground&&raw.ground.origin!=="AI 逐条研读")||
             JSON.stringify(raw.ground||null)!==JSON.stringify(old.ground||null)||
             (raw.zh||"")!==(old.zh||"")||!!raw.mt!==!!old.mt||
             (raw.zh&&!raw.mt&&raw.zh!==hit.zh))continue;
          const tr={};
          if(hit.zh&&typeof hit.zh==="string"&&hit.zh.length<=32000&&/[一-鿿]/.test(hit.zh)){
            tr.zh=hit.zh;
            tr.mt_lang=String(hit.mt_lang||"").slice(0,35);tr.mt_issue="";
            if(!raw.zh||raw.mt){
              tr.mt=true;tr.mt_engine=String(hit.mt_engine||"AI 语境校译").slice(0,40);
              tr.raw_mt=raw.raw_mt||raw.zh||String(hit.raw_mt||"").slice(0,32000);
            }
          }
          changes.push([r,g,"",tr]);continue;
        }
        if(getGround(r))continue;
        const g=G.clean(hit.ground,r.text);
        if(g)changes.push([r,g,typeof hit.zh==="string"?hit.zh.slice(0,32000):""]);
      }
      const memo=typeof data.memo==="string"?data.memo.slice(0,6000):"";
      if(revision){
        if(!changes.length||changes.length!==data.rows.length){say("复核包与当前样本或编码版本不符。请确认范围，未更改数据。");return;}
        const added=changes.filter(([r,,,tr])=>!r.zh&&tr.zh).length;
        const revised=changes.filter(([r,,,tr])=>r.zh&&tr.zh&&tr.zh!==r.zh).length;
        if(!window.confirm("将更新 "+changes.length+" 条研读编码，新增 "+added+" 条中文译注，校订 "+revised+" 条机译。请确认已备份。原文、人工判断和研究者修订会保留。"))return;
      }
      if(changes.length){reset();store(changes);}
      if(memo&&changes.length===params.rows.length&&!dirty&&!by("memo").value){by("memo").value=memo;localStorage.setItem(scopeKey,memo);}
      say("载入 "+changes.length+" 条编码。未匹配、重复或已有编码的记录均保留原状。");
    }catch(e){say("未完成载入。"+e.message);}
  };
  for(const id of ["book","project","backup","table"])by(id).onclick=()=>{
    if(params.demo||!records.length)return;
    try{
      const memo=by("memo").value,title=params.title;
      if(id==="backup"){
        const rows=records.map(({r,g})=>({row_id:r.row_id,platform:r.platform,video_id:r.video_id,video_url:r.video_url,video_title:r.video_title,comment_id:r.comment_id,comment_level:r.comment_level||(params.desktop?r.level:""),collected_at:r.collected_at,text:r.text,zh:r.zh,ground:g}));
        return saveFile(JSON.stringify({format:"ground-v1",title,memo,rows}),"application/json","研读编码.json");
      }
      if(id==="table")return csvDownload(G.audit(records),"质性编码证据表");
      const pack=G.refi(records,title,[params.scope,by("stats").textContent,memo].join("\n"));
      if(id==="project")saveFile(archive(pack.files),"application/octet-stream","评论编码.qdpx");
      else saveFile(pack.qdc,"application/xml","评论代码本.qdc");
    }catch(e){say("导出失败。"+e.message);}
  };
  return {update,render};
}
