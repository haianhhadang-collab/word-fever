const fs=require("fs");const window={};new Function("window",fs.readFileSync(__dirname+"/../www/boards.js","utf8"))(window);
const B=window.BOARDS;const sz=process.argv[2]||"l";const only=process.argv[3];
for(const s of B.SHAPES){ if(only&&s.id!==only)continue; const b=B.build(s.id,sz);
 const cnt={};for(const row of b.prem)for(const p of row)if(p)cnt[p]=(cnt[p]||0)+1;
 console.log(`\n${s.id} ${b.W}x${b.H} cells=${b.cells} bag=${B.makeBag(b.cells,2,Math.random).length}`,JSON.stringify(cnt));
 for(let r=0;r<b.H;r++){let l="";for(let c=0;c<b.W;c++){ if(b.start[0]===r&&b.start[1]===c){l+="★ ";continue;} const p=b.prem[r][c]; l+= !b.mask[r][c]?"  ": p==="W3"?"T ":p==="W2"?"D ":p==="L3"?"3 ":p==="L2"?"2 ":"· ";} console.log(l);} }
