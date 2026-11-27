import sharp from 'sharp';
const [file, ...pts] = process.argv.slice(2);
const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
for (const p of pts) { const [x, y] = p.split(',').map(Number); let r=0,g=0,b=0,n=0; for (let dy=-1;dy<=1;dy++) for (let dx=-1;dx<=1;dx++){const o=((y+dy)*info.width+(x+dx))*3;r+=data[o];g+=data[o+1];b+=data[o+2];n++;} const h='#'+[r,g,b].map(v=>Math.round(v/n).toString(16).padStart(2,'0')).join('').toUpperCase(); console.log(p, h); }
