import sharp from 'sharp'; import fs from 'node:fs';
// bbox + count of "photo" pixels (saturation > S) or sky-blue pixels inside an ROI, per frame
const [dir, from, to, roiS, mode, S] = process.argv.slice(2); const [x0,y0,w,h]=roiS.split(',').map(Number);
const cap = JSON.parse(fs.readFileSync(dir + '/capture.json','utf8'));
for (let f=+from; f<=+to; f++) { const { data } = await sharp(`${dir}/frames/${cap.frames[f].file}`).removeAlpha().extract({left:x0,top:y0,width:w,height:h}).raw().toBuffer({resolveWithObject:true});
  let n=0,a=1e9,b=-1,c=1e9,d=-1;
  for (let y=0;y<h;y++) for (let x=0;x<w;x++){ const o=(y*w+x)*3, R=data[o],G=data[o+1],B=data[o+2]; const sat=Math.max(R,G,B)-Math.min(R,G,B);
    const ok = mode==='sky' ? (B>150 && B-R>35) : sat > +(S||45); if(ok){n++; if(x<a)a=x; if(x>b)b=x; if(y<c)c=y; if(y>d)d=y;} }
  console.log(`${Math.round(cap.frames[f].t*1000)} n ${n} bbox ${n? [a+x0,c+y0,b+x0,d+y0].join(','):'-'} size ${n? (b-a+1)+'x'+(d-c+1):'-'}`); }
