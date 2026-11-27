import sharp from 'sharp';
const [file, roiS, lumS] = process.argv.slice(2); const [x0,y0,w,h]=roiS.split(',').map(Number); const LUM=Number(lumS||120);
const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const pts=[]; for (let y=y0;y<y0+h;y++) for (let x=x0;x<x0+w;x++){const o=(y*info.width+x)*3;const r=data[o],g=data[o+1],b=data[o+2];const l=0.3*r+0.59*g+0.11*b;const s=Math.max(r,g,b)-Math.min(r,g,b); const C=process.env.C?process.env.C.split(",").map(Number):null; const d=C?Math.hypot(x-C[0],y-C[1]):80; if(l>LUM && (s>50 || l>170) && d>C?.[2] && d<C?.[3]) pts.push([x,y]); else if(!C && l>LUM && (s>50 || l>170)) pts.push([x,y]);}
// Kasa circle fit
let sx=0,sy=0,sxx=0,syy=0,sxy=0,sxz=0,syz=0,sz=0,n=pts.length;
for(const [x,y] of pts){const z=x*x+y*y;sx+=x;sy+=y;sxx+=x*x;syy+=y*y;sxy+=x*y;sxz+=x*z;syz+=y*z;sz+=z;}
const A=[[sxx,sxy,sx],[sxy,syy,sy],[sx,sy,n]],B=[sxz,syz,sz];
const det=(M)=>M[0][0]*(M[1][1]*M[2][2]-M[1][2]*M[2][1])-M[0][1]*(M[1][0]*M[2][2]-M[1][2]*M[2][0])+M[0][2]*(M[1][0]*M[2][1]-M[1][1]*M[2][0]);
const D=det(A); const sol=[0,1,2].map(i=>{const M=A.map((r,ri)=>r.map((v,ci)=>ci===i?B[ri]:v));return det(M)/D;});
const cx=sol[0]/2, cy=sol[1]/2, r=Math.sqrt(sol[2]+cx*cx+cy*cy);
console.log(`n=${n} center=(${cx.toFixed(1)},${cy.toFixed(1)}) r=${r.toFixed(1)}`);
