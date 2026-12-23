// Read-only text measurements. Only the stable record label is taken from prior annotations.
const TextStudy=(()=>{
  "use strict";
  const dictionary=[
    "历史与制度 = 历史 宋朝 北宋 南宋 大宋 宋代 宋史 朝代 皇帝 科举 科考 靖康 岳飞 西夏 辽国 金国 兵制 王朝",
    "命名与称呼 = 名字 人名 姓名 姓氏 改名 译名 称呼 称谓 角色名 中文名 西式名",
    "理解与疑问 = 不懂 不明白 看懂 理解 搞不清 分不清 怎么知道 困惑 迷惑 什么意思 为何 为什么 怎么会",
    "比较与联想 = 让我想起 使我想起 想到了 很像 类似 相似 相当于 类比 有点像 就像 相比 不一样 水浒传 战国自卫队",
    "查证与解释 = 去查 查了 查过 查阅 查资料 查证 查史 查背景 一路查 研究宋 史料 正史 解释 解说 科普 指的是 意思是",
    "回应与建议 = 博主 楼主 评论区 留言 有人知道 大家觉得 不同的见解 认同 同意 赞同 反对 建议 希望保留 不要改 请保留 能不能改",
    "字幕与译制 = 字幕 翻译 译名 机翻 配音 译配 配译 翻成 译成 译得 译文",
    "叙事与制作 = 剧情 故事 情节 剧本 镜头 特写 节奏 画面 建模 表演 演技 制作 编剧 导演 原著 AI 人工智能",
    "声音与同步 = 同步 对不上 音轨 声音 音频 无声 没声音 口型 声画 音画",
    "亲属与身份 = 身份 家族 家谱 族谱 家人 家庭 妻子 父亲 母亲 兄弟 姐妹 亲人 亲属 亲缘"
  ].join("\n");
  const stop="一个 这个 那个 这部 这部剧 一部 这些 那些 这样 那样 这里 那里 自己 我们 你们 他们 她们 你我 我的 他的 你的 什么 怎么 时候 如果 所以 因为 而且 然后 不是 就是 还是 但是 只是 还有 也是 没有 已经 可以 看到 觉得 真的 非常 一点 很多 有些 一些 这么 一样 比较 现在 开始 一直 这种 那种 这样子 其实 已是 这样子 都是 的话 应该 不过 目前 可能 一下 来说 这个剧 不会 这么 这个 这样 真的 也是 进行 自己 起来 谢谢 哈哈 哈哈哈 哈哈哈哈 the and for this that you are was were with have they it of to is in on at from my me an as but so be or de la el los las en que un una es por para da do dos muito na no";
  const pairs="閱阅 譜谱 陸陆 灣湾 報报 現现 絕绝 資资 換换 攝摄 鄰邻 轟轰 聯联 輩辈 劇剧 譯译 證证 獸兽 祕秘 憶忆 歷历 評评 論论 觀观 眾众 傳传 統统 體体 這这 個个 樣样 還还 們们 問问 題题 學学 稱称 謂谓 語语 聲声 頻频 畫画 鏡镜 頭头 節节 細细 說说 劑剂 質质 過过 後后 讓让 覺觉 對对 來来 製制 編编 導导 實实 沒没 邊边 緣缘 為为 麼么 時时 軍军 戰战 亂乱 馬马 騎骑 舉举 確确 發发 點点 無无 種种 國国 簡简 單单 強强 長长 結结 見见 認认 補补 進进 機机 樂乐 與与 歡欢 應应 會会 華华 書书 讀读 記记 將将 孫孙 劉刘 錢钱 槍枪 氣气 間间 關关 係系 連连 環环 裝装 設设 飛飞 趙赵 嶽岳 遼辽 鄉乡 選选 請请 愛爱 謝谢 價价 態态 賞赏 專专 於于 轉转 開开 數数 別别 動动 較较 遊游 戲戏 談谈 亞亚 異异 臺台 獲获 舊旧 難难 漢汉 類类 風风 討讨 誤误 據据 備备 終终 壞坏 場场 達达 當当 爭争 聽听 禮礼 繼继 續续 寫写 黨党 測测 視视 戶户 願愿 爾尔 義义 錄录 議议 總总 財财 標标 顯显 產产 業业 廣广 東东 尋寻 複复 雜杂 裏里 裡里 殺杀 務务 從从 變变 釋释 參参 訂订 團团 隊队 獨独 僅仅 敗败 輕轻 網网 夠够 遠远 樓楼 績绩 爛烂 經经 規规 兩两 雙双 費费 彈弹 藝艺 營营 話话 雖虽 錯错 靈灵 則则 獎奖 嗎吗 農农 輸输 識识 準准 齊齐 貫贯 適适 盡尽 際际 賣卖 懷怀 計计 卻却 幾几 處处 眞真 檢检 給给 創创 領领 電电 師师 權权 髮发 敵敌 鐵铁 紀纪 馳驰 該该 載载 圍围 擇择 幫帮 復复 親亲 興兴 繫系 縮缩 調调 碼码 職职 斷断 喚唤 懼惧 謀谋";
  const chars=new Map(pairs.split(" ").map(s=>[...s]).filter(([a,b])=>a!==b));
  const norm=s=>String(s??"").normalize("NFKC").toLowerCase().replace(/\p{Script=Han}/gu,c=>chars.get(c)||c);
  const split=s=>[...new Set(norm(s).split(/[\s、,;|]+/u).filter(Boolean))];
  const num=(a,b)=>b?(100*a/b).toFixed(1)+"%":"—";
  const parse=s=>{
    const seen=new Set();
    const groups=s.split(/\r?\n/).filter(x=>x.trim()).map((line,i)=>{
      const [name,raw,extra]=line.replaceAll("＝","=").split("=").map(x=>x.trim());
      if(!name||!raw||extra!==undefined||seen.has(name)||!split(raw).length)throw Error("请检查第 "+(i+1)+" 组。每行用一个等号分隔组名与词语，组名不能重复。");
      seen.add(name);return {name,terms:split(raw)};
    });
    if(!groups.length||groups.length>25)throw Error("请设置 1 至 25 组词。");
    return groups;
  };
  // Use literal matches for word groups, with Latin boundaries to keep AI out of 'again'.
  function contains(s,w){
    if(!w)return false;
    let at=s.indexOf(w);
    const latin=c=>/[a-z0-9]/.test(c||"");
    while(at!==-1){
      if(!(latin(w[0])&&latin(s[at-1]))&&!(latin(w.at(-1))&&latin(s[at+w.length])))return true;
      at=s.indexOf(w,at+1);
    }
    return false;
  }
  const flags=/〔片段〕|要旨|待核|所指不明|末词不明|译读|仅供参考/;
  const sticker=/\[(?:666|一起加油|不失礼貌的微笑|不是吧|九转大肠|偷笑|发|发呆|发怒|呆无辜|呲牙|咖啡|大笑|奋斗|奸笑|尬笑|尴尬流汗|干饭人|平安果|强|强壮|得意|微笑|快哭了|思考|恐惧|感谢|憨笑|我想静静|戳手手|扎心|抠鼻|抱拳|拜拜|拳头|捂脸|握爪|摊手|撒花|无语流汗|杀马特|柴犬|比心|泣不成声|泪奔|流泪|灵机一动|爱心|玫瑰|看|福|笑哭|给力|绝望的凝视|耶|舔屏|裂开|调皮|赞|送心|酷拽|钱|黄脸干杯|黄脸祈祷|鼓掌)\]/gu;
  function prepare(rows,mode){
    return rows.map((row,i)=>{
      const r=row._raw??row,original=String(r.text??""),zh=String(r.zh??"").trim();
      const has=!!zh&&zh!==original.trim(),caution=has&&(flags.test(zh)||!!r.mt_issue);
      const use=has&&mode!=="raw"&&(!caution||mode==="all");
      const analysis=use?zh.replace(/〔[^〕]*〕|（[^（）]*(?:待核|所指不明|要旨|译读)[^（）]*）/gu," "):original;
      const source=JSON.stringify([r.platform,r.video_id||r.video_url||r.source_ref||r.video_title||""]);
      const id=r.ground?.label||r.row_id||r.comment_id||("R"+(i+1));
      const dy=r.platform==="抖音",stickers=dy?original.match(sticker)||[]:[];
      return {r,id,source,original,zh,has,caution,use,stickers,s:norm(dy?analysis.replace(sticker," ").replaceAll("[精选]"," "):analysis).replace(/https?:\/\/\S+|@[\p{L}\p{M}\p{N}_.-]+/gu," ")};
    });
  }
  function indexTerms(docs,field){
    const map=new Map();
    for(const d of docs)for(const word of d[field]){
      const f=map.get(word)||{word,tf:0,docs:[]};
      f.tf++;if(f.docs.at(-1)!==d)f.docs.push(d);map.set(word,f);
    }
    return [...map.values()].sort((a,b)=>b.tf-a.tf||b.docs.length-a.docs.length||(a.word<b.word?-1:1));
  }
  function frequencies(docs,stops){
    const glyph=new Intl.Segmenter("zh",{granularity:"grapheme"});
    const seg=new Intl.Segmenter("zh",{granularity:"word"}),freq=new Map(),skip=new Set(split(stops));
    for(const d of docs){
      d.tokens=[];d.allWords=[];d.emoji=[...d.stickers];
      for(const {segment} of glyph.segment(d.original)){
        if(/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(segment))d.emoji.push(segment);
      }
      for(const {segment:w,isWordLike} of seg.segment(d.s)){
        if(!isWordLike)continue;
        d.allWords.push(w);
        if([...w].length<2||!/\p{L}/u.test(w)||skip.has(w))continue;
        d.tokens.push(w);
        const f=freq.get(w)||{word:w,tf:0,docs:[]};
        f.tf++;if(f.docs.at(-1)!==d)f.docs.push(d);freq.set(w,f);
      }
    }
    return [...freq.values()].sort((a,b)=>b.docs.length-a.docs.length||b.tf-a.tf||(a.word<b.word?-1:1));
  }
  function analyze(rows,opts={}){
    const {mode="clean",dict=dictionary,stops=stop}=opts;
    const groups=parse(dict),docs=prepare(rows,mode),sources=new Map();
    for(const d of docs){
      if(!sources.has(d.source))sources.set(d.source,{name:[d.r.platform,d.r.video_title||d.r.video_id||d.r.video_url||"未标注"].filter(Boolean).join(" · "),key:d.source,docs:[]});
      sources.get(d.source).docs.push(d);
      d.hits=groups.map(g=>g.terms.filter(w=>contains(d.s,w)));
    }
    const bySource=[...sources.values()];
    for(const [i,g] of groups.entries()){
      g.docs=docs.filter(d=>d.hits[i].length);
      g.bySource=bySource.map(s=>s.docs.filter(d=>d.hits[i].length));
    }
    const freq=frequencies(docs,stops),pairs=[];
    for(const [i,a] of groups.entries())for(let j=i+1;j<groups.length;j++){
      const b=groups[j],both=a.docs.filter(d=>d.hits[j].length);
      pairs.push({a,b,both,union:a.docs.length+b.docs.length-both.length});
    }
    pairs.sort((a,b)=>b.both.length-a.both.length);
    return {docs,bySource,groups,pairs,freq,unfiltered:indexTerms(docs,"allWords"),icons:indexTerms(docs,"emoji"),mode,dict,stops};
  }
  const modes={clean:"优先中文，标注存疑时用原文",all:"优先中文，含片段和要旨",raw:"仅用原文"};
  const rule="每条评论计一次，同文不同记录保留。每次仅使用一个文本版本，缺译文时回到原文。统计副本统一全半角、英文大小写和部分繁简字，去除网址、@账号及译文里的标注。浏览器 Intl.Segmenter（zh）先对每条文本分词。全词表保留单字、数字和停用词。主题词表从中移除单字符、无字母词和停用词。抖音已知方括号表情从词频移入表情统计，去除[精选]标识。另按原文统计表情符号。词组独立按连续字串检索，英文限定字母数字边界。分母为所选范围内全部评论，含无命中记录。多组可以重叠。同一条内两组都出现记一次共现，Jaccard 系数为交集条数除以并集条数。";
  const limits="译文可能改变用词。中文词组对外文原文覆盖有限，原文模式宜补入相应外文词。命中包含否定、引用与反问。词组不能直接代表理解程度、受众国籍或共同体形成。分组差异可能与视频内容、评论语言和译本有关。";
  const status=d=>d.use?(d.caution?"译文·存疑":"译文"):(d.caution?"原文·另有存疑译文":"原文");
  const hits=(d,groups)=>d.hits.flatMap((h,i)=>h.length?[groups[i].name+"["+h.join("、")+"]"]:[]).join(" / ");
  function exportFiles(model,scope,selected,selection){
    const {docs,bySource,groups,pairs,freq,mode,dict,stops}=model,files={};
    const cell=v=>{
      let s=String(v??"");
      if(/^\s*[=+@\-]|^[\r\t\n]|^\d{15,}$/.test(s.normalize("NFKC")))s="'"+s;
      return '"'+s.replaceAll('"','""')+'"';
    };
    function csv(name,rows){files[name+".csv"]="\ufeff"+rows.map(row=>row.map(cell).join(",")).join("\r\n");}
    csv("01-组别覆盖",[["词组","涉及评论数","范围总条数","占比","检索词"],...groups.map(g=>[g.name,g.docs.length,docs.length,num(g.docs.length,docs.length),g.terms.join(" ")])]);
    csv("02-分视频比较",[["视频来源","来源标识","词组","命中评论数","该来源条数","占比","使用译文条数"],...bySource.flatMap((s,i)=>groups.map(g=>[s.name,s.key,g.name,g.bySource[i].length,s.docs.length,num(g.bySource[i].length,s.docs.length),s.docs.filter(d=>d.use).length]))]);
    csv("03-词频",[["词语","出现总次数","涉及评论数","范围总条数","占比"],...freq.map(f=>[f.word,f.tf,f.docs.length,docs.length,num(f.docs.length,docs.length)])]);
    csv("04-词组共现",[["词组甲","词组乙","甲","乙","同条共现","并集条数","Jaccard"],...pairs.map(p=>[p.a.name,p.b.name,p.a.docs.length,p.b.docs.length,p.both.length,p.union,p.union?(p.both.length/p.union).toFixed(5):"—"])]);
    const keep=new Set(selected);
    csv("05-逐条核对",[["编号","平台","视频ID","视频链接","评论ID","用文","词组与命中词","当前检索命中","评论原文","已有译文","处理后文本","保留分词","视频标题"],...docs.map(d=>[d.id,d.r.platform,d.r.video_id,d.r.video_url,d.r.comment_id,status(d),hits(d,groups),keep.has(d)?"是":"否",d.original,d.zh,d.s,d.tokens.join(" "),d.r.video_title])]);
    for(const [title,table] of [["06-全词频",model.unfiltered],["07-原文表情",model.icons]]){
      csv(title,[["项","出现总次数","涉及评论数","范围总条数","占比"],...table.map(f=>[f.word,f.tf,f.docs.length,docs.length,num(f.docs.length,docs.length)])]);
    }
    csv("08-覆盖核查",[["编号","视频ID","评论ID","层级","分词数","主题词数","原文表情数","是否命中词组","全分词","原文表情"],...docs.map(d=>[d.id,d.r.video_id,d.r.comment_id,d.r.comment_level||d.r.level,d.allWords.length,d.tokens.length,d.emoji.length,d.hits.some(a=>a.length)?"是":"否",d.allWords.join(" "),d.emoji.join(" ")])]);
    csv("09-分视频词频",[["视频","来源标识","条数","词语","出现次数","涉及评论","占比"],...bySource.flatMap(s=>indexTerms(s.docs,"tokens").map(f=>[s.name,s.key,s.docs.length,f.word,f.tf,f.docs.length,num(f.docs.length,s.docs.length)]))]);
    files["方法与范围.txt"]=["文本分析 v1",scope,docs.length+" 条，使用译文 "+docs.filter(d=>d.use).length+" 条",modes[mode],"当前检索　"+selection+" · "+selected.length+" 条",rule,limits,"运行环境　"+(globalThis.navigator?.userAgent||"本地"),"检索词组",dict,"停用词",stops,"繁简对照",[...chars].map(a=>a.join("")).join(" ")].join("\r\n\r\n");
    files["检索设置.json"]=JSON.stringify({mode,dict,stops},null,2);
    return files;
  }
  return {dictionary,stop,norm,contains,parse,analyze,exportFiles,rule,limits,modes,num,status,hits};
})();
if(typeof module!=="undefined")module.exports=TextStudy;

