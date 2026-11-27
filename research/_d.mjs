import sharp from 'sharp';
const [dir, roiS, a, ...bs] = process.argv.slice(2); const [x,y,w,h]=roiS.split(',').map(Number);
const ld = async (f) => (await sharp(`${dir}/f${String(f).padStart(4,'0')}.png`).extract({left:x,top:y,width:w,height:h}).grayscale().raw().toBuffer());
const A = await ld(a); for (const b of bs) { const B = await ld(b); let s=0; for (let k=0;k<A.length;k++) s+=Math.abs(A[k]-B[k]); console.log(`${a}->${b}: ${(s/A.length).toFixed(2)}`); }
