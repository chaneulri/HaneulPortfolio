(() => {
// Light follows the pointer along the glass edge.
const glassBar = document.querySelector(".navbar");
const still = matchMedia("(prefers-reduced-motion: reduce)");
glassBar.addEventListener("pointermove", event => {
  if (still.matches) return;
  const box = glassBar.getBoundingClientRect();
  glassBar.style.setProperty("--shine", 100 * (event.clientX - box.left) / box.width + "%");
});
glassBar.addEventListener("pointerleave", () => glassBar.style.removeProperty("--shine"));

// The About story alternates between light paper and dark sections.
if (document.body.classList.contains("about")) {
  const paper = [...document.querySelectorAll(".right-now-section,.making-section,.ending")];
  function updateInk() {
    const y = glassBar.offsetHeight / 2;
    glassBar.classList.toggle("paper", paper.some(section => {
      const rect = section.getBoundingClientRect();
      return rect.top <= y && rect.bottom > y;
    }));
  }
  window.addEventListener("scroll", updateInk, {passive:true});
  window.addEventListener("resize", updateInk);
  updateInk();
}
})();

// Keep the native cursor hotspot. Only the short artwork caption follows it.
(() => {
  const fine = matchMedia("(hover:hover) and (pointer:fine) and (forced-colors:none)");
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const note = document.createElement("span");
  note.className = "cursor-note";
  note.setAttribute("aria-hidden","true");
  document.body.append(note);
  let hoverPoint;
  function clear() {
    hoverPoint = null;
    note.classList.remove("visible");
    document.querySelector("video.play-hint")?.classList.remove("play-hint");
  }
  document.addEventListener("pointermove", e => {
    if (!fine.matches || e.pointerType !== "mouse" || e.buttons) return clear();
    const video = e.target.closest("video[controls]");
    if (video) {
      // Leave the native transport controls alone.
      video.classList.toggle("play-hint", video.paused && e.clientY < video.getBoundingClientRect().bottom - 60);
    }
    const link = e.target.closest("a.project-item,a.orbit");
    if (!link || reduced.matches) {
      note.classList.remove("visible");
      return;
    }
    hoverPoint = {link,x:e.clientX,y:e.clientY};
    const label = link.matches(".orbit") ? "That's me!" : "View ↗";
    if (note.textContent !== label) note.textContent = label;
    const x = e.clientX + 24 + note.offsetWidth < innerWidth ? e.clientX + 24 : e.clientX - note.offsetWidth - 10;
    const y = Math.max(5, Math.min(innerHeight - note.offsetHeight - 5, e.clientY + 6));
    note.style.transform = 'translate3d('+x+'px,'+y+'px,0)';
    note.classList.add("visible");
  }, {passive:true});
  for (const video of document.querySelectorAll("video")) {
    video.addEventListener("play",clear);
    video.addEventListener("pointerleave",clear);
  }
  document.documentElement.addEventListener("pointerleave",clear);
  for (const event of ["blur","pointerdown","keydown","pagehide"]) window.addEventListener(event,clear);
  window.addEventListener("scroll", () => {
    if (!hoverPoint || !hoverPoint.link.contains(document.elementFromPoint(hoverPoint.x,hoverPoint.y))) clear();
  }, {passive:true});
  fine.addEventListener("change",clear);
  reduced.addEventListener("change",clear);
})();

(() => {
const header=document.querySelector('.navbar');
const links=header.querySelector('.main-nav');
function underline(link){
  links.style.setProperty('--line-x',link.offsetLeft+'px');
  links.style.setProperty('--line-width',link.offsetWidth+'px');
}
const resetLine=()=>underline(links.querySelector('.active')||links.firstElementChild);
links.querySelectorAll('a').forEach(link=>{
  link.addEventListener('pointerenter',()=>underline(link));
  link.addEventListener('focus',()=>underline(link));
});
links.addEventListener('pointerleave',resetLine);
links.addEventListener('focusout',resetLine);
new ResizeObserver(resetLine).observe(links);
resetLine();
requestAnimationFrame(()=>requestAnimationFrame(()=>links.classList.add('tracking')));

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const returning=performance.getEntriesByType('navigation')[0]?.type==='back_forward';
if (returning || reduced.matches) return;
const motion=[];
function reveal(el,from,duration,delay=0) {
  if(!el)return;
  motion.push(el.animate([from,{opacity:1,translate:'0 0'}],{
    duration,delay,fill:'backwards',easing:'cubic-bezier(.2,.75,.25,1)'
  }));
}
// The homepage hero runs its own longer sequence, except on direct work links.
if(!document.body.classList.contains('landing') || location.hash==='#selected'){
  motion.push(header.animate([{translate:'0 -105%'},{translate:'0 0'}],{duration:920,fill:'backwards',easing:'cubic-bezier(.32,0,.16,1)'}));
  reveal(header.querySelector('.signature'),{opacity:0,translate:'-12px 0'},430,230);
  [...links.children].reverse().forEach((link,i)=>{
    reveal(link,{opacity:0,translate:'0 -4px'},420,245+i*55);
  });
  motion.push(links.animate([{opacity:0,scale:'0 1'},{opacity:1,scale:'1 1'}],{
    pseudoElement:'::after',duration:320,delay:530,fill:'backwards',easing:'ease-out'
  }));
}
// Fade in the destination content without delaying clicks or intercepting navigation.
if(document.referrer){
  const from=new URL(document.referrer);
  if(from.origin===location.origin && /\/(index\.html|me\.html|littlethings\.html)?$/.test(from.pathname)){
    const target=document.querySelector('.about .hero,.things .little-things-page,.landing #selected');
    if(target && (!document.body.classList.contains('landing') || location.hash==='#selected')){
      reveal(target,{opacity:.25,translate:'0 7px'},270);
    }
  }
}
function cancel(){motion.forEach(a=>a.cancel());}
header.addEventListener('focusin',cancel,{once:true});
window.addEventListener('pagehide',cancel,{once:true});
reduced.addEventListener('change',cancel,{once:true});
})();

if (document.body.matches(".portfolio:not(.landing,.about,.things)")) {
  const bar = document.querySelector('.navbar');
  const topButton = document.createElement('button');
  topButton.className = 'reading-top';
  topButton.setAttribute('aria-label','Back to top');
  topButton.innerHTML = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20"><path d="M10 17V3M4 9l6-6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.body.append(topButton);
  const update = () => {
    const range = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty('--read',range > 0 ? Math.max(0,Math.min(1,scrollY/range)) : 0);
    topButton.hidden = scrollY < innerHeight;
  };
  bar.classList.add('reading');
  topButton.onclick = () => {
    bar.querySelector('a').focus({preventScroll:true});
    scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
  };
  addEventListener('scroll',update,{passive:true});
  addEventListener('resize',update);
  new ResizeObserver(update).observe(document.body);
  update();
}
