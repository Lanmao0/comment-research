"use strict";
(()=>{
  const go=$("start-capture"),field=$("video-input"),stop=$("stop-capture"),limit=$("capture-limit");
  const phone=/Android|iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  const tell=(s,bad=false)=>{
    $("capture-progress").textContent=s;
    $("capture-progress").classList.toggle("problem",bad);
  };
  function running(on){
    go.hidden=on;stop.hidden=!on;stop.disabled=false;
    limit.disabled=field.disabled=on;
    $("clear").disabled=on||db.demo||!shown.length;
  }
  function connected(){
    $("helper-status").textContent="采集助手已连接";
    $("helper-status").classList.add("ready");
    $("setup").open=false;
    tell("打开视频后会自动滚动读取。若平台要求登录或验证，请在视频页完成。");
  }
  function save(data){
    const ref=identify(data.video_url);
    if(!ref.url||ref.platform!==data.platform||!Array.isArray(data.rows)||!data.rows.length||data.rows.length>500)throw Error("未收到有效的视频评论。");
    const base={platform:ref.platform,video_id:String(data.video_id).slice(0,100),video_url:ref.url,video_title:String(data.video_title||"").slice(0,180)};
    const key=srcKey(base),present=db.rows.filter(r=>srcKey(r)===key);
    const ids=new Set(present.map(r=>r.comment_id).filter(Boolean));
    const seen=new Map();
    for(const r of present){
      if(r.comment_id)continue;
      const k=JSON.stringify([r.text,r.comment_level||""]);
      seen.set(k,(seen.get(k)||0)+1);
    }
    const when=new Date().toISOString(),batch=[];
    for(const row of data.rows){
      if(typeof row?.text!=="string"||!row.text.trim()||row.text.length>20000)continue;
      const record={...base,text:row.text,zh:"",comment_id:String(row.comment_id||""),comment_level:row.level==="回复"?"回复":"主评论",collected_at:when};
      if(record.comment_id){
        if(ids.has(record.comment_id))continue;
        ids.add(record.comment_id);
      }else{
        const k=JSON.stringify([record.text,record.comment_level]);
        if(seen.get(k)){seen.set(k,seen.get(k)-1);continue;}
      }
      batch.push(record);
    }
    write({rows:[...db.rows,...batch],demo:false});
    reset();$("platform").value=base.platform;render();$("source").value=key;render();
    field.value="";
    window.CommentTranslate?.added(batch);
    tell(data.reason+"。"+base.platform+" 读取 "+data.rows.length+" 条，新增 "+batch.length+" 条，重复 "+(data.rows.length-batch.length)+" 条。已按该视频更新图表。");
  }
  document.addEventListener("research-capture",e=>{
    const msg=e.detail;
    if(msg?.type==="ready"){connected();return;}
    if(msg?.type==="started"){running(true);tell("正在打开视频…");return;}
    if(msg?.type==="progress"){tell(msg.message);return;}
    running(false);
    if(msg?.type==="error"){tell(msg.message,true);return;}
    if(msg?.type==="result")try{save(msg);}catch(err){tell("没有完成保存。"+err.message,true);}
  });
  go.addEventListener("click",()=>{
    if(!field.value.trim()){tell("请先粘贴视频链接。",true);field.focus();return;}
    if(go.dataset.helper!=="ready"){
      $("setup").open=true;
      tell(phone?"手机浏览器不能直接读取其他应用的评论。请复制网址到电脑打开，并安装一次采集助手。":"首次采集请先安装下方助手。安装后刷新本页，再粘贴链接。",true);
    }
  });
  field.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();go.focus();tell("点击「打开并采集」即可开始。");}};
  stop.onclick=()=>{stop.disabled=true;tell("正在取消…");};
  $("back-link").onclick=()=>{field.focus();field.scrollIntoView({block:"center"});};
  $("copy-link").onclick=async()=>{
    try{await navigator.clipboard.writeText(shareURL);tell("研究台网址已复制，可发到电脑上打开。");}catch{tell(shareURL);}
  };
  function startGuide(){
    if(location.hash!=="#start")return;
    if(go.dataset.helper!=="ready")$("setup").open=true;
    $("collect").scrollIntoView({block:"start"});
  }
  window.addEventListener("hashchange",startGuide);
  window.addEventListener("load",startGuide,{once:true});
  for(const b of document.querySelectorAll("[data-address]")){
    b.onclick=async()=>{
      const addr=b.dataset.address,msg=$("address-status");
      try{await navigator.clipboard.writeText(addr);msg.textContent="已复制 "+addr+"，请在新标签页的地址栏粘贴。";}
      catch{msg.textContent=addr;window.getSelection().selectAllChildren(msg);}
    };
  }
  $("check-reader").onclick=()=>{
    if(go.dataset.helper==="ready"){connected();field.focus();return;}
    if(!stop.hidden||document.querySelector("dialog[open]"))return;
    if(!location.hash)history.replaceState(null,"","#start");
    location.reload();
  };
  if(go.dataset.helper==="ready")connected();
  else if(phone){$("helper-status").textContent="自动采集请用电脑";tell("点「复制研究台网址」发给电脑。在 Chrome 或 Edge 中装好采集助手后，粘贴视频链接即可。");}
})();
