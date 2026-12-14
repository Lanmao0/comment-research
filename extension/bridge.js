"use strict";
(()=>{
  if(window.top!==window||!["/comment-research/","/comment-research/index.html"].includes(location.pathname))return;
  const go=document.getElementById("start-capture");
  const field=document.getElementById("video-input");
  if(!go||!field)return;
  const emit=detail=>document.dispatchEvent(new CustomEvent("research-capture",{detail}));
  let port;
  go.addEventListener("click",e=>{
    if(!e.isTrusted||port||!field.value.trim()||!chrome.runtime?.id)return;
    try{
      port=chrome.runtime.connect({name:"collect-v1"});
      port.onMessage.addListener(data=>{
        if(data.type!=="progress"){const old=port;port=null;old?.disconnect();}
        emit(data);
      });
      port.onDisconnect.addListener(()=>{
        const err=chrome.runtime.lastError;
        if(!port)return;
        port=null;emit({type:"error",message:"采集助手连接已断开，请刷新研究台并重试。"});
      });
      port.postMessage({cmd:"start",value:field.value,limit:Number(document.getElementById("capture-limit").value)});
      emit({type:"started"});
    }catch{port=null;emit({type:"error",message:"请刷新网页，确认扩展已启用。"});}
  });
  document.getElementById("stop-capture")?.addEventListener("click",e=>{if(e.isTrusted)port?.postMessage({cmd:"stop"});});
  go.dataset.helper="ready";
  emit({type:"ready"});
})();
