/* Each option carries a primary and secondary affinity, using the profile order below. */
const people = [
 {name:'腾哥', type:'大智若愚', line:'我随口一说，怎么又中了？', style:'装糊涂高手', buddy:1,
  bio:'你往椅背上一靠，说自己没听懂。等大家七嘴八舌补完细节，你笑着点了一个人。狼的脸色变了，你还在问大家玉米甜不甜。',
  tip:'下回猜中先别笑，队友一看你乐，就又把票投给你了。'},
 {name:'胡先煦', type:'大智', line:'等会儿，咱从第一秒开始捋。', style:'人形回放机', buddy:0,
  bio:'别人只记得四个人站起来了，你连谁先挪椅子、谁慢了半拍都记得。全桌吵成一锅粥的时候，大家突然安静下来，等你复盘。',
  tip:'先报名字再讲经过。等你捋到第三条，隔壁可能已经开下一局了。'},
 {name:'冰哥', type:'大愚', line:'狼一会儿再找，锅要糊了！', style:'全桌定心丸', buddy:4,
  bio:'大家都在琢磨谁递了暗号，只有你看出那根苞米还没熟。有人被冤枉急了，你递过去一碗热乎的，连狼都舍不得让你出局。',
  tip:'下次端菜时多瞅一眼，趁你背过身挤眉弄眼的，十有八九有事。'},
 {name:'丞丞', type:'大', line:'场面不够大？那我先站起来。', style:'起哄第一名', buddy:5,
  bio:'别人接头得对暗号，你接个梗就能让两边同时认错人。局面越乱，你笑得越大声。导演都喊结束了，你还能给这局接段番外。',
  tip:'偶尔安静十秒试试，整桌人会因为你突然老实而开始怀疑人生。'},
 {name:'小白', type:'智', line:'这粒玉米，刚才可不在这儿。', style:'细节侦探', buddy:2,
  bio:'你一边说着随便玩玩，一边已经给桌上的玉米粒编好了号。比起当场拆穿谁，你更爱悄悄挪一下证物，看看谁先坐不住。',
  tip:'设计暗号前先确认队友也看得懂，尤其是那根指向老板的箭头。'},
 {name:'楚然和安宇', type:'若愚', line:'我懂了！等会儿，他俩一伙的？', style:'直觉派搭档', buddy:3,
  bio:'有人真诚地看着你，你就愿意把他捞上岸。三分钟后他一翻狼牌，你震惊得比出局的人还真情实感。下局他一眨眼，你又信了。',
  tip:'先别急着帮人排除嫌疑，给第一眼就喜欢的人也留个问号。'},
 {name:'黄sir', type:'大若智', line:'全场听我指挥！走反了也别散。', style:'自信领队', buddy:1,
  bio:'你一拍桌子，好人有了主心骨，狼人也跟着点头。等你一路护送的那位亮出狼牌，大家才发现，这支队伍从出发起就走反了。',
  tip:'下次发车前，先查一下副驾驶的身份牌。'}
];
const scenes = [
 {chapter:'起身认老板', art:7, q:'你是杀手，老板会起身跟你接头。结果一下站起来四个！', options:[
  ['谁先看我，我就认谁。',5,6],
  ['我也站，看看还能带起来几个。',3,0],
  ['先捋一遍，谁起来之前偷瞄了我？',1,4],
  ['假装去添水，绕一圈听听动静。',0,2]]},
 {chapter:'玉米暗号', art:4, q:'小白用玉米粒摆了个箭头，正好指着你。你打算怎么接？', options:[
  ['挪歪一粒，看谁忍不住来摆正。',4,1],
  ['把玉米收碗里，正好够炒个菜。',2,5],
  ['冲他点头，虽然我也没看懂。',5,0],
  ['当场宣布，抓到传暗号的了！',6,3]]},
 {chapter:'点谁谁出局', art:0, q:'腾哥随口点了两个人，两个人都出局了。他现在正看着你……', options:[
  ['先发制人！这局都跟我投腾哥。',6,5],
  ['往旁边挪挪，让他看看我后面那位。',0,4],
  ['把手里的苞米塞给他，先堵住嘴。',2,3],
  ['回想他上两次点名前，谁给他递了眼色。',1,4]]},
 {chapter:'厨房目击者', art:2, q:'楚然边削土豆边盯着小胡，土豆皮全飞你脸上了。你第一句说什么？', options:[
  ['“导演，我算证人还是配菜？”',3,0],
  ['“削了六下，五下都在看他。”',4,1],
  ['“冰哥，咱这土豆还洗吗？”',2,3],
  ['“你俩看啥呢？让我也看看。”',5,2]]},
 {chapter:'全桌审你', art:5, q:'你明明是好人，安宇却说你笑得像狼。全桌都看过来了！', options:[
  ['“你先说，我从哪句话开始笑的？”',1,6],
  ['索性露出八颗牙，“现在像了吧？”',3,2],
  ['“那你坐我这儿，看看对面多好笑。”',0,5],
  ['“好，谁刚才第一个跟着他点头的？”',6,4]]},
 {chapter:'最后一票', art:6, q:'丞丞和小胡互指对方是狼。你这一票定输赢，听谁的？', options:[
  ['丞丞吧，他都快急哭了。',5,2],
  ['丞丞跟了我十分钟，铁好人！',6,0],
  ['都不听，先看他俩各自投过谁。',1,6],
  ['故意拿起丞丞的名牌，看小胡会不会偷笑。',4,0]]},
 {chapter:'认错自己人', art:7, q:'新的一局，你刚淘汰的人一翻牌，竟然是自家老板。怎么办？', options:[
  ['“老板下班了，现在我说了算。”',0,3],
  ['去厨房加个菜，给老板赔个不是。',2,5],
  ['盯着牌看三遍，“可你刚才没理我啊！”',5,1],
  ['立刻改口，说刚才是在试探真老板。',4,6]]},
 {chapter:'路过的阿姨', art:3, q:'丞丞出局后又溜回桌边，说自己是“路过的阿姨”。你怎么接？', options:[
  ['“阿姨，来都来了，帮忙把碗刷了。”',2,0],
  ['“阿姨，您怎么知道这儿少了把椅子？”',4,1],
  ['“妈！你怎么才来接我！”',3,5],
  ['“阿姨请坐。下一局，我来当老板。”',6,3]]}
];
// Balance differences in the number of options associated with each profile.
// Normalize each score by its mean and standard deviation under uniform choices.
const weights = scenes.map(s => s.options.map(([,a,b]) => people.map((_,i) => i===a ? 3 : i===b ? 1 : 0)));
const scale = people.map((_,i) => {
 let mean=0, variance=0;
 for(const row of weights) {
  const values=row.map(v=>v[i]), m=values.reduce((a,b)=>a+b,0)/values.length;
  mean+=m;
  variance+=values.reduce((a,v)=>a+(v-m)**2,0)/values.length;
 }
 return [mean,Math.sqrt(variance)];
});
function assess(answers) {
 const points = scale.map(([mean,sd],i) => (answers.reduce((sum,a,q)=>sum+weights[q][a][i],0)-mean)/sd);
 const id=points.indexOf(Math.max(...points));
 const moments = answers.map((a,q)=>({q, strength:weights[q][a][id]})).sort((a,b)=> b.strength-a.strength);
 const q=moments[0].q;
 return {id, chapter:scenes[q].chapter, highlight:scenes[q].options[answers[q]][0]};
}
if(typeof module!=='undefined') module.exports={people,scenes,assess};
