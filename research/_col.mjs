import sharp from 'sharp';
const [dir, roiS, ...fr] = process.argv.slice(2); const [x,y,w,h]=roiS.split(',').map(Number);
for (const f of fr) { const { data } = await sharp(`${dir}/f${String(f).padStart(4,'0')}.png`).removeAlpha().extract({left:x,top:y,width:w,height:h}).raw().toBuffer({resolveWithObject:true});
 let r=0,g=0,b=0,n=0; for (let k=0;k<data.length;k+=3){const R=data[k],G=data[k+1],B=data[k+2];const mx=Math.max(R,G,B),mn=Math.min(R,G,B); if(mx-mn>70 && mx>120){r+=R;g+=G;b+=B;n++;}}
 console.log(f, n, n? '#'+[r,g,b].map(v=>Math.round(v/n).toString(16).padStart(2,'0')).join('').toUpperCase():'-'); }
