"use strict";
(()=>{
  const toggle=$("auto-zh"),engine=$("tr-engine"),fill=$("tr-fill"),stop=$("tr-stop");
  const resume=$("tr-resume"),bar=$("tr-bar"),consent=$("tr-consent"),key=$("tr-key"),region=$("tr-region");
  const profileKey=storageKey+".translate",browserOK=typeof window.Translator?.create==="function";
  const names={browser:"浏览器本机翻译",nllb:"NLLB 离线翻译",azure:"Azure 云翻译"};
  const fromLauncher=location.hash==="#offline";
  const address={
    nllb:"http://127.0.0.1:8766/translate",
    azure:"https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&to=zh-Hans"
  };
  const languageName=code=>{
    if(!code)return "";
    try{return new Intl.DisplayNames(["zh-CN"],{type:"language"}).of(code)||code;}catch{return code;}
  };
  const status=(text,bad=false)=>{
    $("tr-status").textContent=text;
    $("tr-status").classList.toggle("problem",bad);
  };
  let active=null,waiting=[],pending=[],currentScope="";
  try{
    const prefs=JSON.parse(localStorage.getItem(profileKey)||"{}");
    toggle.checked=prefs.auto!==false;
    if(prefs.engine==="nllb")engine.value="nllb";
  }catch{}
  // Never restore a cloud session or initiate a request from a shared link.
  consent.checked=false;key.value="";
  if(fromLauncher){
    engine.value="nllb";
    history.replaceState(null,"","#translation");
    window.addEventListener("load",()=>$("translation").scrollIntoView());
  }
  if(browserOK){
    for(const code of "en es ja ko ru fr de pt ar vi id th it hi tr nl bn uk pl he".split(" ")){
      $("translate").add(new Option("仅本批按"+languageName(code)+"翻译（浏览器）",code));
    }
  }
  function refresh(){
    const scope=JSON.stringify([db.demo,$("platform").value,$("source").value]);
    if(scope!==currentScope&&!active){status("");waiting=[];}
    currentScope=scope;
    const list=db.demo?[]:pool,missing=list.filter(needsChinese).length;
    const translated=list.filter(r=>r.zh).length;
    const langs=new Set(list.filter(r=>r.zh&&r.mt_lang).map(r=>r.mt_lang));
    $("tr-summary").textContent=list.length?"当前范围 · 已有译文 "+translated+" 条"+(langs.size?"（识别到 "+langs.size+" 种语言）":"")+" · 外语未译 "+missing+" 条":"";
    $("tr-review").hidden=!missing;fill.disabled=!missing;
    fill.textContent=missing?"补译已有评论（"+missing+"）":"补译已有评论";
    const working=!!active;
    fill.hidden=working;stop.hidden=bar.hidden=!working;
    for(const input of [toggle,engine,region,key])input.disabled=working;
    // Consent can always be revoked, even mid-job.
    $("tr-cloud").hidden=engine.value!=="azure";
    const intro=toggle.checked?"采集和导入后逐条识别语种，保留原文和已有译文。":"已关闭自动翻译，仍可按当前平台和视频补译。";
    const note={
      browser:browserOK?"正文留在本机。首次翻译某种语言时，可能需要点击下载语言包。":"此浏览器不支持本机翻译。可用新版电脑 Chrome，或切换离线模型、云翻译。",
      nllb:"请先打开电脑版的「启动网页离线翻译」，按提示允许访问本机。正文只发往本机 127.0.0.1。",
      azure:"逐条自动识别语种，授权仅在当前页面有效。"
    };
    $("tr-hint").textContent=intro+note[engine.value];
    $("translateNote").textContent=intro+"当前选择"+names[engine.value]+"。可在首页「多语种翻译」更改。";
    resume.hidden=working||!waiting.length;
  }
  function cancel(){
    waiting=[];pending=[];
    active?.abort();
  }
  engine.onchange=toggle.onchange=()=>{
    cancel();status("");
    if(engine.value!=="azure"){consent.checked=false;key.value="";region.value="";}
    try{localStorage.setItem(profileKey,JSON.stringify({auto:toggle.checked,engine:engine.value==="nllb"?"nllb":"browser"}));}
    catch{status("本次设置只在当前页面生效。",true);}
    refresh();
  };
  consent.onchange=()=>{if(!consent.checked){cancel();status("已撤回授权，不会再向微软提交正文。");}};
  $("tr-review").onclick=()=>{
    document.querySelector('[data-research-mode="quant"]').click();
    $("category").value="外语未译";$("search").value=$("tr-filter").value="";page=0;records();
    $("details").scrollIntoView({block:"start"});
  };
  const candidates=()=>db.demo?[]:pool.map(r=>r._raw).filter(needsChinese);
  fill.onclick=()=>start(candidates(),engine.value);
  resume.onclick=()=>{const next=waiting;waiting=[];start(next.map(x=>x.row),"browser","",next);};
  stop.onclick=cancel;

  // A source group shares a single dictionary. Keep the first-download action
  // separate from automatic background work when Chrome needs a user gesture.
  async function identifyLanguage(text,detector,signal){
    let s=languageText(text);
    if(/[ぁ-ゖァ-ヺ]/.test(s))return "ja";
    if(/[가-힣ᄀ-ᇿ]/.test(s))return "ko";
    if(/[ก-๎]/.test(s))return "th";
    s=s.replace(/[\u3400-\u9fff]/g," ").trim().slice(0,2000);
    if(detector){
      try{
        const best=(await detector.detect(s,{signal}))[0];
        const code=best?.detectedLanguage?.split("-")[0];
        if(best?.confidence>=0.65&&code&&code!=="und"&&code!=="zh")return code;
      }catch{signal.throwIfAborted();}
    }
    const code=window.detectLocal?.(s);
    return code&&code!=="zh"&&code!=="und"?code:"";
  }
  function checked(source,zh,lang,kind,reason){
    const text=typeof zh==="string"?zh.trim():"";
    if(!text||!han.test(text)||text===source||text.length>32000||/⁇|�|<unk>/i.test(text)||reason){
      return {mt_lang:lang,mt_issue:reason||"未获得可靠中文译文"};
    }
    return {zh:text,mt:true,mt_engine:names[kind],mt_lang:lang,mt_issue:""};
  }
  async function browserTranslate(job,forced,retry){
    const {signal,items,save,flush}=job;
    if(!browserOK)throw Error("此浏览器没有本机翻译功能。请切换翻译方式，再点补译。");
    let detector;
    const groups=new Map(),known=new Map(retry.map(x=>[x.row.text,x.lang]));
    try{
      if(!forced&&!retry.length&&window.LanguageDetector?.availability&&await LanguageDetector.availability().catch(()=>"unavailable")==="available"){
        try{detector=await LanguageDetector.create({signal});}catch{signal.throwIfAborted();}
      }
      for(const item of items){
        signal.throwIfAborted();
        const lang=forced||known.get(item.text)||await identifyLanguage(item.text,detector,signal);
        if(!lang){save(item,{mt_issue:"语种不确定",mt_lang:""});continue;}
        if(!groups.has(lang))groups.set(lang,[]);
        groups.get(lang).push(item);
      }
    }finally{detector?.destroy?.();}
    for(const [lang,group] of groups){
      signal.throwIfAborted();
      const label=languageName(lang),options={sourceLanguage:lang,targetLanguage:"zh"};
      let api;
      const defer=()=>{
        for(const item of group){
          for(const row of item.rows)waiting.push({row,lang});
          save(item,{mt_lang:label,mt_issue:"待准备语言包"});
        }
      };
      try{
        const state=window.Translator.availability?await Translator.availability(options):"available";
        if(state==="unavailable"){
          for(const item of group)save(item,{mt_lang:label,mt_issue:"浏览器不支持该语种"});
          continue;
        }
        if(state==="downloadable"&&navigator.userActivation&&!navigator.userActivation.isActive){defer();continue;}
        status("正在准备"+label+" → 中文，请保持页面打开…");
        api=await Translator.create({...options,signal,monitor:m=>m.addEventListener("downloadprogress",e=>{
          if(!signal.aborted)status("正在下载"+label+"语言包 "+Math.round(e.loaded*100)+"%");
        })});
      }catch(err){
        signal.throwIfAborted();
        if(err.name==="NotAllowedError"){defer();continue;}
        for(const item of group)save(item,{mt_lang:label,mt_issue:"语言包暂不可用"});
        continue;
      }
      try{
        for(const item of group){
          signal.throwIfAborted();
          let zh="";
          try{zh=await api.translate(item.text,{signal});}catch{signal.throwIfAborted();}
          signal.throwIfAborted();save(item,checked(item.text,zh,label,"browser"));
        }
      }finally{api.destroy?.();}
      flush();
    }
  }
  async function requestTranslations(job){
    const {signal,kind,items,save,flush}=job,cloud=kind==="azure";
    const headers={"Content-Type":"application/json"};
    if(cloud){
      if(!consent.checked||!key.value.trim())throw Error("请填写微软翻译密钥并确认授权，再点补译。");
      headers["Ocp-Apim-Subscription-Key"]=key.value.trim();
      const area=region.value.trim();
      if(area&&!/^[a-z0-9-]{1,40}$/i.test(area))throw Error("请检查微软资源区域。");
      if(area)headers["Ocp-Apim-Subscription-Region"]=area;
    }else headers["X-Research-Translator"]="1";
    for(let i=0;i<items.length;){
      signal.throwIfAborted();
      const batch=[];
      let length=0;
      const live=new Set(db.rows);
      while(i<items.length&&batch.length<16&&length+items[i].text.length<=40000){
        const item=items[i++];
        if(!item.rows.some(r=>live.has(r)&&!r.zh))continue;
        length+=item.text.length;batch.push(item);
      }
      if(!batch.length)continue;
      if(cloud&&!consent.checked)throw Error("未授权云翻译。");
      const body=JSON.stringify(batch.map(({text})=>cloud?{Text:text}:text));
      const timeout=new AbortController(),timer=setTimeout(()=>timeout.abort(),cloud?45000:150000);
      const abort=()=>timeout.abort();signal.addEventListener("abort",abort,{once:true});
      let res,data;
      try{
        res=await fetch(address[kind],{method:"POST",headers,body,signal:timeout.signal,cache:"no-store",credentials:"omit",redirect:"error",referrerPolicy:"no-referrer"});
        if(res.ok)data=await res.json();
      }catch{
        signal.throwIfAborted();
        throw Error(cloud?"无法连接微软翻译，请检查网络。":"未连接到本机翻译服务。请启动「启动网页离线翻译」，允许本地网络访问后点补译。");
      }finally{clearTimeout(timer);signal.removeEventListener("abort",abort);}
      signal.throwIfAborted();
      if([401,403].includes(res.status)&&cloud)throw Error("微软翻译授权失败，请核对密钥及区域。");
      if(res.status===429)throw Error(cloud?"微软翻译请求受限，请检查配额或稍后重试。":"本机模型正在处理其他任务，请稍后补译。");
      if(!res.ok||!Array.isArray(data)||data.length!==batch.length)throw Error(names[kind]+"响应异常，请稍后补译。");
      for(const [j,item] of batch.entries()){
        const value=data[j];
        if(cloud){
          const lang=languageName(value?.detectedLanguage?.language);
          const zh=value?.translations?.find(t=>t.to==="zh-Hans")?.text;
          save(item,checked(item.text,zh,lang,kind,value?.detectedLanguage?.score<0.4?"识别置信度较低":""));
        }else{
          const result=checked(item.text,value?.zh,String(value?.lang||"").slice(0,35),kind,value?.status==="已翻译"?"":"本机模型未能可靠翻译");
          if(result.zh&&value.raw_mt&&value.raw_mt!==result.zh)result.raw_mt=String(value.raw_mt).slice(0,32000);
          save(item,result);
        }
      }
      flush();
    }
  }
  async function start(rows,kind,forced="",retry=[]){
    if(active){pending.push({rows,kind,forced});return;}
    const live=new Set(db.rows);
    const unique=new Map();
    for(const row of rows){
      if(!live.has(row)||!needsChinese(row)||row.text.length>32000)continue;
      if(!unique.has(row.text))unique.set(row.text,{text:row.text,rows:[]});
      unique.get(row.text).rows.push(row);
    }
    if(!unique.size){refresh();if(pending.length){const next=pending.shift();void start(next.rows,next.kind,next.forced);}return;}
    const items=[...unique.values()],updates=new Map();
    const signal=(active=new AbortController()).signal;
    waiting=[];bar.value=0;bar.max=items.reduce((n,x)=>n+x.rows.length,0);
    status("正在识别并翻译 "+bar.max+" 条评论…");refresh();
    let success=0,done=0;
    function flush(){
      const live=new Set(db.rows);
      for(const row of updates.keys())if(!live.has(row)||row.zh)updates.delete(row);
      if(!updates.size)return;
      patchRows(updates);
      success+=[...updates.values()].filter(x=>x.zh).length;
      updates.clear();
    }
    function save(item,fields){
      for(const row of item.rows)updates.set(row,fields);
      done+=item.rows.length;bar.value=done;
      status(names[kind]+" · 已处理 "+done+" / "+bar.max+" 条");
      if(updates.size>=32)flush();
    }
    try{
      const job={signal,items,kind,save,flush};
      if(kind==="browser")await browserTranslate(job,forced,retry);
      else await requestTranslations(job);
      flush();
      const left=done-success;
      let detail="本批译成中文 "+success+" 条。";
      if(waiting.length)detail+="有 "+waiting.length+" 条需准备语言包，请点击下方按钮继续。";
      if(left>waiting.length)detail+="其余 "+(left-waiting.length)+" 条未译，可查看原因或更换翻译方式补译。";
      status(detail,left>0);
    }catch(err){
      waiting=[];
      if(signal.aborted){
        try{flush();status("已停止，保留已完成的 "+success+" 条译文。");}catch(e){status(e.message,true);}
      }else status(err.message+" 已保留原文及已保存的译文。",true);
    }finally{
      active=null;
      render();
      if(pending.length){
        const next=pending.shift();
        void start(next.rows,next.kind,next.forced);
      }
    }
  }
  function added(rows,mode="setting"){
    if(mode==="off"||(mode==="setting"&&!toggle.checked))return;
    if(mode==="setting")void start(rows,engine.value);
    else void start(rows,"browser",mode);
  }
  window.CommentTranslate={added,refresh};
  refresh();
})();
