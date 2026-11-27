const fs=require('fs');
const f=process.argv.slice(2);
const t=(x)=>x?`${x.font.replace(/"/g,'').slice(0,34)} ${x.size}/${x.lh}/ls ${x.ls}/w${x.wt}${x.tt?'/'+x.tt:''}`:'-';
for(const n of f){
 const r=JSON.parse(fs.readFileSync('raw/'+n+'.json'));
 const d=r.desktop||{},m=r.mobile||{},b=r.behavior||{},mo=r.motion||{};
 console.log('## '+r.name+' | '+r.award+' '+r.year+' | '+r.category+(r.error?' | ERR '+r.error.slice(0,50):''));
 console.log(' wapp:',(r.stack.wapp||[]).join(', '));
 console.log(' chk:',Object.entries(r.stack.checks||{}).map(([k,v])=>k+(v[0]==='likely'?'?':'')+'('+v[1].slice(0,30)+')').join('; '));
 console.log(' h1',t(d.h1||d.largestText),'| h2',t(d.h2),'| body',t(d.body));
 console.log(' mob h1',t(m.h1||m.largestText),'| body',t(m.body),'| hscroll',m.hScroll,'| fonts',(d.fontsLoaded||[]).join(','));
 console.log(' maxW',JSON.stringify(d.maxWidth),'mobMax',JSON.stringify(m.maxWidth));
 console.log(' txt',(d.textColors||[]).map(x=>x[0]).join(' '),'| bg',(d.bgColors||[]).map(x=>x[0]+':'+x[1]).join(' '));
 console.log(' dur',JSON.stringify(mo.durMs),'ease',JSON.stringify(mo.easing),'waapi',mo.waapiCalls,JSON.stringify(mo.waapiDur||''),JSON.stringify(mo.waapiEase||''));
 if(r.gsap)console.log(' gsap',JSON.stringify(r.gsap).slice(0,520));
 if(r.lenis)console.log(' lenis',JSON.stringify(r.lenis));
 console.log(' beh: smooth',b.smoothScroll&&b.smoothScroll.value,JSON.stringify(b.smoothScroll&&b.smoothScroll.evidence||[]).slice(0,160),'| scrollLinked',b.scrollLinked&&b.scrollLinked.value,'idle/after',b.scrollLinked&&b.scrollLinked.idleChanged,b.scrollLinked&&b.scrollLinked.afterScrollChanged,'scrub',b.scrollLinked&&b.scrollLinked.scrub,'cssTL',b.scrollLinked&&b.scrollLinked.cssTimelineEls);
 console.log('      cursor',b.customCursor&&b.customCursor.value,'(fol',b.customCursor&&b.customCursor.followers,'none',b.customCursor&&b.customCursor.cursorNoneEls,')| pgTrans',b.pageTransitions&&b.pageTransitions.value,JSON.stringify(b.pageTransitions&&b.pageTransitions.evidence||[]),'| webgl',b.webgl&&b.webgl.value,b.webgl&&b.webgl.contexts,'| video',b.autoplayVideo&&b.autoplayVideo.value,'| rm',b.reducedMotion&&b.reducedMotion.value,b.reducedMotion&&b.reducedMotion.cssRules,b.reducedMotion&&b.reducedMotion.matchMedia,'| wheel',JSON.stringify(b.wheelListeners),'| scrolledVia',b.scrolledVia);
}
