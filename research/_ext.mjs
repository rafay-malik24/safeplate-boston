import sharp from 'sharp';
import fs from 'node:fs';
const [dir, roiS, from, to] = process.argv.slice(2); const [x0,y0,w,h]=roiS.split(',').map(Number);
const cap = JSON.parse(fs.readFileSync(dir + '/capture.json','utf8'));
const t=[], v=[];
for (let f=+from; f<=+to; f++) { const { data } = await sharp(`${dir}/frames/${cap.frames[f].file}`).removeAlpha().extract({left:x0,top:y0,width:w,height:h}).raw().toBuffer({resolveWithObject:true});
  let xr=-1; for (let x=w-1;x>=0 && xr<0;x--) { let n=0; for (let y=0;y<h;y++){const o=(y*w+x)*3; const r=data[o],g=data[o+1],b=data[o+2]; if (r>100 && b-r>18 && b-g>15) n++;} if (n>=2) xr=x; }
  t.push(Math.round(cap.frames[f].t*1000)); v.push(xr+x0); }
console.log(t.map((x,i)=>`${x}:${v[i]}`).join(' '));
console.log('--t='+t.join(',')+' --p='+v.join(','));
