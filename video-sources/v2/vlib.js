// timeline + helpers shared by all concept videos
const TL = [];
function at(t, fn){ TL.push([t, fn]); }
function run(){
  TL.sort((a,b)=>a[0]-b[0]);
  for(const [t,fn] of TL) setTimeout(fn, t);
}
function $(s){ return document.querySelector(s); }
function $all(s){ return [...document.querySelectorAll(s)]; }
function typeText(el, text, startT, cps=80){
  for(let i=0;i<text.length;i++) at(startT + i*cps, ()=>{ el.textContent = text.slice(0, i+1); });
}
function countTo(el, target, startT, dur=900, suffix=''){
  const steps = 24;
  for(let i=1;i<=steps;i++){
    setTimeout(()=>{ el.textContent = Math.round(target*i/steps) + suffix; }, startT + (dur/steps)*i);
  }
}
function show(sel, t, ms=350){ at(t, ()=>{ const e=typeof sel==='string'?$(sel):sel; e.style.transition=`opacity ${ms}ms, transform ${ms}ms`; e.style.opacity=1; e.style.transform='none'; }); }
function hide(sel, t, ms=350){ at(t, ()=>{ const e=typeof sel==='string'?$(sel):sel; e.style.transition=`opacity ${ms}ms, transform ${ms}ms`; e.style.opacity=0; }); }
// scene switching with crossfade
function scene(name, t, fade=450){
  at(t, ()=>{
    $all('.scene').forEach(s=>{ s.style.transition=`opacity ${fade}ms`; s.style.opacity = s.dataset.scene===name ? 1 : 0; s.style.zIndex = s.dataset.scene===name ? 5 : 1; });
  });
}
function anno(sel, t, durMs=2600){
  show(sel, t, 260);
  hide(sel, t + durMs, 300);
}
