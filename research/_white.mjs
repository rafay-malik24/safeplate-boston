import sharp from 'sharp'; import fs from 'node:fs';
const [dir, from, to, roiS, thr] = process.argv.slice(2); const [x0,y0,w,h]=roiS.split(',').map(Number);
const cap = JSON.parse(fs.readFileSync(dir + '/capture.json','utf8')); const T=[],P=[];
for (let f=+from; f<=+to; f++) { const { data } = await sharp(`${dir}/frames/${cap.frames[f].file}`).grayscale().extract({left:x0,top:y0,width:w,height:h}).raw().toBuffer({resolveWithObject:true});
  // per column: lowest y from the bottom that is still a continuous white run -> white edge height
  const hs=[]; for (let x=0;x<w;x+=8){ let y=h-1; while(y>=0 && data[y*w+x] > +thr) y--; hs.push(h-1-y); }
  hs.sort((a,b)=>a-b); const med=hs[hs.length>>1], p10=hs[Math.floor(hs.length*0.1)], p90=hs[Math.floor(hs.length*0.9)];
  const t=Math.round(cap.frames[f].t*1000); T.push(t); P.push(med); console.log(`${t} median ${med} p10 ${p10} p90 ${p90}`); }
console.log('--t='+T.join(',')+' --p='+P.join(','));
