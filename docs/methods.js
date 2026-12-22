// Separate machine screening from human interpretations. All input fields are rendered as text.
window.CommentMethods=(()=>{
  "use strict";
  const root=document.getElementById("methods");
  const demoNotes=new Map(),key="research.desktop.manual.v1";
  const get=id=>root.querySelector("#m-"+id);
  const make=(tag,text,cls)=>{const a=document.createElement(tag);a.textContent=text;if(cls)a.className=cls;return a;};
  const book=[
    ["询问含义","追问称谓、典故或行为的含义。单纯提问不足以判定理解受阻。"],
    ["明确受阻","明确说不懂、看不下去或无法接受，并能指出具体文化对象。笼统差评不计。"],
    ["受阻后弃看","明确把理解困难与停止观看联系起来。只有“弃剧”两字不计。"],
    ["理解或修正","给出具体解释，或说明此前的误解怎样改变。仍需核对剧中语境。"],
    ["协商或质疑","明确说明对某种解释或价值的保留、反驳及理由。批评画质不计。"],
    ["其他或未表态","有文化讨论但无法判断解读立场。保留新发现，不强行归类。"]
  ];
  const channels=["字幕或译名","剧情或历史语境","自身文化经验","评论区互释","其他线索","未说明"];
  const decisions=["纳入","排除","待定"];
  const interests=["未明确表达","表达兴趣","明确无兴趣","态度并存"];
  let rows=[],demo=false,desktop=false,title="",scope="",mode="",active=null,saveWeb,setting="";
  let notes={},previous=null,viewPage=0;
  root.innerHTML='<div class="m-intro"><div><span class="m-kicker">新闻传播研究方法</span><h2>从评论分布到受众解读</h2></div><button id="m-design" type="button">研究设计与编码手册</button></div>'+
    '<div class="m-tabs"><button type="button" id="m-quant"><b>方法一　定量内容分析（初筛）</b><span>哪些文化内容引发疑问？各占多少？</span><small id="m-scan"></small></button>'+
    '<button type="button" id="m-qual"><b>方法二　定向质性内容分析</b><span>观众借助什么线索理解或质疑这些内容？</span><small id="m-count"></small></button></div>'+
    '<p id="m-status" class="m-sub"></p><div id="m-guide" hidden>'+
    '<h3>先确定研究对象，再选择评论</h3><p>围绕同一剧集或相同片段比较不同平台，记录版本、字幕、采集日期、排序、每条视频的上限和回复展开情况。标题不能单独证实 AI 制作，平台和语种也不能证实国籍。平台展示的可见评论属于非概率样本。</p>'+
    '<p><strong>方法一</strong>　以单条主评论或回复为单位，先标记表情、纯催更及无关内容。核心候选需涉及文化对象及具体反应。相关性比例以全部所选记录为分母，受阻率与兴趣率以统计核心评论为分母，二者可以重叠。明确受阻和因障碍弃看合并统计。提问单列，不能用受阻率推算市场价值损失。</p>'+
    '<p><strong>方法二</strong>　以有意义的原文片段为证据，对照片段、字幕与上下文。先用下表的初始类目，再用评论者自己的表达补充子主题。比较同一主题的相似例和反例，同时回查初筛排除的样本。每条评论记录一个主要解读，兴趣另记。归纳阶段需要研究者解释。</p>'+
    '<div class="m-book" id="m-book"></div>'+
    '<p class="m-example"><strong>虚构示例 · 《持械入宋》</strong><br>“靖康之变是什么意思？”可标为「询问含义」。如果另一条写“看完置顶解释我才明白，但我还是不认同角色的选择”，应区分事实理解与价值认同。没有上下文，不能把两个账号的发言写成一个人的转变。</p>'+
    '<p>如报告人工编码信度，请让两名编码员依据同版手册独立编码重叠样本，按变量报告样本量、一致性指标及分歧处理。这里记录个人判读，没有自动完成独立双人编码。方法三以连续原句为单位，支持多重编码、比较反例和理论备忘，可另存为 NVivo 交换工程。未开展访谈、理论抽样和饱和检验时，不宜声称已采用访谈法或完整扎根理论。</p>'+
    '<p class="m-sub">方法依据　<a href="https://doi.org/10.1177/1049732305276687" target="_blank" rel="noreferrer">Hsieh 与 Shannon（2005）</a>　<a href="https://doi.org/10.1111/j.1468-2958.2002.tb00826.x" target="_blank" rel="noreferrer">Lombard 等（2002）</a></p>'+
    '<h3>当前研究记录</h3><p id="m-description"></p><button id="m-copy" type="button">复制研究记录</button></div>'+
    '<section id="m-work" hidden><div class="m-intro"><h3>方法二 · 人工编码与案例比较</h3><button id="m-export" type="button">下载编码表 CSV</button></div>'+
    '<p class="m-sub" id="m-store"></p><p id="m-summary"></p>'+
    '<section id="m-compare"><strong>同一文化对象的不同解读</strong><div id="m-pairs"></div></section>'+
    '<div id="m-filters"><select id="m-filter" aria-label="编码进度"><option value="">全部记录</option><option>尚未判读</option><option>已记录</option><option>纳入</option><option>排除</option><option>待定</option><option>反例</option><option>初筛非核心</option></select>'+
    '<select id="m-topic" aria-label="比较子主题"></select><input id="m-find" type="search" placeholder="搜索评论、主题或备忘" aria-label="搜索评论、主题或备忘"></div>'+
    '<div id="m-list"></div><div class="m-intro" id="m-pager"><button type="button" id="m-prev">上一页</button><span id="m-page"></span><button type="button" id="m-next">下一页</button></div></section>'+
    '<dialog id="m-editor" aria-labelledby="m-heading"><form id="m-form"><div class="m-intro"><h3 id="m-heading">人工编码</h3><button type="button" id="m-close">取消</button></div>'+
    '<p class="m-sub" id="m-origin"></p><blockquote id="m-original"></blockquote><p id="m-zh" class="m-sub"></p>'+
    '<div class="m-fields"><label>研究者代号<input id="m-coder" required maxlength="36" placeholder="例如 A"></label><label>样本判定<select required id="m-decision"></select></label></div>'+
    '<div id="m-kept"><label>证据原句 · 摘录原文中的连续片段<textarea id="m-quote" maxlength="4000" rows="2"></textarea></label>'+
    '<div class="m-fields"><label>主要解读<select id="m-code"></select></label><label>释义线索<select id="m-channel"></select></label>'+
    '<label>文化对象<input id="m-object" list="m-objects" maxlength="90" placeholder="如 靖康之变"><datalist id="m-objects"></datalist></label><label>兴趣表达<select id="m-interest"></select></label></div>'+
    '<label>子主题 · 可沿用已有主题或自拟<input id="m-theme" list="m-themes" maxlength="100" placeholder="例如 读懂典故后仍质疑角色选择"></label><datalist id="m-themes"></datalist>'+
    '<label>语境记录<input id="m-context" maxlength="350" placeholder="集数、时间码、字幕、上级评论或未核对"></label>'+
    '<label class="m-check"><input type="checkbox" id="m-negative"> 作为反例，挑战目前的解释</label></div>'+
    '<label>分析备忘或排除依据<textarea required id="m-memo" maxlength="1800" rows="3" placeholder="原话支持什么解释？还有哪种可能？若排除，说明理由。"></textarea></label>'+
    '<p role="alert" id="m-error"></p><div class="m-intro"><button type="button" id="m-remove">撤销该条编码</button><button class="m-primary" type="submit">保存编码</button></div></form></dialog>';
  const btn=make("button","");btn.type="button";btn.id="m-ground";
  btn.innerHTML='<b>方法三　扎根编码与 NVivo</b><span>从原句提出解释，再用反例修正</span><small>开放编码 · 主轴范畴 · 理论备忘</small>';
  root.querySelector(".m-tabs").append(btn);
  const space=make("section","");space.id="m-groundwork";space.hidden=true;root.append(space);
  const field=fieldwork(space);
  const textTab=make("button","");textTab.type="button";textTab.id="m-text";
  textTab.innerHTML='<b>方法四　文本分析</b><span>哪些词经常一起出现？不同视频有何差异？</span><small>词频 · 共现 · 语境检索</small>';
  root.querySelector(".m-tabs").append(textTab);
  const textPanel=make("section","");textPanel.id="m-textwork";textPanel.hidden=true;root.append(textPanel);
  const corpus=textWorkspace(textPanel);
  textTab.onclick=()=>choose("text");textTab.setAttribute("aria-pressed","false");
  for(const [name,rule] of book)get("book").append(make("strong",name),make("span",rule));
  for(const [id,values] of [["decision",decisions],["code",book.map(a=>a[0])],["channel",channels],["interest",interests]]){
    get(id).replaceChildren(new Option("请选择",""),...values.map(v=>new Option(v,v)));
  }
  function note(r){
    const n=demo?demoNotes.get(r.row_id??r._raw):desktop?notes[r.row_id]:r.manual;
    return n&&decisions.includes(n.decision)?n:null;
  }
  const accepted=r=>note(r)?.decision==="纳入";
  const name=r=>[r.platform,r.video_title||r.video_id||"来源未标注",r.comment_level||(desktop?r.level:"")].filter(Boolean).join(" · ");
  const auto=r=>r.relevance||r.category;
  const core=r=>desktop?r.eligible:auto(r)==="核心相关";
  const distinct=items=>[...new Set(items.filter(Boolean))];
  function update(params){
    ({rows,demo,desktop,title,scope,saveWeb,setting}=params);
    if(desktop){
      try{
        const raw=localStorage.getItem(key);
        notes=JSON.parse(raw||"{}");
        const live=new Set(params.live);
        for(const id of Object.keys(notes))if(!live.has(id))delete notes[id];
        if(raw&&raw!==JSON.stringify(notes))localStorage.setItem(key,JSON.stringify(notes));
      }catch{notes={};}
    }
    const now=JSON.stringify([demo,scope,setting]);
    if(now!==previous){get("filter").value="";get("find").value="";get("topic").value="";viewPage=0;}
    previous=now;field.update(params);corpus.update(params);refresh();
  }
  function refresh(){
    const tagged=rows.filter(note),kept=rows.filter(accepted),n=rows.length,k=rows.filter(core).length;
    const excluded=tagged.filter(r=>note(r).decision==="排除").length;
    const negative=kept.filter(r=>note(r).negative).length;
    const pending=tagged.length-kept.length-excluded;
    const topics=distinct(kept.map(r=>note(r).theme));
    const prefix=demo?"【虚构演示，不用于论文】":"";
    get("scan").textContent="所选 "+n+" 条　统计核心 "+k+" 条";
    get("count").textContent="已判读 "+tagged.length+" / "+n+" 条　纳入 "+kept.length+" 条";
    get("status").textContent=prefix+(mode==="text"?"直接分析所选评论，保留全部记录。点击图表可回看原文。词组命中仅说明用词，不能直接判定解读立场。":mode==="ground"?"评论文本试编码 · 自动建议与研究者修订分列，需持续比较和补样。":mode==="qual"?"原句 → 解读类目 → 子主题 → 比较反例。人工记录独立保存，不改动自动统计。":"下方图表用于描述统计，分类由机器辅助初筛。单条评论或回复为统计单位。点「方法二」可回看原文并独立编码。");
    get("summary").textContent="人工纳入 "+kept.length+" 条，排除 "+excluded+" 条，待定 "+pending+" 条。共 "+topics.length+" 个子主题，标记反例 "+negative+" 条。";
    get("store").textContent=demo?"演示仅供练习，刷新后重置。":(desktop?"人工编码保存在当前浏览器，请单独下载 CSV 留存。原始数据库备份和自动统计 Excel 不包含这些笔记。":"人工编码保存在当前浏览器，随 Excel 和 JSON 一起导出。")+" 可按子主题查找相同和相反的解释。";
    const summary=prefix+"研究题目为《"+title+"》。当前范围为"+scope+"，共 "+n+" 条评论或回复，涉及 "+distinct(rows.map(r=>r.platform)).length+" 个平台。"+(desktop?"本机模型与规则辅助筛选，统计核心还受原始台账复核结果约束。":"浏览器使用关键词和句式辅助筛选。")+"统计核心 "+k+" 条。"+
      (tagged.length?"定向质性内容分析已记录 "+tagged.length+" 条人工判读。"+get("summary").textContent:"方法二尚未进行人工判读。方法三的试编码单独导出。方法四直接统计所选评论中的词语，统计范围、检索条件和逐条明细可在文本分析中导出。")+
      "评论条数不代表独立人数。正式写作需另核对剧目与版本、采样日期和规则、译文质量及编码员复核情况。";
    get("description").textContent=summary;get("copy").textContent="复制研究记录";
    get("export").disabled=!n||demo;
    const selected=get("topic").value;
    get("topic").replaceChildren(new Option("全部子主题",""),...topics.map(t=>new Option(t,t)));
    if(topics.includes(selected))get("topic").value=selected;
    get("themes").replaceChildren(...topics.map(t=>new Option(t,t)));
    const objects=distinct(kept.map(r=>note(r).object));
    get("objects").replaceChildren(...objects.map(t=>new Option(t,t)));
    const focus=get("object-select")?.value;
    const area=get("pairs");area.replaceChildren();
    if(!objects.length){
      area.append(make("p","虚构示例　同样谈到“靖康之变”，“什么意思？”只能支持求释。“我还是看不懂，但想去查史料”则同时支持理解受阻与主动求知。请对照原句，检查困惑是否一定伴随兴趣下降。","m-sub"));
    }else{
      const chooser=make("select","");chooser.id="m-object-select";chooser.setAttribute("aria-label","选择文化对象");
      chooser.replaceChildren(...objects.map(t=>new Option(t,t)));
      if(objects.includes(focus))chooser.value=focus;
      const pairs=make("div","","m-contrasts");
      const compare=()=>{
        pairs.replaceChildren();
        const records=kept.filter(r=>note(r).object===chooser.value);
        const a=records[0];
        const b=records.find(r=>note(r).negative!==note(a).negative)
          ||records.find(r=>note(r).code!==note(a).code||note(r).interest!==note(a).interest||note(r).channel!==note(a).channel)||records[1];
        for(const r of [a,b].filter(Boolean)){
          const c=note(r),card=make("div","");
          card.append(make("strong",(c.negative?"反例 · ":"")+c.theme),make("p","“"+c.quote+"”"),
            make("p",[c.channel,c.code,c.interest].join(" · "),"m-sub"),make("p",c.memo),make("small",name(r),"m-sub"));
          pairs.append(card);
        }
        if(!b)pairs.append(make("p","此对象目前只有一条纳入记录。再找一条谈到同一对象、却给出不同解释的评论，保存后在这里比较。","m-sub"));
        get("pair-note").textContent="该对象共 "+records.length+" 条，最多展示两条，优先对照反例和不同判断。不能由两条不同评论推断一个人的态度变化。";
      };
      area.append(chooser,pairs);
      const msg=make("p","","m-sub");msg.id="m-pair-note";area.append(msg);
      chooser.onchange=compare;compare();
    }
    if(!get("work").hidden)list();
  }
  function list(){
    const f=get("filter").value,q=get("find").value.trim().toLowerCase(),t=get("topic").value;
    const subset=rows.filter(r=>{
      const c=note(r);
      if(t&&c?.theme!==t)return false;
      if(f&&!(f==="尚未判读"?!c:f==="已记录"?!!c:f==="反例"?c?.negative:f==="初筛非核心"?!core(r):c?.decision===f))return false;
      return !q||[r.text,r.zh,c?.theme,c?.memo,c?.object,c?.code,c?.channel].some(s=>s?.toLowerCase().includes(q));
    });
    const pages=Math.max(1,Math.ceil(subset.length/5));
    viewPage=Math.min(pages-1,Math.max(viewPage,0));
    const items=subset.slice(viewPage*5,viewPage*5+5).map(r=>{
      const item=make("article","","m-item"),c=note(r);
      const head=make("div","","m-intro"),edit=make("button",c?"修改编码":"开始编码");
      edit.type="button";edit.onclick=()=>open(r);
      head.append(make("span",name(r),"m-sub"),edit);
      item.append(head,make("p",r.text,"m-raw"));
      if(r.zh&&r.zh!==r.text)item.append(make("p","中文参考　"+r.zh,"m-sub"));
      if(c){
        if(c.study!==setting)item.append(make("p","此条按先前的选题设置判读，请核对。","m-sub"));
        item.append(make("strong",[c.decision,c.object,c.code,c.channel,c.interest,c.theme,c.negative?"反例":""].filter(Boolean).join(" · ")));
        if(c.quote)item.append(make("p","原句　"+c.quote));
        item.append(make("p",c.coder+" 的备忘　"+c.memo));
      }
      return item;
    });
    get("list").replaceChildren(...items);
    if(!subset.length)get("list").append(make("p",rows.length?"当前条件下没有记录，请切换筛选。":"先采集或导入评论，也可以用演示样本练习。"));
    get("page").textContent=subset.length+" 条　"+(viewPage+1)+" / "+pages;
    get("prev").disabled=!viewPage;get("next").disabled=viewPage>=pages-1;
  }
  const keptFields=["quote","object","code","channel","interest","theme","context"];
  function decision(){
    const keep=get("decision").value==="纳入";
    get("kept").hidden=!keep;
    for(const k of keptFields)get(k).required=keep&&k!=="context";
  }
  function open(r){
    const c=note(r)||{};
    active={row:r,setting,demo,before:JSON.stringify(c)};
    get("form").reset();get("origin").textContent=name(r);
    get("original").textContent=r.text;
    get("zh").textContent=r.zh&&r.text!==r.zh?"参考译文　"+r.zh:"";
    for(const id of ["coder","decision","memo",...keptFields])get(id).value=c[id]||"";
    if(!c.quote&&r.text.length<=4000)get("quote").value=r.text;
    get("negative").checked=!!c.negative;
    get("remove").hidden=!c.decision;
    get("error").textContent="";
    decision();get("editor").showModal();get("editor").scrollTop=0;
  }
  function commit(data){
    const r=active.row;
    if(setting!==active.setting||demo!==active.demo)throw Error("研究范围已变化，请重新打开。");
    if(demo){
      const id=r.row_id??r._raw;
      if(data)demoNotes.set(id,data);else demoNotes.delete(id);
    }else if(desktop){
      const current=JSON.parse(localStorage.getItem(key)||"{}");
      if(JSON.stringify(current[r.row_id]||{})!==active.before||!rows.some(x=>x.row_id===r.row_id&&x.text===r.text))throw Error("数据已变化，请刷新后再录入。");
      if(data)current[r.row_id]=data;else delete current[r.row_id];
      localStorage.setItem(key,JSON.stringify(current));notes=current;
    }else saveWeb(r,data);
    get("editor").close();refresh();
  }
  get("form").onsubmit=e=>{
    e.preventDefault();
    try{
      const result={study:setting,title,updated:new Date().toISOString()};
      const keep=get("decision").value==="纳入";
      for(const id of ["coder","decision","memo",...(keep?keptFields:[])]){
        const value=get(id).value.trim();
        if(!value&&id!=="context")throw Error("请补全编码内容及判读依据。");
        result[id]=value;
      }
      if(keep&&!active.row.text.includes(result.quote))throw Error("证据必须是评论原文中的连续片段，请核对原句。");
      result.negative=keep&&get("negative").checked;
      commit(result);
    }catch(err){get("error").textContent=err.message;}
  };
  get("decision").onchange=decision;
  get("remove").onclick=()=>{if(confirm("仅撤销这条评论的人工编码，保留评论。"))try{commit(null);}catch(e){get("error").textContent=e.message;}};
  get("close").onclick=()=>get("editor").close();
  get("find").oninput=get("filter").onchange=get("topic").onchange=()=>{viewPage=0;list();};
  for(const [id,step] of [["prev",-1],["next",1]])get(id).onclick=()=>{viewPage+=step;list();get("work").scrollIntoView();};
  get("design").onclick=()=>{get("guide").hidden=!get("guide").hidden;get("design").setAttribute("aria-expanded",!get("guide").hidden);};
  get("copy").onclick=async()=>{
    try{await navigator.clipboard.writeText(get("description").textContent);get("copy").textContent="已复制";}
    catch{window.getSelection().selectAllChildren(get("description"));get("copy").textContent="已选中，可手动复制";}
  };
  function choose(value){
    const nav=document.querySelector("[data-research-mode=qual]");
    if(document.getElementById("show-study")){
      nav.classList.toggle("active",value==="qual");
      document.querySelector("[data-research-mode=ground]").classList.toggle("active",value==="ground");
      document.getElementById("show-study").classList.toggle("active",value==="quant");
    }
    const batch=document.getElementById("batch608");if(batch)batch.style.display=value==="ground"?"flex":"none";
    document.querySelector("[data-research-mode=text]")?.classList.toggle("active",value==="text");
    textPanel.hidden=value!=="text";if(!textPanel.hidden)corpus.render();
    mode=value;space.hidden=value!=="ground";if(!space.hidden)field.render();get("work").hidden=value!=="qual";
    for(const id of ["quant","qual","ground","text"])get(id).setAttribute("aria-pressed",id===value);
    document.getElementById("automatic-results").hidden=value!=="quant";refresh();
  }
  btn.onclick=()=>choose("ground");btn.setAttribute("aria-pressed","false");
  get("qual").onclick=()=>choose("qual");get("quant").onclick=()=>choose("quant");
  get("quant").setAttribute("aria-pressed","true");get("qual").setAttribute("aria-pressed","false");
  function sheet(){
    return [["平台","视频","视频ID","评论ID","记录序号","原文","参考译文","初筛","统计核心","人工判定","证据原句","文化对象","主要解读","释义线索","兴趣表达","子主题","语境","反例","分析备忘","研究者","记录时间 UTC","选题"],...rows.map((r,i)=>{
      const c=note(r)||{};
      return [r.platform,r.video_title,r.video_id,r.comment_id,i+1,r.text,r.zh,auto(r),core(r)?"是":"否",c.decision||"未判读",c.quote,c.object,c.code,c.channel,c.interest,c.theme,c.context,c.decision==="纳入"?(c.negative?"是":"否"):"",c.memo,c.coder,c.updated,c.title||title].map(v=>v??"");
    })];
  }
  get("export").onclick=()=>{
    if(demo||!rows.length)return;
    const esc=v=>{
      let s=String(v);
      if(/^\s*[=+@-]|^[\r\n\t]|^\d{15,}$/.test(s.normalize("NFKC")))s="'"+s;
      return '"'+s.replaceAll('"','""')+'"';
    };
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob(["\ufeff"+sheet().map(line=>line.map(esc).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}));
    a.download="定向质性内容分析-编码表.csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  document.querySelectorAll("[data-research-mode]").forEach(button=>button.onclick=()=>{
    if(document.getElementById("study")?.hidden)viewStudy(true);
    choose(button.dataset.researchMode);
    root.scrollIntoView({block:"start"});
  });
  if(["#coding","#grounded","#text"].includes(location.hash)){
    choose(location.hash==="#text"?"text":location.hash==="#coding"?"qual":"ground");
    window.addEventListener("load",()=>root.scrollIntoView({block:"start"}),{once:true});
  }
  return {update,sheet,book:()=>[["初始类目","判定规则"],...book],description:()=>get("description").textContent};
})();
