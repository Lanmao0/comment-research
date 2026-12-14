"use strict";
importScripts("urls.js","probe.js");
const home="https://lanmao0.github.io/comment-research/";
chrome.action.onClicked.addListener(()=>chrome.tabs.create({url:home}));
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const running=new Set();
chrome.runtime.onConnect.addListener(port=>{
  const origin=port.sender?.tab?.id;
  if(port.name!=="collect-v1"||!Number.isInteger(origin)||port.sender.frameId!==0||
    ![home,home+"index.html"].includes((port.sender.url||"").split(/[?#]/)[0])){port.disconnect();return;}
  let busy=false,closed=false,stopped=false;
  const send=msg=>{if(!closed)port.postMessage(msg);};
  port.onDisconnect.addListener(()=>{closed=true;});
  port.onMessage.addListener(async req=>{
    if(req.cmd==="stop"){stopped=true;return;}
    if(req.cmd!=="start"||busy)return;
    if(running.has(origin)){send({type:"error",message:"已有采集任务正在运行。"});return;}
    busy=true;running.add(origin);
    let video,location,source,output;
    const inspect=async(args)=>{
      const [entry]=await chrome.scripting.executeScript({target:{tabId:video.id},func:inspectComments,args:[args]});
      return entry?.result;
    };
    try{
      const target=videoAddress(req.value);
      if(!target)throw Error("请粘贴单个视频详情页链接或带链接的分享文字，不支持主页和搜索页。");
      const limit=[50,200,500].includes(req.limit)?req.limit:200;
      const found=new Map();
      const start=Date.now();
      let title="",idle=0,totalSize=0,reason="",login=false,lastLogin=start;
      const progress=message=>send({type:"progress",message});
      progress("正在打开"+target.platform+"视频…");
      video=await chrome.tabs.create({url:"about:blank",active:true,openerTabId:origin});
      await sleep(300);
      if(!closed&&!stopped)await chrome.tabs.update(video.id,{url:target.input});
      while(!closed&&!stopped&&Date.now()-start<300000){
        await sleep(1350);
        if(closed||stopped)break;
        const tab=await chrome.tabs.get(video.id).catch(()=>null);
        if(!tab){reason="视频页已关闭";break;}
        const next=videoAddress(tab.url);
        if(!next?.id){
          lastLogin=Date.now();
          progress("正在等候视频跳转。若平台要求登录或验证，请在新标签页完成，之后返回该视频。");
          continue;
        }
        if(next.platform!==target.platform||((source?.id||target.id)&&next.id!==(source?.id||target.id))){
          if(found.size){reason="视频已切换，仅保留原视频评论";break;}
          throw Error("页面跳转到了其他视频。请核对视频详情页链接后重试。");
        }
        source=next;location=tab.url;
        let frame;
        try{frame=await inspect({platform:target.platform,url:location,progress:"已读取 "+found.size+" / "+limit+" 条"});}
        catch{if(tab.status==="loading")continue;throw Error("无法在视频页读取评论，请检查浏览器的站点访问权限或扩展是否已启用。");}
        if(!frame||frame.changed)continue;
        if(frame.action==="cancel"){stopped=true;break;}
        if(frame.rows.length&&frame.title)title=frame.title;
        const before=found.size,counts=new Map();
        for(const row of frame.rows){
          const base=JSON.stringify([row.text,row.level]),n=counts.get(base)||0;
          counts.set(base,n+1);
          const key=row.comment_id?"id:"+row.comment_id:"body:"+base+"#"+n;
          if(found.has(key))continue;
          totalSize+=row.text.length;
          if(totalSize>1200000){reason="已达到单批文本上限";break;}
          found.set(key,row);
          if(found.size>=limit){reason="已达到所选条数";break;}
        }
        if(reason||frame.action==="done"){reason=reason||"已手动结束";break;}
        login=!!frame.login;
        idle=found.size===before&&!login?idle+1:0;
        if(login)lastLogin=Date.now();
        progress(login?"请在视频页完成登录或验证，之后自动继续。":
          found.size?"已读取 "+found.size+" 条，正在加载后续评论…":"正在查找评论区。若未展开，请在视频页点击评论图标。");
        if(found.size&&idle>=5){reason="页面没有加载更多评论";break;}
        if(!found.size&&Date.now()-lastLogin>=55000&&!login){reason="未检测到评论";break;}
      }
      if(closed)return;
      if(stopped)throw Error("采集已取消，未保存本次数据。");
      if(!found.size)throw Error((login?"平台仍需登录或验证":reason||"等待超时")+"。未读到可见评论，请确认评论区已展开、视频可访问，再重试。");
      output={type:"result",platform:source.platform,video_id:source.id,video_url:source.url,video_title:title,
        rows:[...found.values()],reason:reason||"本次读取时间已到"};
    }catch(e){output={type:"error",message:e.message||"采集失败，请刷新后重试。"};}
    finally{
      if(video&&location)await inspect({url:location,finish:true}).catch(()=>{});
      if(video&&!closed){
        const current=await chrome.tabs.get(video.id).catch(()=>null);
        if(current?.active)await chrome.tabs.update(origin,{active:true}).catch(()=>{});
      }
      running.delete(origin);
      if(!closed&&output)send(stopped?{type:"error",message:"已取消采集，未保存本次数据。"}:output);
    }
  });
});
