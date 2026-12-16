"use strict";
function saveFile(content,type,name){
  const blob=new Blob([content],{type}), a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download=name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
function csvDownload(rows,name){
  const cell=v=>{
    let s=String(v??"");
    if(/^\s*[=+@\-]|^[\r\t\n]|^\d{15,}$/.test(s.normalize("NFKC")))s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  };
  saveFile("\ufeff"+rows.map(row=>row.map(cell).join(",")).join("\r\n"),"text/csv;charset=utf-8",name+".csv");
}
function detailTable(rows){
  return [["平台","视频名称","视频链接","视频ID","评论ID","评论原文","中文译文","译文状态","选题相关性","分类依据","文化维度","理解情况","兴趣表达","适应方式","评论层级","采集时间UTC","识别语种","翻译引擎","待核验原因","模型原始译文"],
    ...rows.map(r=>[r.platform,r.video_title,r.video_url,r.video_id,r.comment_id,r.text,r.zh,r.translation,r.category,r.reason,r.dimensions.join("、"),r.level,r.level?(r.interest?"有":"未见"):"",r.bridge,r.comment_level||"",r.collected_at||"",r.mt_lang||"",r.mt_engine||"",r.zh?"":r.mt_issue||"",r.raw_mt||(r.mt?r.zh:"")])];
}
// Uncompressed ZIP, UTF-8 XML with explicit string cells. No formulas or external relationships.
function archive(files){
  const enc=new TextEncoder(),entries=[],directory=[];
  const table=Array.from({length:256},(_,i)=>{
    for(let j=0;j<8;j++)i=(i>>>1)^(i&1?0xedb88320:0);
    return i;
  });
  function header(n,values){
    const bytes=new Uint8Array(n),view=new DataView(bytes.buffer);
    let i=0;
    for(const [value,length=2] of values){
      if(length===2)view.setUint16(i,value,true);else view.setUint32(i,value,true);
      i+=length;
    }
    return bytes;
  }
  let offset=0,dirLength=0;
  for(const [filename,s] of Object.entries(files)){
    const data=enc.encode(s),name=enc.encode(filename);
    let crc=-1;
    for(const b of data)crc=table[(crc^b)&255]^(crc>>>8);
    const props=[[20],[2048],[0],[0],[33],[~crc,4],[data.length,4],[data.length,4],[name.length],[0]];
    entries.push(header(30,[[0x04034b50,4],...props]),name,data);
    directory.push(header(46,[[0x02014b50,4],[20],...props,[0],[0],[0],[0,4],[offset,4]]),name);
    offset+=30+name.length+data.length;dirLength+=46+name.length;
  }
  const count=directory.length/2;
  return new Blob([...entries,...directory,header(22,[[0x06054b50,4],[0],[0],[count],[count],[dirLength,4],[offset,4],[0]])]);
}
function xlsxDownload(rows,profile){
  const m=metrics(rows),pending=rows.filter(r=>r.category===labels[4]).length;
  const sheets=[
    ["研究概览",[["统计项","结果"],["题目",profile.title],["补充关键词",profile.terms],["版本","浏览器版 2.1 · 规则初筛"],["样本范围","导出时所选的平台与视频，含未译和无效评论"],["总数",m.n],["机器译中",rows.filter(r=>r.zh&&r.mt).length],["外语未译（含原文初筛）",rows.filter(needsChinese).length],["核心评论",m.k],["待译",pending],["受阻评论",m.b],["明确受阻率",ratio(m.b,m.k)],["兴趣评论",m.i],["兴趣表达率",ratio(m.i,m.k)],["受阻且有兴趣",m.both],["统计口径","受阻和兴趣均以核心评论为分母。按评论计数，不能推断独立人数。"],["说明","文化维度可以重复。缺分母显示横线。自动编码需结合原文复核。"]],[23,75]],
    ["文化维度",comparison(rows,false),[22,14,14,14,14,14,14]],
    ["平台对照",comparison(rows,true),[22,14,14,14,14,14,14]],
    ["逐条编码",detailTable(rows),[14,25,28,25,25,48,46,17,15,30,26,18,15,19,14,30,17,20,30,46]],
    ["人工编码",CommentMethods.sheet(),[14,24,22,24,12,46,42,16,12,14,42,21,19,20,20,36,35,12,48,18,28,42]],
    ["编码手册",CommentMethods.book(),[24,85]],
    ["研究记录",[["研究方法","记录"],["当前进度",CommentMethods.description()],["方法文献","Hsieh & Shannon (2005) · doi:10.1177/1049732305276687"],["信度报告","Lombard et al. (2002) · doi:10.1111/j.1468-2958.2002.tb00826.x"]],[22,90]]
  ];
  const xml=x=>String(x??"").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
  const ns="http://schemas.openxmlformats.org/spreadsheetml/2006/main", rel="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const mime="application/vnd.openxmlformats-officedocument.spreadsheetml.";
  const pkg="http://schemas.openxmlformats.org/package/2006/";
  const parts={},types=[],names=[],links=[];
  function part(path,kind,body){
    types.push('<Override PartName="/xl/'+path+'" ContentType="'+mime+kind+'+xml"/>');
    parts["xl/"+path]=body;
  }
  function relationship(target,type,id){
    return '<Relationship Id="rId'+id+'" Type="'+rel+'/'+type+'" Target="'+target+'"/>';
  }
  function relationships(items){return '<Relationships xmlns="'+pkg+'relationships">'+items.join("")+'</Relationships>';}
  parts["_rels/.rels"]=relationships([relationship("xl/workbook.xml","officeDocument",1)]);
  sheets.forEach(([name,table,widths],i)=>{
    const id=i+1,path="worksheets/sheet"+id+".xml";
    names.push('<sheet name="'+name+'" sheetId="'+id+'" r:id="rId'+id+'"/>');
    links.push(relationship(path,"worksheet",id));
    const cols=widths.map((w,c)=>'<col min="'+(c+1)+'" max="'+(c+1)+'" width="'+w+'" customWidth="1"/>').join("");
    const lines=table.map((row,j)=>'<row r="'+(j+1)+'" ht="'+(j===0?28:i===6?130:i===4?88:i===3?55:i===0||i===5?40:24)+'" customHeight="1">'+row.map((s,c)=>{
      const ref=String.fromCharCode(65+c)+(j+1);
      return '<c r="'+ref+'" s="'+(j?0:1)+'" '+(typeof s==="number"?'t="n"><v>'+s+'</v>':'t="inlineStr"><is><t xml:space="preserve">'+xml(s)+'</t></is>')+'</c>';
    }).join("")+'</row>').join("");
    part(path,"worksheet",'<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+cols+'</cols><sheetData>'+lines+'</sheetData></worksheet>');
  });
  part("workbook.xml","sheet.main",'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets>'+names.join("")+'</sheets></workbook>');
  part("styles.xml","styles",'<styleSheet xmlns="'+ns+'"><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF185744"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
  parts["xl/_rels/workbook.xml.rels"]=relationships([...links,relationship("styles.xml","styles",sheets.length+1)]);
  parts["[Content_Types].xml"]='<Types xmlns="'+pkg+'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+types.join("")+'</Types>';
  saveFile(archive(parts),mime+"sheet","评论研究分析.xlsx");
}
