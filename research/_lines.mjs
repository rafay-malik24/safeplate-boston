import sharp from 'sharp'; import fs from 'node:fs';
const [dir, from, to, thr, ...boxes] = process.argv.slice(2);
const cap = JSON.parse(fs.readFileSync(dir + '/capture.json','utf8'));
const B = boxes.map(b => b.split(',').map(Number)); const rows = B.map(()=>[]); const ts=[];
for (let f=+from; f<=+to; f++) { const { data, info } = await sharp(`${dir}/frames/${cap.frames[f].file}`).grayscale().raw().toBuffer({resolveWithObject:true});
  ts.push(Math.round(cap.frames[f].t*1000));
  B.forEach(([x,y,w,h],k)=>{ let n=0; for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) if (data[j*info.width+i] > +thr) n++; rows[k].push(n); }); }
B.forEach((b,k)=>{ const fin=rows[k][rows[k].length-1]; const p=rows[k].map(v=>v/fin); const c=(q)=>{const i=p.findIndex(v=>v>=q); return i<0?'-':ts[i];}; console.log(`box${k}: t10 ${c(0.1)} t50 ${c(0.5)} t90 ${c(0.9)} | `+ts.map((t,i)=>`${t}:${p[i].toFixed(2)}`).join(' ')); });
