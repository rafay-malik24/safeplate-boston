const fs=require('fs');
const files=fs.readdirSync('raw').filter(f=>!f.startsWith('_')&&f.endsWith('.json'));
const R=files.map(f=>JSON.parse(fs.readFileSync('raw/'+f)));
console.log('sites',R.length);
const cnt=(fn)=>R.filter(fn).length;
const has=(r,n)=>r.stack&&r.stack.checks&&r.stack.checks[n];
const wap=(r,re)=>(r.stack.wapp||[]).some(x=>re.test(x));
console.log('Lenis(any evidence)',cnt(r=>has(r,'Lenis')||wap(r,/^Lenis/)||(r.lenis)));
console.log('Lenis wapp versions',R.map(r=>(r.stack.wapp||[]).find(x=>/^Lenis/.test(x))).filter(Boolean).join(', '));
console.log('GSAP(any)',cnt(r=>has(r,'GSAP')||wap(r,/^GSAP/)),'GSAP+ScrollTrigger global',cnt(r=>has(r,'ScrollTrigger')),'SplitText',cnt(r=>has(r,'SplitText')));
console.log('Three',cnt(r=>has(r,'Three.js')||wap(r,/^Three/)),'webgl ctx',cnt(r=>r.behavior&&r.behavior.webgl&&r.behavior.webgl.value===true));
console.log('Nuxt',cnt(r=>has(r,'Nuxt')||wap(r,/Nuxt/)),'Next',cnt(r=>has(r,'Next.js')||wap(r,/^Next/)),'Webflow',cnt(r=>has(r,'Webflow')),'React',cnt(r=>wap(r,/^React$/)||has(r,'React')),'Vue',cnt(r=>wap(r,/Vue/)));
console.log('Barba/Swup',cnt(r=>has(r,'Barba.js')||has(r,'Swup')),R.filter(r=>has(r,'Barba.js')||has(r,'Swup')).map(r=>r.name+':'+(has(r,'Barba.js')?'Barba('+has(r,'Barba.js')[0]+')':'Swup')).join(', '));
const bv=(r,k)=>r.behavior&&r.behavior[k]&&r.behavior[k].value;
for(const k of ['smoothScroll','scrollLinked','customCursor','pageTransitions','webgl','autoplayVideo','reducedMotion'])console.log(k,JSON.stringify(R.reduce((a,r)=>{const v=String(bv(r,k));a[v]=(a[v]||0)+1;return a},{})));
const px=s=>parseFloat(s);
const h1=R.filter(r=>r.desktop&&r.desktop.h1).map(r=>px(r.desktop.h1.size)).sort((a,b)=>a-b);
console.log('h1 desktop px',h1.join(' '));
const h1m=R.filter(r=>r.mobile&&r.mobile.h1).map(r=>px(r.mobile.h1.size)).sort((a,b)=>a-b);
console.log('h1 mobile px',h1m.join(' '));
const body=R.filter(r=>r.desktop&&r.desktop.body).map(r=>r.desktop.body.size+'/'+r.desktop.body.lh);
console.log('body',body.join(' '));
const lsNeg=R.filter(r=>r.desktop&&r.desktop.h1&&r.desktop.h1.ls!=='normal'&&px(r.desktop.h1.ls)<0).map(r=>(px(r.desktop.h1.ls)/px(r.desktop.h1.size)).toFixed(3));
console.log('h1 tracking em (neg)',lsNeg.join(' '),'of',h1.length);
console.log('uppercase h1',cnt(r=>r.desktop&&r.desktop.h1&&r.desktop.h1.tt==='uppercase'));
console.log('h1 weights',R.filter(r=>r.desktop&&r.desktop.h1).map(r=>r.desktop.h1.wt).join(' '));
console.log('h1 lh ratio',R.filter(r=>r.desktop&&r.desktop.h1&&r.desktop.h1.lh!=='normal').map(r=>(px(r.desktop.h1.lh)/px(r.desktop.h1.size)).toFixed(2)).join(' '));
console.log('maxWidth',R.map(r=>r.desktop&&r.desktop.maxWidth&&r.desktop.maxWidth[0]&&r.desktop.maxWidth[0][0]).filter(Boolean).join(' '));
// dominant bg lightness
const lum=h=>{h=h.replace('#','').slice(0,6);const c=[0,2,4].map(i=>parseInt(h.substr(i,2),16)/255).map(v=>v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2]};
let dark=0,light=0;const rows=[];
for(const r of R){const b=r.desktop&&r.desktop.bgColors&&r.desktop.bgColors[0];if(!b||!/^#/.test(b[0]))continue;const l=lum(b[0]);(l<0.18?dark++:light++);rows.push(r.name.slice(0,14)+':'+b[0]+(l<0.18?'D':'L'))}
console.log('dominant bg dark/light',dark,light);console.log(rows.join(' '));
// easings across sites (top-5 presence)
const ez={},du={};
for(const r of R){if(!r.motion)continue;for(const [k] of (r.motion.easing||[])){ez[k]=(ez[k]||0)+1}for(const [k] of (r.motion.durMs||[])){du[k]=(du[k]||0)+1}}
console.log('ease sites',JSON.stringify(Object.entries(ez).sort((a,b)=>b[1]-a[1]).slice(0,12).map(([k,v])=>[k.slice(0,42),v])));
console.log('dur sites',JSON.stringify(Object.entries(du).sort((a,b)=>b[1]-a[1]).slice(0,12)));
// top dur #1 per site
console.log('top dur per site',R.map(r=>r.motion&&r.motion.durMs&&r.motion.durMs[0]&&r.motion.durMs[0][0]).filter(Boolean).join(' '));
// gsap eases
const ge={};for(const r of R){if(!r.gsap)continue;for(const [k,v] of (r.gsap.ease||[]))ge[k]=(ge[k]||0)+v}
console.log('gsap ease totals',JSON.stringify(ge));
const gd={};for(const r of R){if(!r.gsap)continue;for(const [k,v] of (r.gsap.dur||[]))gd[k]=(gd[k]||0)+v}
console.log('gsap dur totals',JSON.stringify(gd));
const gs={};for(const r of R){if(!r.gsap)continue;for(const [k,v] of (r.gsap.stagger||[]))gs[k]=(gs[k]||0)+v}
console.log('gsap stagger',JSON.stringify(gs));
console.log('lenis opts',R.filter(r=>r.lenis&&r.lenis.instance&&r.lenis.instance.lerp!==undefined).map(r=>r.name+':lerp'+r.lenis.instance.lerp+' wm'+r.lenis.instance.wheelMultiplier).join(' | '));
console.log('mobile hscroll',R.filter(r=>r.mobile&&r.mobile.hScroll).map(r=>r.name).join(', '));
console.log('mobile body sizes',R.filter(r=>r.mobile&&r.mobile.body).map(r=>r.mobile.body.size).join(' '));
console.log('fonts',R.map(r=>r.name.slice(0,12)+':'+((r.desktop&&r.desktop.fontsLoaded)||[]).join('+')).join('\n'));