function textWorkspace(root){
  const T=TextStudy,by=id=>root.querySelector("#tx-"+id);
  const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n;};
  function button(label,fn){const b=el("button",label);b.type="button";b.onclick=fn;return b;}
  root.innerHTML=`
  <div class="m-intro"><h3>评论文本分析</h3><div class="tx-tools">
    <select id="tx-mode" aria-label="统计使用的文本"></select>
    <button id="tx-figure">下载图表 SVG</button><button id="tx-export" class="m-primary">导出统计与明细 ZIP</button>
  </div></div>
  <div id="tx-stats" aria-live="polite"></div>
  <div id="tx-audit" class="tx-tools"></div>
  <p class="m-sub">词频覆盖所有所选记录，和下方词组是否命中无关。按评论 ID 保留同文记录。点上方计数可查看原文。</p>
  <details id="tx-settings"><summary>检索词组、停用词与统计方法</summary>
    <p id="tx-rule"></p>
    <label>每行一组，用等号分隔名称和检索词，多个词用空格分开。命中任意一个词就计入该组。
    <textarea id="tx-dict" rows="8" maxlength="9000" spellcheck="false"></textarea></label>
    <label>停用词只影响分词统计<textarea id="tx-stops" rows="3" maxlength="6000" spellcheck="false"></textarea></label>
    <div class="tx-tools"><button id="tx-run" class="m-primary">应用并重算</button><button id="tx-restore">恢复预设</button>
    <button id="tx-import">载入检索设置</button><input type="file" id="tx-file" accept=".json" hidden></div>
    <p class="m-sub">自定义词表仅在本次打开时生效。导出包内的检索设置可再次载入，不会改写评论、译文或编码。</p>
  </details>
  <p id="tx-error" role="alert"></p>
  <div class="tx-split">
    <section><div class="m-intro"><h3>词组覆盖</h3><button id="tx-none">查未命中</button></div>
      <p class="m-sub">按涉及的评论数排序，一条可命中多组。</p>
      <div id="tx-groups"></div>
    </section>
    <section><div class="m-intro"><h3>词频</h3><select id="tx-kind" aria-label="选择词表"><option value="freq">主题词</option><option value="unfiltered">全词表</option><option value="icons">原文表情</option></select><select id="tx-sort" aria-label="词频排序"><option value="tf">按出现次数</option><option value="df">按评论条数</option></select></div>
      <div class="tx-caption"><span>词语</span><span>出现次数</span><span>评论条数</span></div>
      <div id="tx-freq"></div>
    </section>
  </div>
  <section><div class="m-intro"><h3>分视频比较</h3><select id="tx-sourcegroup" aria-label="选择比较词组"></select></div>
    <p class="m-sub">每行以该视频所选的评论数为分母。点击条形查看命中的评论。</p>
    <div id="tx-sources"></div>
  </section>
  <section><div class="m-intro"><h3>词组共现</h3><select id="tx-pick" aria-label="限定共现词组"></select></div>
    <p class="m-sub">两个词组同时出现在哪些评论里？Jaccard 越接近 1，两个集合重叠比例越高。少数几条也可能产生高值。</p>
    <div class="tx-caption"><span>词组组合</span><span>共现 / 并集</span><span>Jaccard</span></div>
    <div id="tx-pairs"></div>
  </section>
  <section id="tx-context">
    <div class="m-intro"><h3>返回语境</h3><div class="tx-tools"><button id="tx-all">全部评论</button><button id="tx-csv">导出当前结果 CSV</button></div></div>
    <form id="tx-search"><input id="tx-term" type="search" placeholder="检索用词或编号，如 科举 或评论编号" aria-label="检索用词或编号" maxlength="150"><input id="tx-second" type="search" placeholder="同时包含的另一个词（可选）" aria-label="同时出现的词" maxlength="150"><button type="submit">在所选视频中查找</button></form>
    <strong id="tx-count" role="status"></strong><div id="tx-near" class="tx-tools"></div><div id="tx-list"></div>
    <div class="m-intro"><button id="tx-prev">上一页</button><span id="tx-page"></span><button id="tx-next">下一页</button></div>
  </section>
  <details id="tx-method"><summary>论文方法记录与理论解释边界</summary><p id="tx-desc"></p>
  <p>文化图式研究可从历史知识与类比用语的共现入手。解码研究要回到具体对象，辨认理解、质疑与改写。研究阐释共同体时，回应和建议是寻找对话的线索，需要用回复链确认是否有接续解释。</p>
  <p id="tx-limits"></p></details>`;
  by("rule").textContent=T.rule;by("limits").textContent=T.limits;
  for(const [id,label] of Object.entries(T.modes))by("mode").add(new Option(label,id));
  let opts={dict:T.dictionary,stops:T.stop,mode:"clean"},data,params,selection,selected=[],page,terms=[];
  function sync(){by("dict").value=opts.dict;by("stops").value=opts.stops;by("mode").value=opts.mode;}
  sync();
  function update(p){params=p;if(!root.hidden)render();}
  function apply(next){
    try{
      T.parse(next.dict);opts=next;sync();render();
      if(!by("error").textContent)by("settings").open=false;
    }catch(e){by("error").textContent=e.message;}
  }
  by("run").onclick=()=>apply({...opts,dict:by("dict").value,stops:by("stops").value});
  by("restore").onclick=()=>apply({dict:T.dictionary,stops:T.stop,mode:"clean"});
  by("mode").onchange=()=>{opts.mode=by("mode").value;render();};
  by("import").onclick=()=>by("file").click();
  by("file").onchange=async()=>{
    const f=by("file").files[0];if(!f)return;
    try{
      if(f.size>100000)throw Error();
      const {mode,dict,stops}=JSON.parse(await f.text());
      if(!Object.hasOwn(T.modes,mode)||typeof dict!=="string"||typeof stops!=="string"||dict.length>9000||stops.length>6000)throw Error();
      apply({dict,stops,mode});
    }catch{by("error").textContent="请使用导出包内的检索设置 JSON。";}
    by("file").value="";
  };
  function bar(label,arr,total,keys){
    const b=button("",()=>choose(arr,label,keys)),cap=el("span",label);
    cap.title=label;b.className="tx-bar";b.append(cap,el("b",arr.length+" / "+total+"　"+T.num(arr.length,total)));
    const track=el("span",null,"tx-track"),fill=el("i");fill.style.width=(total?100*arr.length/total:0)+"%";track.append(fill);b.append(track);
    return b;
  }
  function sources(){
    const g=data.groups[Number(by("sourcegroup").value)];
    by("sources").replaceChildren(...data.bySource.map((s,i)=>{
      const b=bar(s.name,g.bySource[i],s.docs.length,g.terms);
      b.onclick=()=>choose(g.bySource[i],g.name+" · "+s.name,g.terms);
      return b;
    }));
  }
  function line(name,n,m,action){
    const b=button("",action);b.className="tx-line";b.append(el("span",name),el("span",n),el("b",m));return b;
  }
  function frequency(){
    const pool=data[by("kind").value];
    const list=[...pool].sort((a,b)=>by("sort").value==="tf"?b.tf-a.tf||b.docs.length-a.docs.length:b.docs.length-a.docs.length||b.tf-a.tf);
    const box=by("freq");box.replaceChildren();
    let at=0;
    function more(){
      box.querySelector(".tx-more")?.remove();
      for(const f of list.slice(at,at+50))box.append(line(f.word,f.tf,f.docs.length,()=>choose(f.docs,"分词 · "+f.word,[f.word])));
      at+=50;
      if(at<list.length){const b=button("再看 50 个词",more);b.className="tx-more";box.append(b);}
    }
    more();box.scrollTop=0;if(!list.length)box.textContent="当前范围内无保留分词。";
  }
  function pairs(){
    const g=data.groups[by("pick").value],arr=data.pairs.filter(p=>!g||p.a===g||p.b===g);
    const box=by("pairs");box.replaceChildren();
    for(const {a,b,both,union} of arr){
      const name=a.name+" × "+b.name;
      box.append(line(name,both.length+" / "+union,union?(both.length/union).toFixed(3):"—",()=>choose(both,name,[...a.terms,...b.terms])));
    }
    if(!arr.length)box.textContent="设置至少两个词组后可以比较。";
    box.scrollTop=0;
  }
  by("sourcegroup").onchange=sources;by("kind").onchange=by("sort").onchange=frequency;by("pick").onchange=pairs;
  function choose(docs,label,keys=[],scroll=true){
    selected=docs;selection=label;page=0;terms=keys.filter(Boolean);
    const near=by("near");near.replaceChildren();
    if(selected.length>1&&selected.length<data.docs.length){
      const subset=new Set(selected);
      const companions=data.freq.filter(f=>f.docs.length>=2&&!terms.includes(f.word))
        .map(f=>[f.word,f.docs.filter(d=>subset.has(d))]).filter(([,arr])=>arr.length>=2&&arr.length<selected.length)
        .sort((a,b)=>b[1].length-a[1].length).slice(0,8);
      if(companions.length){
        near.append(el("span","同条出现的词 · 点击继续筛选","m-sub"));
        for(const [word,arr] of companions)near.append(button(word+" · "+arr.length,()=>choose(arr,label+" + "+word,[...terms,word])));
      }
    }
    list();
    if(scroll)by("context").scrollIntoView({block:"start"});
  }
  function mark(parent,text){
    const low=T.norm(text);
    if(!terms.length||low.length!==text.length){parent.textContent=text;return;}
    let start=0;const matches=[];
    for(const term of terms){
      let at=low.indexOf(term);
      while(at!==-1){
        if(!(/[a-z0-9]/.test(term[0])&&/[a-z0-9]/.test(low[at-1]||""))&&!(/[a-z0-9]/.test(term.at(-1))&&/[a-z0-9]/.test(low[at+term.length]||"")))matches.push([at,at+term.length]);
        at=low.indexOf(term,at+term.length);
      }
    }
    matches.sort((a,b)=>a[0]-b[0]||b[1]-a[1]);
    for(const [l,r] of matches){
      if(l<start)continue;
      parent.append(text.slice(start,l),el("mark",text.slice(l,r)));start=r;
    }
    parent.append(text.slice(start));
  }
  function list(){
    const max=Math.max(1,Math.ceil(selected.length/6));
    by("count").textContent=selection+" · "+selected.length+" 条";
    by("prev").disabled=!page;by("next").disabled=page+1>=max;by("page").textContent=(page+1)+" / "+max;
    by("csv").disabled=params.demo||!selected.length;
    const area=by("list");area.replaceChildren();
    for(const d of selected.slice(page*6,page*6+6)){
      const card=el("div",null,"m-item"),quote=el("blockquote");
      card.append(el("strong",d.id+" · "+T.status(d)+" · "+(d.r.video_title||d.r.video_id||d.r.platform||"未标注")));
      mark(quote,d.use?d.zh:d.original);card.append(quote);
      if(d.has)card.append(el("p",(d.use?"原文　":"已有译文　")+(d.use?d.original:d.zh),"m-raw"));
      card.append(el("p",T.hits(d,data.groups)||"未命中所设词组","m-sub"));area.append(card);
    }
    if(!selected.length)area.textContent="没有找到相符评论，可切换统计文本或修改检索词。";
  }
  by("search").onsubmit=e=>{
    e.preventDefault();
    const a=T.norm(by("term").value.trim()),b=T.norm(by("second").value.trim());
    const words=[a,b].filter(Boolean);
    choose(data.docs.filter(d=>words.every(w=>T.contains(d.s,w)||T.norm(d.id)===w)),words.join(" + ")||"全部评论",words);
  };
  by("prev").onclick=()=>{page--;list();by("count").scrollIntoView({block:"start"});};
  by("next").onclick=()=>{page++;list();by("count").scrollIntoView({block:"start"});};
  by("all").onclick=()=>{by("search").reset();choose(data.docs,"全部评论");};
  by("none").onclick=()=>choose(data.docs.filter(d=>!d.hits.some(a=>a.length)),"未命中任何组");
  by("csv").onclick=()=>{
    if(params.demo||!selected.length)return;
    csvDownload([["检索范围","检索项","编号","视频","视频链接","评论ID","原文","已有译文","统计用文","命中"],...selected.map(d=>[params.scope,selection,d.id,d.r.video_title,d.r.video_url,d.r.comment_id,d.original,d.zh,T.status(d),T.hits(d,data.groups)])],"文本分析-语境检索");
  };
  by("figure").onclick=()=>{
    if(params.demo||!data?.docs.length)return;
    const g=data.groups[Number(by("sourcegroup").value)],n=data.docs.length;
    const rows=data.groups.length+data.bySource.length,height=230+rows*42;
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 1100 "+height);
    svg.setAttribute("width","1100");svg.setAttribute("height",height);
    function draw(kind,attrs,txt){
      const item=document.createElementNS(svg.namespaceURI,kind);
      for(const [k,v] of Object.entries(attrs))item.setAttribute(k,v);
      if(txt!=null)item.textContent=txt;
      svg.append(item);
    }
    const text=(x,y,v,size=16,fill="#193b33")=>draw("text",{x,y,fill,"font-size":size,"font-family":"sans-serif"},v);
    draw("rect",{width:1100,height,fill:"white"});
    text(24,36,"评论中的词组覆盖率",24);text(24,68,n+" 条评论 · "+T.modes[data.mode]+" · 同条多组可重复计入，每条横轴为 0–100%",15);
    let y=110;
    function row(label,count,total,color){
      const short=[...label].length>23?[...label].slice(0,22).join("")+"…":label;
      text(24,y,short);
      draw("rect",{x:420,y:y-14,width:475,height:15,fill:"#e5eeea"});
      draw("rect",{x:420,y:y-14,width:total?475*count/total:0,height:15,fill:color});
      text(912,y,count+" / "+total+"  "+T.num(count,total));y+=42;
    }
    for(const a of [...data.groups].sort((a,b)=>b.docs.length-a.docs.length))row(a.name,a.docs.length,n,"#217459");
    text(24,y+8,"分视频比较 · "+[...g.name].slice(0,27).join(""),22);y+=56;
    data.bySource.forEach((a,i)=>row((i+1)+"  "+a.name,g.bySource[i].length,a.docs.length,"#bb6d39"));
    text(24,y+18,"来源为当前所选视频评论。词组覆盖率按提及该组词语的评论条数计算，不能据此推断受众态度或人数。",15);
    saveFile(new XMLSerializer().serializeToString(svg),"image/svg+xml;charset=utf-8","词组覆盖与视频比较.svg");
  };
  by("export").onclick=()=>{
    if(params.demo||!data?.docs.length)return;
    saveFile(archive(T.exportFiles(data,params.title+" · "+params.scope,selected,selection)),"application/zip","文本分析统计与明细.zip");
  };
  function render(){
    if(!params||root.hidden)return;
    by("error").textContent="";
    try{data=T.analyze(params.rows,opts);}
    catch(e){by("error").textContent="无法生成统计，请使用支持分词的新版浏览器。"+e.message;by("figure").disabled=by("export").disabled=true;return;}
    const {docs,groups,bySource}=data,n=docs.length,used=docs.filter(d=>d.use).length,flagged=docs.filter(d=>d.caution).length;
    const any=docs.filter(d=>d.hits.some(h=>h.length)).length;
    by("stats").replaceChildren(...[["评论总数",n],["视频来源",bySource.length],["采用译文",used],["主题词总次数",data.freq.reduce((n,f)=>n+f.tf,0)]].map(([k,v])=>{const s=el("div");s.append(el("span",k),el("b",v));return s;}));
    const audit=by("audit");audit.replaceChildren();
    for(const [name,arr] of [["全体评论",docs],["有分词",docs.filter(d=>d.allWords.length)],["无分词",docs.filter(d=>!d.allWords.length)],["有主题词",docs.filter(d=>d.tokens.length)],["无主题词",docs.filter(d=>!d.tokens.length)],["回复",docs.filter(d=>(d.r.comment_level||d.r.level)==="回复")]]){
      audit.append(button(name+" "+arr.length,()=>choose(arr,name)));
    }
    by("desc").textContent=params.title+" · "+params.scope+"。按「"+T.modes[opts.mode]+"」处理 "+n+" 条评论，使用原文 "+(n-used)+" 条、已有译文 "+used+" 条。含存疑标注的译文共有 "+flagged+" 条。"+T.rule;
    by("figure").disabled=by("export").disabled=params.demo||!n;
    by("groups").replaceChildren(...[...groups].sort((a,b)=>b.docs.length-a.docs.length).map(g=>bar(g.name,g.docs,n,g.terms)));
    by("none").textContent="未命中词组 "+(n-any)+" 条";
    for(const id of ["sourcegroup","pick"]){
      const node=by(id),v=node.value;
      node.replaceChildren(...(id==="pick"?[new Option("所有组合","")]:[]),...groups.map((g,i)=>new Option(g.name,i)));
      if(v!==""&&groups[v])node.value=v;
    }
    frequency();sources();pairs();by("search").reset();choose(docs,"全部评论",[],false);
  }
  return {update,render};
}
