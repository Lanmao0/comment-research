const assert=require("node:assert/strict");
const T=require("../docs/textstudy.js");
const fixtures=[
 {text:"歷史，歷史，科舉",platform:"A",video_id:"1",ground:{label:"F001",items:[{code:"配音"}]}},
 {text:"audio",zh:"音频",platform:"A",video_id:"1"},
 {text:"anyone?",zh:"〔片段〕历史",platform:"A",video_id:"2"},
 {text:"=2+2",platform:"B",video_id:"1"},
 {text:"again AI",platform:"B",video_id:"1"},
 {text:"歷史，歷史，科舉",platform:"A",video_id:"1"}
];
const ref=JSON.stringify(fixtures);
const dict="甲=历史\n乙=科举\n丙=音频 配音\n丁=ai";
const r=T.analyze(fixtures,{dict});
assert.equal(r.docs.length,6);
assert.deepEqual(r.groups.map(g=>g.docs.length),[2,2,1,1]);
assert.equal(r.freq.find(f=>f.word==="历史").tf,4);
assert.equal(r.freq.find(f=>f.word==="历史").docs.length,2);
assert.deepEqual(r.bySource.map(g=>g.docs.length),[3,1,2]);
assert.equal(r.pairs[0].both.length,2);assert.equal(r.pairs[0].union,2);
assert(!T.contains("again","ai"));
assert(T.contains("中国ai剧","ai"));
assert.equal(T.analyze(fixtures,{mode:"raw",dict}).groups[2].docs.length,0);
assert.equal(T.analyze(fixtures,{mode:"all",dict}).groups[0].docs.length,3);
assert(!T.analyze(fixtures,{dict,stops:"歷史"}).freq.some(f=>f.word==="历史"));
assert.equal(T.analyze([]).docs.length,0);
assert.throws(()=>T.parse("bad"));assert.throws(()=>T.parse("X=a\nX=b"));
const files=T.exportFiles(r,"demo",r.docs,"all");
assert(files["05-逐条核对.csv"].includes("'=2+2"));
assert.equal(JSON.stringify(fixtures),ref);
console.log("PASS: original data, dictionary, alternate text, repeated words, source groups, pair counts and export");
const dy=T.analyze([{platform:"抖音",text:"[玫瑰][玫瑰]历史[精选]"}, {platform:"抖音",text:"[鼓掌]"}, {platform:"抖音",text:"[历史]"}]);
assert.deepEqual(dy.freq.map(f=>[f.word,f.tf]),[["历史",2]]);
assert.equal(dy.icons.find(f=>f.word==="[玫瑰]").tf,2);
assert.equal(dy.docs[1].tokens.length,0);
assert.equal(dy.docs[0].original,"[玫瑰][玫瑰]历史[精选]");
