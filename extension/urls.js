"use strict";
// Validate video detail pages, and permit only known share routes for redirection.
function videoAddress(text) {
  let raw=String(text||"").trim().replaceAll("&amp;","&");
  if(!raw.includes("://")&&/^[\w.-]+\.[a-z]+\/\S+$/i.test(raw))raw="https://"+raw;
  const found=raw.match(/https?:\/\/[^\s<>，。！？、；：《》「」【】（）()\[\]"']+/ig);
  if(!found||found.length!==1)return null;
  let u;
  try {u=new URL(found[0].replace(/[,.!?;]+$/,""));} catch{return null;}
  if(u.username||u.password||u.port||u.href.length>4096)return null;
  const host=u.hostname,path=u.pathname.replace(/\/+$/,""),p=u.searchParams;
  const on=(...domains)=>domains.includes(host);
  const match=re=>path.match(re)?.[1]||"";
  const link=(platform,id,url,input=url)=>({platform,id,url,input});
  const short=platform=>link(platform,"","https://"+host+path+"/");
  if(on("youtube.com","m.youtube.com","www.youtube.com","youtu.be","www.youtu.be")){
    const id=on("youtu.be","www.youtu.be")?path.slice(1):path==="/watch"?p.get("v"):match(/^\/(?:shorts|live|embed|v)\/([\w-]+)$/);
    if(id&&/^[\w-]{11}$/.test(id))return link("YouTube",id,"https://www.youtube.com/watch?v="+id);
  }
  if(on("v.douyin.com")&&/^\/[\w-]{3,100}$/.test(path))return short("抖音");
  if(on("www.douyin.com","douyin.com","www.iesdouyin.com","iesdouyin.com")){
    const id=match(/^\/(?:share\/)?(?:video|slides|note)\/(\d{5,25})$/)||p.get("modal_id");
    if(id&&/^\d{5,25}$/.test(id))return link("抖音",id,"https://www.douyin.com/"+(path.includes("/note/")?"note/":"video/")+id);
  }
  if(on("b23.tv","www.b23.tv","bili2233.cn")&&/^\/[\w-]{3,100}$/.test(path))return short("哔哩哔哩");
  if(on("www.bilibili.com","bilibili.com","m.bilibili.com")){
    const id=match(/^\/video\/(BV[a-zA-Z0-9]{10}|av\d{1,20})$/i);
    if(id)return link("哔哩哔哩",id,"https://www.bilibili.com/video/"+id+"/"+(/^\d{1,4}$/.test(p.get("p")||"")?"?p="+p.get("p"):""));
  }
  if(on("xhslink.com","www.xhslink.com","xhs.cn")&&/^\/(?:[a-zA-Z]\/)?[\w-]{3,100}$/.test(path))return short("小红书");
  if(on("www.xiaohongshu.com","xiaohongshu.com")){
    const id=match(/^\/(?:explore|discovery\/item|user\/profile\/[^/]+|search_result)\/([\w-]{3,100})$/);
    if(id){
      const url="https://www.xiaohongshu.com/explore/"+id,open=new URL(url);
      for(const k of ["xsec_token","xsec_source"])if(p.has(k))open.searchParams.set(k,p.get(k));
      return link("小红书",id,url,open.href);
    }
  }
  if(on("v.kuaishou.com")&&/^\/[\w-]{3,100}$/.test(path))return short("快手");
  if(on("www.kuaishou.com","kuaishou.com")){
    const id=match(/^\/(?:short-video|photo|f|fw\/photo|fw\/long-video)\/([\w-]{3,100})$/);
    if(id)return link("快手",id,"https://www.kuaishou.com/short-video/"+id);
  }
  if(on("vm.tiktok.com","vt.tiktok.com")&&/^\/[\w-]{3,100}$/.test(path))return short("TikTok");
  if(on("www.tiktok.com","tiktok.com")){
    if(/^\/t\/[\w-]{3,100}$/.test(path))return short("TikTok");
    const id=match(/^\/(?:@[\w.-]+\/)?(?:video|photo|v)\/(\d{5,25})(?:\.html)?$/);
    if(id)return link("TikTok",id,"https://www.tiktok.com"+path);
  }
  return null;
}
if(typeof module!=="undefined")module.exports=videoAddress;
