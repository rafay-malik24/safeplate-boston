import sharp from 'sharp';
const [dir, cx, cy, R, a, ...bs] = process.argv.slice(2).map((v,i)=> i? Number(v): v);
const S = 2*R; const ld = (f) => sharp(`${dir}/f${String(f).padStart(4,'0')}.png`).extract({left:cx-R,top:cy-R,width:S,height:S}).grayscale();
const B0 = await ld(a).raw().toBuffer();
const base = await ld(a).png().toBuffer();
for (const b of bs) { const T = await ld(b).raw().toBuffer(); let best=[0,1e9];
  for (let th=-20; th<=20; th+=0.5) { const r = await sharp(base).rotate(th,{background:'#fff'}).toBuffer({resolveWithObject:true}); const m = r.info; const off = Math.floor((m.width - S)/2); const C = await sharp(r.data).extract({left:off,top:off,width:S,height:S}).grayscale().raw().toBuffer();
    let s=0,n=0; for (let y=0;y<S;y++) for (let x=0;x<S;x++){ const dx=x-R,dy=y-R, d=Math.hypot(dx,dy); if (d< R*0.72 || d>R*0.98) continue; s+=Math.abs(C[y*S+x]-T[y*S+x]); n++; } s/=n; if (s<best[1]) best=[th,s]; }
  console.log(`frame ${a}->${b}: best rotation ${best[0]} deg (err ${best[1].toFixed(2)})`); }
