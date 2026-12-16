"use strict";
const platforms=["抖音","哔哩哔哩","小红书","快手","TikTok","YouTube","其他"];
const platformHosts=[/^(?:.*\.)?(?:douyin|iesdouyin)\.com$/,/^(?:.*\.)?(?:bilibili\.com|b23\.tv)$/,/^(?:.*\.)?(?:xiaohongshu\.com|xhslink\.com|xhs\.cn)$/,/^(?:.*\.)?(?:kuaishou|gifshow)\.com$/,/^(?:.*\.)?tiktok\.com$/,/^(?:.*\.)?(?:youtube\.com|youtu\.be)$/];
const labels=["核心相关","背景相关","与题无关","无效评论","待译"];
const levels=["明确理解","询问含义","明确受阻","因障碍弃看","未表态"];
const dims=[
 ["语言与译介",/字幕|误译|翻译|配音|音译|本地化|译名|subtitles?|translation|dubbed|dubbing|translat/i],
 ["历史与典故",/宋朝|宋代|北宋|南宋|汴京|金人|靖康|历史|典故|朝代|三国|唐代|典籍|古代|马家窑|history|historical|jingkang|dynasty|bianjing/i],
 ["制度与礼俗",/行礼|习俗|礼仪|祭祀|跪拜|磕头|婚俗|节日|除夕|祭祖|弼马温|官职|官阶|品级|科举|春节|官制|ritual|festival|kowtow|customs?|bimawen|official rank/i],
 ["神话与信仰",/悟空|天庭|天宫|西游|猴王|神话|传说|神仙|女娲|嫦娥|信仰|宗教|轮回|道教|佛教|神灵|wukong|monkey king|myth|legend|deity|heavenly/i],
 ["价值与伦理",/儒家|礼教|忠义|孝道|孝顺|忠君|伦理|家国|重男轻女|价值观|confucian|filial piety|loyalty/i],
 ["物质与视觉符号",/汉服|发簪|服饰|古装|文物|青铜|纹样|彩陶|水墨|书法|龙袍|非遗|刺绣|传统建筑|灯笼|器物|hanfu|costume|calligraphy|pottery|embroidery/i],
 ["文化整体与其他",/中国文化|传统文化|中国传统|chinese culture|chinese tradition/i]
];
const defaults={title:"AI 微短剧出海中的文化释义与适应",terms:"弼马温、靖康之变、汴京、悟空、女娲"};
const sample=[
 ["Why is Bimawen such a low rank?","为什么弼马温的官阶这么低？"],
 ["Now I understand why Wukong left heaven.","我终于明白悟空为什么离开天庭了。"],
 ["I love the costumes. I want to learn more about hanfu.","我很喜欢这些服饰，想了解更多汉服知识。"],
 ["The subtitles were confusing so I stopped watching.","因为字幕看不懂，所以我弃剧了。"],
 ["那是天庭里的一个官职，品级很低。"],["Next episode please!","求更新！"],
 ["字幕里的靖康之变是什么意思？"],["我不理解宋朝这个习俗，但我想了解它的来历。"],
 ["The ritual reminds me of our customs.","这个仪式让我想起我们家乡的习俗。"],
 ["宋朝的服饰。"],["这段转场真流畅。"],["👏👏"]
].map(([text,zh],i)=>({text,zh:zh||"",platform:i<6?"YouTube":"抖音",video_title:i<6?"《美猴王》示例":"《持械入宋》示例",video_url:"",video_id:"",comment_id:""}));
function identify(input){
  const match=String(input||"").match(/https?:\/\/[^\s<>"，。、！]+/i);
  if(!match)return {};
  try{
    const u=new URL(match[0]),p=platforms[platformHosts.findIndex(p=>p.test(u.hostname))];
    if(!p||u.username||u.password||u.port)return {};
    const clean=new URL("https://"+u.hostname+u.pathname);
    for(const key of ["v","modal_id","p"])if(/^[\w-]{1,80}$/.test(u.searchParams.get(key)||""))clean.searchParams.set(key,u.searchParams.get(key));
    return {url:clean.href,platform:p};
  }catch{return {};}
}
const srcKey=r=>JSON.stringify([r.platform,r.video_id?"id":r.video_url?"url":"title",r.video_id||r.video_url||r.video_title]);
const srcName=r=>r.platform+" · "+(r.video_title||r.video_id||r.video_url||"未命名视频");
const ratio=(n,d)=>d?(100*n/d).toFixed(1)+"%":"—";
const han=/[\u3400-\u9fff]/;
// Strip links and handles for language identification only. Preserve the original evidence.
function languageText(text){
  return text.normalize("NFKC").replace(/https?:\/\/\S+|@[\p{L}\p{N}_.-]+/giu," ").trim();
}
function needsChinese(r){
  if(r.zh)return false;
  const s=languageText(r.text);
  if(!/\p{L}/u.test(s))return false;
  if(!han.test(s)||/[ぁ-ゖァ-ヺ가-힣ก-๎]/.test(s))return true;
  const rest=s.replace(/[\u3400-\u9fff]/g," ").replace(/\b(?:ai|cg|cgi|vfx|pov|bgm|3d|ip|cn|bilibili|tiktok|youtube|shorts|ok|lol)\b/gi,"");
  return (rest.match(/\p{L}/gu)||[]).length>=3;
}
function translationLabel(r){
  if(r.zh)return r.mt?(r.mt_engine||"机器翻译"):"随附译文";
  if(!/\p{L}/u.test(languageText(r.text)))return "无语言内容";
  return needsChinese(r)?"原文初筛":"中文原文";
}
function classify(r,terms){
  const original=r.text.trim();
  const str=(r.zh||original).normalize("NFKC").trim().toLowerCase();
  const out={...r,level:"",interest:false,bridge:"",dimensions:[],translation:translationLabel(r)};
  const result=(index,reason)=>Object.assign(out,{category:labels[index],reason});
  if(!/\p{L}/u.test(str.replace(/@\S+/g,""))||/^(?:催更|求更新|求更|快更新|下一集|更新|快更|蹲|来了|沙发|打卡|求下集|支持|太棒了|好看|赞|next (?:part|episode)|part ?2|more|update)(?:啊|吧|呢|呀|啦| please| pls)?[^\p{L}]*$/iu.test(str))return result(3,"表情、短回应或单独催更");
  if(!r.zh&&needsChinese(r)&&han.test(str)){out.translation="缺少译文";return result(4,"混合文字待译");}
  if(!han.test(str)&&!terms.some(t=>str.includes(t))&&!/(?:\b(?:the|this|i|is|what|why|of|how|love|can|are|it|please|thank|wow|great|good|amazing)\b|[a-z]{2,} subtitles?)/i.test(str)){
    out.translation="缺少译文";return result(4,"缺少可判定的中英文文本");
  }
  out.dimensions=dims.filter(([,re])=>re.test(str)).map(([k])=>k);
  if(!out.dimensions.length&&terms.some(k=>str.includes(k)))out.dimensions=["文化整体与其他"];
  if(!out.dimensions.length)return /传统|中华|中国|剧集|剧情|跨文化|中国风|短剧|culture|chinese|drama/i.test(str)?result(1,"提到传播背景或剧集"):result(2,"未命中文化对象");
  const understood=/终于(?:明白|懂|理解|看懂)|现在(?:我)?(?:明白|懂|理解)|看懂了|原来如此|明白了|不难理解|不再困惑|now i (?:get|understand)|finally understand/i.test(str);
  const formIssue=/镜头|鏡頭|审美疲劳|審美疲勞|起承转合|起承轉合/.test(str)&&!/字幕|翻译|翻譯|误译|文化差异|文化差異|典故.{0,8}(?:看不懂|无法理解)/.test(str);
  if(formIssue&&/(?:无法理解|無法理解|看不懂|看不下去)/.test(str))return result(1,"同时提及视听形式与理解困难，原因待核");
  const blocked=!understood&&/看不懂|不理解|没看懂|没明白|难以理解|无法理解|不明白|困惑|难以接受|不能接受|无法接受|翻译错|误译|字幕错|confus|(?:don.t|do not|can.t|cannot|didn.t) understand|mistranslat/i.test(str);
  const quit=blocked&&/(?:因为|所以|导致|只好|于是|\bso\b|because).{0,45}(?:弃剧|弃看|看不下去|不看了|stopped watching|gave up)|(?:弃剧|stopped watching).{0,24}(?:因为|because)/i.test(str);
  const ask=/什么意思|是什么|为什么|为何|何意|怎么理解|怎么翻译|求解释|求科普|想知道|意味着什么|what (?:does|is|was)|why (?:is|was|did|do)|can someone explain/i.test(str);
  const interest=!/没兴趣|不感兴趣|不喜欢|不想了解|不想看|not interested|don.t like/.test(str)&&/感兴趣|喜欢|想了解|想进一步|想学|想知道|好奇|想去看|想再看|想看更多|搜了|查了|推荐给|分享给|love|interested in|curious|learn more|want to know/.test(str);
  out.bridge=[[/字幕|翻译|译名|subtitle|translat/,"字幕与翻译"],[/让我想起|很像|类似|我们也|reminds me|similar to/,"文化类比"],[/注释|解说|解释|科普|explan|explained/,"补充解释"],[/本地化|改编|adaptation|localization/,"改编与本地化"]].filter(([re])=>re.test(str)).map(([,label])=>label).join("、");
  if(!(understood||blocked||ask||interest||out.bridge.includes("类比")||/是指|指的是|代表着|象征|源自|品级|寓意|意味着|由于|相当于|其实是|means that|represents|refers to/.test(str)))return result(1,"提及文化对象，缺少明确反应");
  out.level=levels[quit?3:blocked?2:understood?0:ask?1:4];
  out.interest=interest;
  return result(0,out.dimensions.join("、"));
}
function metrics(rows){
  const core=rows.filter(r=>r.category===labels[0]);
  const blocked=core.filter(r=>[levels[2],levels[3]].includes(r.level));
  return {n:rows.length,k:core.length,core,b:blocked.length,i:core.filter(r=>r.interest).length,both:blocked.filter(r=>r.interest).length};
}
function comparison(rows,byPlatform){
  const groups=byPlatform?[...new Set(rows.map(r=>r.platform))]:dims.map(([k])=>k);
  return [[byPlatform?"平台":"文化维度","核心","求释","受阻","受阻率","兴趣","兴趣率"],...groups.map(key=>{
    const {k,b,i,core}=metrics(rows.filter(r=>byPlatform?r.platform===key:r.dimensions.includes(key)));
    return [key,k,core.filter(r=>r.level===levels[1]).length,b,ratio(b,k),i,ratio(i,k)];
  })];
}
function parseDelimited(text,sep){
  const result=[];let row=[],field="",quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"'&&quoted&&text[i+1]==='"'){field+='"';i++;}
    else if(c==='"'&&(quoted||field===""))quoted=!quoted;
    else if(!quoted&&c===sep){row.push(field);field="";}
    else if(!quoted&&(c==="\n"||c==="\r")){
      if(c==="\r"&&text[i+1]==="\n")i++;
      row.push(field);if(row.some(x=>x.trim()))result.push(row);row=[];field="";
    }else field+=c;
  }
  if(quoted)throw Error("文件中有未闭合的引号。");
  if(field||row.length)result.push([...row,field]);
  const head=(result.shift()||[]).map(v=>v.trim());
  return result.map(r=>Object.fromEntries(head.map((k,i)=>[k,r[i]])));
}
function readFileText(content,name){
  const text=content.replace(/^\uFEFF/,"").trim();
  if(/\.json$/i.test(name)||/^[\[{]/.test(text)){
    const data=JSON.parse(text);
    const rows=Array.isArray(data)?data:data.rows||data.comments;
    if(!Array.isArray(rows))throw Error("JSON 需要评论数组或 rows 字段。");
    return rows;
  }
  return parseDelimited(text,/\.tsv$/i.test(name)||text.split(/\r?\n/)[0].includes("\t")?"\t":",");
}
function normalizeRow(raw,base){
  if(typeof raw==="string")raw={text:raw};
  if(!raw||typeof raw!=="object")return null;
  const get=(...keys)=>{
    for(const k of keys)if(Object.hasOwn(raw,k)&&raw[k]!=null&&String(raw[k]).trim())return String(raw[k]).trim();
    return "";
  };
  if(/^(?:true|1|是)$/i.test(get("is_demo","演示数据")))return null;
  const text=get("text","comment","comment_text","textOriginal","评论原文","评论内容","内容","评论","正文");
  if(!text)return null;
  const ref=identify(get("video_url","video","视频链接","视频地址")||base.url);
  const platform=(ref.platform||get("platform","平台","来源平台")||base.platform||"其他").slice(0,40);
  if(platform==="演示")return null;
  const zh=get("zh","provided_zh","中文译文","中文翻译","中文文本","translation_zh");
  const manual=raw.manual&&typeof raw.manual==="object"?Object.fromEntries(Object.entries(raw.manual)
    .filter(([k,v])=>["decision","study","updated","title","coder","memo","quote","object","code","channel","interest","theme","context","negative"].includes(k)&&(typeof v==="string"||k==="negative"&&typeof v==="boolean"))):null;
  return {text,manual,ground:Grounded.clean(raw.ground,text),comment_level:get("comment_level","level","评论层级"),collected_at:get("collected_at","采集时间UTC"),zh:zh===text?"":zh,mt:raw.mt===true||!!get("翻译引擎"),mt_engine:get("mt_engine","翻译引擎").slice(0,40),mt_lang:get("mt_lang","识别语种","识别语言","detected").slice(0,35),raw_mt:get("raw_mt","模型原始译文").slice(0,32000),mt_issue:get("mt_issue","待核验原因").slice(0,80),platform,video_url:ref.url||"",
    video_title:(get("video_title","title","视频标题","视频名称")||base.title||"").slice(0,180),
    video_id:get("video_id","视频ID","视频编号").slice(0,100),comment_id:get("comment_id","评论ID","commentId").slice(0,120)};
}
