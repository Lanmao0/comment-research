"use strict";
// This self-contained function runs in the requested tab. It reads rendered
// comment nodes only. No network requests, cookies, account or page storage.
function inspectComments({platform,url,progress="",finish=false}) {
  if(url!==location.href)return {changed:true};
  const marker="comment-research-reader-v1";
  let badge=document.getElementById(marker);
  if(finish){badge?.remove();return {};}
  if(!document.body)return {rows:[]};
  const visible=node=>!!node?.getClientRects().length&&getComputedStyle(node).visibility!=="hidden";
  const clean=node=>{
    if(!node)return "";
    const copy=node.cloneNode(true);
    copy.querySelectorAll("svg,script,style,button,[hidden],[aria-hidden=true],.more-btn,.comment-item-tag").forEach(x=>x.remove());
    copy.querySelectorAll("img").forEach(x=>x.replaceWith(x.alt||""));
    copy.querySelectorAll("br").forEach(x=>x.replaceWith("\n"));
    return copy.textContent.trim();
  };
  const rows=[],nodes=[],seen=new Set();
  const add=(body,item,reply=false,link="")=>{
    if(!item||!visible(body)||seen.has(body)||rows.length>=1500)return;
    const text=clean(body);
    if(!text||text.length>20000)return;
    seen.add(body);nodes.push(body);
    let id=item.getAttribute("data-comment-id")||item.getAttribute("data-cid")||item.getAttribute("data-rpid")||
      item.getAttribute("rpid")||item.id?.match(/^(?:comment[-_]|reply)([\w.-]+)$/)?.[1]||"";
    if(link)try{id=new URL(link).searchParams.get("lc")||id;}catch{}
    rows.push({text,comment_id:/^[\w.-]{1,200}$/.test(id)?id:"",level:reply?"回复":"主评论"});
  };
  let anchor=null,trigger="";
  if(platform==="抖音"){
    const selector='[data-e2e="comment-item"],.comment-item';
    for(const item of document.querySelectorAll(selector)){
      const own=s=>Array.from(item.querySelectorAll(s)).find(n=>n.closest(selector)===item);
      const info=own(".comment-item-info-wrap");
      const body=own('[data-e2e="comment-content"],.comment-item-content,.comment-content,.comment-item-text')||info?.nextElementSibling;
      if(body&&!body.matches(".replyContainer,.comment-item-stats-container"))
        add(body,item,!!item.parentElement.closest(selector+",.replyContainer,.reply-container"));
    }
    anchor=document.querySelector('[data-e2e="comment-list"],.comment-list,.comment-mainContent');
    trigger='[data-e2e="video-comment"],[data-e2e="video-comment-count"],[data-e2e="feed-comment-icon"]';
  }else if(platform==="YouTube"){
    for(const body of document.querySelectorAll("ytd-comment-view-model #content-text,ytd-comment-renderer #content-text")){
      const item=body.closest("ytd-comment-view-model,ytd-comment-renderer");
      add(body,item,!!item.closest("ytd-comment-replies-renderer,#replies"),item.querySelector('a[href*="lc="]')?.href);
    }
    anchor=document.querySelector("ytd-comments,#comments");
  }else if(platform==="哔哩哔哩"){
    const roots=[document];
    // Bilibili renders its desktop discussion in nested, open shadow roots.
    for(const root of roots){
      for(const el of root.querySelectorAll("bili-comments,bili-comment-thread-renderer,bili-comment-renderer,bili-comment-replies-renderer,bili-comment-reply-renderer,bili-rich-text,bili-comment-reply-container")){
        if(el.shadowRoot)roots.push(el.shadowRoot);
      }
      for(const item of root.querySelectorAll("bili-comment-renderer,bili-comment-reply-renderer,.root-reply-container,.sub-reply-item")){
        const loc=item.shadowRoot||item;
        const rich=loc.querySelector("bili-rich-text");
        add(rich?.shadowRoot?.querySelector("#contents,#content,.contents")||loc.querySelector(".reply-content,.comment-content,#content,.reply-content-container .text"),item,item.matches("bili-comment-reply-renderer,.sub-reply-item"));
      }
    }
    anchor=document.querySelector("bili-comments,#comment,.reply-warp,.comment-container");
  }else if(platform==="小红书"){
    for(const item of document.querySelectorAll('.comments-container .comment-item,.comments-el .comment-item,.comment-item[id^="comment-"]')){
      add(item.querySelector(".content .note-text,.comment-content,.content"),item,!!item.closest(".reply-container,.reply-list,.sub-comments,.comment-item-sub"));
    }
    anchor=document.querySelector(".comments-container,.comments-el");
    trigger='.interact-container .chat-wrapper,.interact-container .comment-icon';
  }else if(platform==="快手"){
    for(const item of document.querySelectorAll(".comment-item,.comment-list-item,.sub-comment-item,[data-comment-id]")){
      add(item.querySelector(".comment-text,.comment-content-text,.comment-detail .content,.comment-content"),item,!!item.closest(".sub-comment-item,.reply-list"));
    }
    anchor=document.querySelector(".comment-list,.comment-container");
    trigger='.video-info .comment-icon,.video-interaction .comment-icon';
  }else if(platform==="TikTok"){
    const selector='[data-e2e="comment-level-1"],[data-e2e="comment-level-2"],[data-e2e="comment-text"]';
    for(const body of document.querySelectorAll(selector)){
      if(body.parentElement.closest(selector))continue;
      const item=body.closest('[data-comment-id],[class*="CommentContentContainer"],[class*="CommentItemWrapper"]')||body.parentElement;
      add(body,item,body.dataset.e2e==="comment-level-2");
    }
    anchor=document.querySelector('[data-e2e="comment-list"],[class*="DivCommentListContainer"]');
    trigger='[data-e2e="comment-icon"],[data-e2e="browse-comment-icon"],[data-e2e="comment-tab"]';
  }
  const login=['[role="dialog"]','.login-mask','.login-panel','.login-dialog','[data-e2e="login-modal"]','[class*="captcha" i]','iframe[src*="captcha"]','[class*="login-modal" i]','[class*="login-panel" i]','[class*="passport-login" i]'].some(selector=>Array.from(document.querySelectorAll(selector)).some(n=>visible(n)&&(/扫码登录|请登录|登录后|安全验证|验证码|verify|sign in|log in/i.test(n.textContent)||/captcha/i.test(n.className+" "+n.getAttribute("src")))));
  if(!badge){
    badge=document.createElement("div");badge.id=marker;
    badge.style.cssText="position:fixed!important;z-index:2147483646!important;right:15px!important;bottom:16px!important;max-width:345px!important;";
    const root=badge.attachShadow({mode:"open"});
    const bar=document.createElement("div");
    bar.style.cssText="font:14px/1.6 sans-serif;background:#123e38;color:white;padding:13px 15px;border-radius:12px;box-shadow:0 5px 30px #0003;text-align:left";
    const label=document.createElement("div");
    bar.append(label);
    for(const [key,text] of [["done","结束并返回"],["cancel","取消采集"]]){
      const btn=document.createElement("button");btn.textContent=text;
      btn.style.cssText="font:13px sans-serif;padding:7px 11px;color:#153f32;background:white;border:0;border-radius:6px;cursor:pointer;margin:7px 8px 0 0";
      btn.onclick=e=>{if(e.isTrusted){badge.dataset.action=key;label.textContent="正在结束…";}};
      bar.append(btn);
    }
    root.append(bar);document.body.append(badge);
  }
  const action=badge.dataset.action||"";
  const label=badge.shadowRoot?.querySelector("div>div");
  if(label)label.textContent=action?"正在结束…":(login?"请完成平台登录或验证，之后自动继续。":rows.length?"视频评论研究台 · "+progress+" · 正在读取评论":"正在查找评论区。若未展开，请点视频的评论图标，登录后会自动继续。");
  if(!action&&!login){
    if(!rows.length&&!visible(anchor)&&trigger&&!badge.dataset.attempted){
      const buttons=Array.from(document.querySelectorAll(trigger)).filter(visible);
      if(buttons.length===1&&!buttons[0].closest('form,a,[contenteditable=true]')){
        badge.dataset.attempted="yes";buttons[0].click();
      }
    }
    const node=nodes.at(-1)||anchor;
    if(node){
      let parent=node.parentElement||node.getRootNode()?.host;
      while(parent&&parent!==document.body&&parent!==document.documentElement){
        if(/auto|scroll/.test(getComputedStyle(parent).overflowY)&&parent.scrollHeight>parent.clientHeight+4){
          parent.scrollTop+=Math.max(280,Math.round(parent.clientHeight*.85));break;
        }
        parent=parent.parentElement||parent.getRootNode()?.host;
      }
      if((!parent||parent===document.body||parent===document.documentElement)&&
         ["YouTube","哔哩哔哩","快手"].includes(platform))node.scrollIntoView({block:"center",behavior:"instant"});
    }else if(["YouTube","哔哩哔哩"].includes(platform)&&!badge.dataset.scrolled){
      window.scrollBy(0,Math.max(innerHeight,650));badge.dataset.scrolled="yes";
    }
  }
  return {rows,action,login,title:document.title.slice(0,180)};
}
if(typeof module!=="undefined")module.exports=inspectComments;
