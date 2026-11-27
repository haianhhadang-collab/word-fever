// Thử luật và máy chơi bằng Node: chơi tự động vài ván giữa các máy, kiểm tra từng nước đều hợp lệ.
const fs=require("fs"),path=require("path");const www=path.join(__dirname,"..","www");
global.window=global;
for(const f of ["boards.js","dict.js","vocab.js","lexicon.js","rules.js","ai.js"]) new Function(fs.readFileSync(path.join(www,f),"utf8"))();
const shapes=process.argv[2]?process.argv[2].split(","):BOARDS.SHAPES.map(s=>s.id); const size=process.argv[3]||"l";
let t0=Date.now(); LEX.trie(); console.log("trie",Date.now()-t0,"ms, nodes",LEX.trie().size);
for(const shape of shapes){
  const st=RULES.newGame({shape,size,lenBonus:true,hints:3},[{name:"A",type:"bot3",color:"#f00"},{name:"B",type:"bot1",color:"#00f"},{name:"C",type:"bot2",color:"#0f0"}]);
  let turns=0,maxMs=0,res=null;
  while(!st.over&&turns<400){
    const p=st.players[st.turn]; const t1=Date.now(); const mv=AI.choose(st,p); maxMs=Math.max(maxMs,Date.now()-t1);
    if(mv){ const an=RULES.analyze(st,mv.tiles); if(!an.ok){console.log("LỖI",shape,mv.word,an.error);process.exit(1);} if(an.total!==mv.score) {console.log("lệch điểm");process.exit(1);} res=RULES.commitPlay(st,mv.tiles,an);}
    else if(st.bag.length>=7) res=RULES.swap(st,AI.swapChoice(p)); else res=RULES.pass(st);
    turns++;
  }
  const filled=st.grid.flat().filter(Boolean).length;
  console.log(shape.padEnd(10),`${st.board.W}x${st.board.H}`,"lượt",turns,"điểm",st.players.map(p=>p.score).join("/"),"ô",filled+"/"+st.board.cells,"túi",st.bag.length,"max",maxMs+"ms","best",st.players.map(p=>p.best&&p.best.word).join(","));
}
