import sharp from 'sharp'; import fs from 'node:fs';
// like _lines.mjs but counts pixels brighter than thr AND reports glyph top edge (first row with >= 3 bright px)
const [dir, from, to, thr, ...boxes] = process.argv.slice(2);
const cap = JSON.parse(fs.readFileSync(dir + '/capture.json','utf8'));
const B = boxes.map(b => b.split(',').map(Number));
for (const [k,[x,y,w,h]] of B.entries()) { const out=[];
  for (let f=+from; f<=+to; f++) { const { data, info } = await sharp(`${dir}/frames/${cap.frames[f].file}`).grayscale().raw().toBuffer({resolveWithObject:true});
    let top=-1; for (let j=y;j<y+h && top<0;j++){let n=0; for(let i=x;i<x+w;i++) if (data[j*info.width+i] > +thr) n++; if(n>=3) top=j;}
    out.push(`${Math.round(cap.frames[f].t*1000)}:${top}`); }
  console.log(`box${k}: ${out.join(' ')}`); }
