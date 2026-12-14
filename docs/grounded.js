"use strict";
// Keep the REFI project, the on-screen comparisons and the audit table on the same quotations.
const Grounded=(()=>{
  const norm=s=>String(s??"").replace(/\r\n?/g,"\n").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,"�");
  const xml=s=>norm(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
  const roles=["线索","对照","反例","背景","暂排","待判"];
  const origins=["AI 逐条研读","研究者修订","规则候选","相似片段建议"];
  function clean(g,text){
    if(!g||!Array.isArray(g.items)||!g.items.length||g.items.length>50||!roles.includes(g.focus)||!origins.includes(g.origin))return null;
    const items=[];
    for(const it of g.items){
      if(!it||!["axis","code","quote","memo"].every(k=>typeof it[k]==="string"&&it[k].trim())||
         !text.includes(it.quote)||it.axis.length>100||it.code.length>120||it.memo.length>2500)return null;
      const {axis,code,quote,memo}=it;
      items.push({axis:axis.trim(),code:code.trim(),quote,memo});
    }
    return {items,focus:g.focus,origin:g.origin,label:/^[A-Z]\d{3,8}$/.test(g.label)?g.label:"",updated:String(g.updated||"").slice(0,32)};
  }
  const rules=[
   [/查閱.{0,8}族譜|查阅.{0,8}族谱/,"观看后的查证","查阅家族记录","区分正片、解说与亲缘线索。"],
   [/跟AI討論|与AI讨论|和AI讨论|asked (?:an )?ai/i,"观看后的查证","借助 AI 展开讨论","须核实对话主题，不能据此推断学习成效。"],
   [/去查|查了|一路查|開始去研究|开始去研究|looked up|researched/i,"观看后的查证","描述查找行为","辨别本人行动、假设与转述，核对实际检索对象。"],
   [/想了解|想知道|好奇|want to learn|curious/i,"知识需求","表达求知意向","意愿与已经采取的行为分开。"],
   [/要懂|需要了解|need to know/i,"知识条件","提出欣赏前提","观点不能直接测量评论者的知识。"],
   [/根本不在乎|不感兴趣|not interested|don.t care/i,"观看动机","淡化兴趣","核实否定的对象，以及是否同时追看。"],
   [/什[么麼]意思|如何理解|what does|why is|求科普/i,"知识需求","询问含义","提问不一定表示理解困难。"],
   [/看不懂|沒看懂|没看懂|不明白|不理解|confus|don.t understand/i,"理解经历","报告理解困难","回看原句以确定是剧情、语词还是历史对象。"],
   [/終於明白|终于明白|才明白|明白了|now i understand/i,"理解经历","描述理解变化","核对改变前的疑问和借助的线索。"],
   [/字幕|翻[译譯]|译名|subtitle|translat|diterjemahkan/i,"语言与译介","讨论译介条件","查明指向正片、解说或平台功能。"],
   [/放慢|倍速|slow(?:ed)? down/i,"观看策略","调整播放速度","回查调整原因。"],
   [/棄劇|弃剧|放弃了|stopped watching/i,"观看结果","自述停止观看","检查明确给出的理由，不能自动归因为文化折扣。"],
   [/期待|等更新|在追|追完|追到|menantikan|can.t wait/i,"观看结果","表达追看或期待","区别期待与实际行为。"],
   [/考究|貼近歷史|贴近历史|真实性|真實感|historical accuracy/i,"可信度判断","讨论细节与史实","感知可信不等于真实还原。"],
   [/想起|小時候|小时候|歷史課|历史课|reminds me/i,"释义资源","调用既有经验","辨别来自课堂、家庭、旧剧还是其他文化经验。"],
   [/意难平|意難平|改變歷史|改写历史|阻止靖康/,"释义资源","以另一种结局回应历史","区分本人愿望与对群体的推测。"],
   [/原著|小[说説說]|有聲書|有声书|novel/i,"版本与媒介","提及其他载体","判断是为追进度、比版本还是查史。"],
   [/鏡頭|镜头|近景|节奏|節奏|轉場|转场|camera/i,"形式体验","评价视听组织","保留形式性解释。"],
   [/劇本|剧本|角色|人物|編劇|编剧|character|script/i,"叙事评价","讨论人物或剧本","另查其与观看动机的关系。"]
  ];
  // Nearest-neighbour suggestions use only adjudicated or imported exemplars in the active scope.
  function grams(s){
    const t=norm(s).normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"").slice(0,1000);
    return new Set(Array.from({length:Math.max(0,t.length-1)},(_,i)=>t.slice(i,i+2)));
  }
  function analyze(rows,read=r=>r.ground){
    const saved=rows.map(r=>clean(read(r),r.text)), index=new Map(), refs=[];
    saved.forEach(g=>{if(g&&origins.slice(0,2).includes(g.origin)&&!["暂排","待判"].includes(g.focus))for(const it of g.items){
      const tokens=grams(it.quote);if(tokens.size<4)continue;
      const n=refs.push({it,tokens,label:g.label})-1;
      for(const t of tokens){if(!index.has(t))index.set(t,[]);index.get(t).push(n);}
    }});
    const taken=new Set(saved.map(g=>g?.label).filter(Boolean)),seen=new Set();
    let seq=0;
    return rows.map((r,i)=>{
      const g=saved[i];let id=g?.label;
      if(!id||seen.has(id)){
        do{id="R"+String(++seq).padStart(4,"0");}while(taken.has(id)||seen.has(id));
      }
      seen.add(id);if(g)g.label=id;
      if(g)return {r,id,g};
      const items=[],text=r.text,base=r.zh||text;
      const noise=!/\p{L}/u.test(text)||/^(?:求更新|催更|快更|下一集|下一集呢|next episode please)[^\p{L}]*$/iu.test(text);
      if(!noise)for(const [test,axis,code,memo] of rules){
        const m=base.match(test);if(!m)continue;
        // A translation is not an alignment. Anchor it to the complete original.
        const quote=base===text?text.split(/(?<=[。！？!?；;\n])/u).find(s=>test.test(s))?.trim()||text:text;
        items.push({axis,code,memo,quote});
      }
      const add=(axis,code,memo)=>items.push({axis,code,memo,quote:text});
      const history=/歷史|历史|宋史|宋朝|靖康|history|historical/i.test(base);
      const form=/近景|鏡頭|镜头|情节|情節|审美疲劳|審美疲勞|camera|pacing/i.test(base);
      const quit=/棄劇|弃剧|放弃了|stopped watching/i.test(base);
      if(quit&&form)add("观看阻力与应对","镜头和叙事疲劳是否关联弃看","同条有形式评价与弃看，先核查缘由。");
      if(history&&/不在乎|不感兴趣|don.t care/i.test(base)&&/上癮|上瘾|一直看|追完|追看|hooked/i.test(base))
        add("历史知识与观看的关系","淡化历史仍追看（待核）","核实否定对象是否确为历史。");
      if(history&&/看了|看完|一[邊边路]看|一直看|after watching/i.test(base)&&/就去查|一路查|开始研究|開始去研究|looked up/i.test(base)&&!/假如|也许|也許|如果/.test(base))
        add("历史知识与观看的关系","由追剧转向查史（待核）","核对行动主体及查证对象。");
      if(/無法翻譯|无法翻译|tidak bisa diterjemahkan|can.t translate/i.test(base)&&/期待|menantikan|can.t wait/i.test(base))
        add("观看阻力与应对","遇到译介困难仍期待（待核）","两种表述共现，先确认是否涉及同一载体。");
      let origin="规则候选";
      if(!items.length&&!noise&&refs.length){
        const ns=grams(text),hits=new Map();
        for(const t of ns)for(const j of index.get(t)||[])hits.set(j,(hits.get(j)||0)+1);
        let best,score=.53;
        for(const [j,count] of hits){
          const v=count/Math.sqrt(ns.size*refs[j].tokens.size);
          if(count>=4&&v>score){score=v;best=refs[j];}
        }
        if(best){origin="相似片段建议";items.push({axis:best.it.axis,code:best.it.code,quote:text,memo:"与已有片段 "+best.label+" 有连续字词重合。核对对象和否定语气，不能仅凭相似度确定含义。"});}
      }
      if(!items.length)items.push({axis:"样本边界",code:noise?"纯符号或催更":"保留待解释",quote:text,memo:noise?"未识别到具体意义陈述。":"未命中现有线索，可新建范畴。"});
      return {r,id,g:{label:id,focus:noise?"暂排":"待判",origin,items}};
    });
  }
  function tree(records){
    const groups=new Map();
    for(const row of records)for(const it of row.g.items){
      if(!groups.has(it.axis))groups.set(it.axis,new Map());
      const sub=groups.get(it.axis);
      if(!sub.has(it.code))sub.set(it.code,[]);
      sub.get(it.code).push({row,it});
    }
    return groups;
  }
  const header=["编号","平台","视频ID","视频链接","视频标题","评论ID","层级","采集时间","原文","参考译文","判读来源","材料角色","主轴范畴","开放码","原文证据","分析备忘","修订时间"];
  function audit(records){
    return [header,...records.flatMap(({r,id,g})=>g.items.map(it=>[id,r.platform,r.video_id,r.video_url,r.video_title,r.comment_id,r.comment_level||"",r.collected_at,r.text,r.zh,g.origin,g.focus,it.axis,it.code,it.quote,it.memo,g.updated]))];
  }
  function refi(records,title,summary=""){
    if(!records.length)throw Error("没有可导出的材料。");
    const uid=()=>crypto.randomUUID(),files={},references=new Map(),user=uid(),stamp=new Date().toISOString();
    const pre='<?xml version="1.0" encoding="UTF-8"?>',origin='origin="Comment Research 2.0"';
    const desc=s=>'<Description>'+xml(s)+'</Description>';
    const codes=(name,id,body,parent=false)=>'<Code guid="'+id+'" name="'+xml(name)+'" isCodable="'+!parent+'">'+body+'</Code>';
    let book="<Codes>";
    for(const [axis,sub] of tree(records)){
      let inner="";
      for(const [name,links] of sub){
        const id=uid();for(const {it} of links)references.set(it,id);
        inner+=codes(name,id,desc("比较提示 · "+links[0].it.memo));
      }
      book+=codes(axis,uid(),inner,true);
    }
    book+="</Codes>";
    const qdc=pre+'<CodeBook xmlns="urn:QDA-XML:codebook:1.0" '+origin+'>'+book+'</CodeBook>';
    const path=(id,txt)=>{files["Sources/"+id+".txt"]=norm(txt);return 'plainTextPath="internal://'+id+'.txt"';};
    const attrib=' creatingUser="'+user+'" creationDateTime="'+stamp+'"';
    const sources=records.map(({r,g,id},i)=>{
      const guid=uid(),text=norm(r.text),name=id+" "+(r.platform||"未标平台")+" "+(i+1);
      const context=[r.video_title,r.video_url,r.comment_level,r.collected_at,g.origin,g.focus,r.zh&&r.zh!==r.text?"中文参考　"+r.zh:"",...g.items.map(it=>it.code+" · "+it.memo)].filter(Boolean).join("\n");
      const sels=g.items.map(it=>{
        const q=norm(it.quote),start=text.indexOf(q);
        if(start<0||!q)throw Error(id+" 引文与原文不一致");
        const a=Array.from(text.slice(0,start)).length,b=a+Array.from(q).length;
        return '<PlainTextSelection guid="'+uid()+'" name="'+xml(it.code)+'" startPosition="'+a+'" endPosition="'+b+'"'+attrib+'>'+desc(it.memo)+'<Coding guid="'+uid()+'"'+attrib+'><CodeRef targetGUID="'+references.get(it)+'"/></Coding></PlainTextSelection>';
      }).join("");
      return '<TextSource guid="'+guid+'" name="'+xml(name)+'" '+path(guid,text)+attrib+'>'+desc(context)+sels+'</TextSource>';
    }).join("");
    const mid=uid();
    const note=summary?'<Notes><Note guid="'+mid+'" name="研究备忘" '+path(mid,summary)+attrib+'/></Notes>':"";
    files["project.qde"]=pre+'<Project xmlns="urn:QDA-XML:project:1.0" name="'+xml(title)+'" '+origin+' creatingUserGUID="'+user+'" creationDateTime="'+stamp+'"><Users><User guid="'+user+'" name="研究台辅助编码"/></Users><CodeBook>'+book+'</CodeBook><Sources>'+sources+'</Sources>'+note+desc("一条评论一份原文。含未复核的候选编码，材料角色见来源说明。")+'</Project>';
    return {files,qdc};
  }
  return {clean,roles,analyze,tree,audit,refi};
})();
if(typeof module!=="undefined")module.exports=Grounded;
