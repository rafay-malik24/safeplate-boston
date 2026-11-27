import sharp from 'sharp'; import fs from 'node:fs';
const [dir, from, to, roiS, mode] = process.argv.slice(2); const [x0,y0,w,h]=roiS.split(',').map(Number);
const cap = JSON.parse(fs.readFileSync(dir + '/capture.json','utf8'));
for (let f=+from; f<=+to; f++) { const { data } = await sharp(`${dir}/frames/${cap.frames[f].file}`).removeAlpha().extract({left:x0,top:y0,width:w,height:h}).raw().toBuffer({resolveWithObject:true});
  let top=-1,bot=-1,left=1e9,right=-1,nR=0,nW=0;
  for (let y=0;y<h;y++){ let rowN=0; for (let x=0;x<w;x++){ const o=(y*w+x)*3, r=data[o],g=data[o+1],b=data[o+2]; const red = r>120 && r-g>60 && r-b>50; const white = r>200&&g>200&&b>200; if (red) {rowN++; nR++; if(x<left)left=x; if(x>right)right=x;} if (white) nW++; } if (rowN>=3){ if(top<0) top=y; bot=y; } }
  const t=Math.round(cap.frames[f].t*1000);
  if (mode==='cover') console.log(`${t} red ${(nR/(w*h)).toFixed(3)} white ${(nW/(w*h)).toFixed(3)}`);
  else console.log(`${t} top ${top<0?'-':top+y0} bottom ${bot<0?'-':bot+y0} height ${top<0?0:bot-top+1} left ${left<1e9?left+x0:'-'} right ${right<0?'-':right+x0}`); }
