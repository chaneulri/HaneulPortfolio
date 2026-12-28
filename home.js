// The shared filter handler toggles visibility first.
document.addEventListener("DOMContentLoaded", () => {
  const returning = performance.getEntriesByType("navigation")[0]?.type === "back_forward";
  const grid = document.querySelector(".collection");
  const buttons = document.querySelectorAll(".filter-btn");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  // Rebuild a filtered grid before native history scroll restoration.
  grid.addEventListener("click", event => {
    if (!event.target.closest("a") || event.ctrlKey || event.metaKey || event.shiftKey) return;
    history.replaceState({...history.state, workY: scrollY, workWidth: innerWidth}, "");
  });
  const position = history.state;
  if (returning && position?.workWidth === innerWidth && Number.isFinite(position.workY)) {
    const controller = new AbortController();
    const cancel = () => controller.abort();
    for (const type of ["wheel","touchstart","keydown","pointerdown"]) {
      window.addEventListener(type, cancel, {signal:controller.signal, passive:true});
    }
    window.addEventListener("pageshow", async event => {
      await document.fonts.ready;
      if (event.persisted || controller.signal.aborted) return;
      // Lazy thumbnails can increase the available scroll range after pageshow.
      const restore = () => {
        if (controller.signal.aborted) return;
        window.scrollTo({top:position.workY, behavior:"instant"});
        if (Math.abs(scrollY - position.workY) < 1) sizes.disconnect();
      };
      const sizes = new ResizeObserver(restore);
      controller.signal.addEventListener("abort", () => sizes.disconnect());
      sizes.observe(document.body);
      requestAnimationFrame(restore);
      setTimeout(() => { restore(); cancel(); }, 300);
    }, {once:true});
  }
  const saved = returning && history.state?.workFilter;
  const selected = [...buttons].find(button => button.dataset.filter === saved);
  if (selected) {
    selected.click();
    grid.classList.toggle("filtered", saved !== "all");
  }
  buttons.forEach(button => {
    button.setAttribute("aria-pressed", button.classList.contains("active"));
    button.addEventListener("click", () => {
      history.replaceState({...history.state, workFilter: button.dataset.filter, workY: null}, "");
      buttons.forEach(other => other.setAttribute("aria-pressed", other === button));
      grid.classList.toggle("filtered", button.dataset.filter !== "all");
      if (!reduced.matches) {
        grid.animate([{opacity: .45, transform: "translateY(6px)"}, {opacity: 1, transform: "none"}], 250);
      }
    });
  });

  if (!returning && "IntersectionObserver" in window && !reduced.matches) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("revealed");
        observer.unobserve(entry.target);
      });
    });
    document.querySelectorAll(".piece,footer").forEach(item => observer.observe(item));
  }
});

const still = matchMedia("(prefers-reduced-motion: reduce)");
// Tilt the orbit toward the pointer while leaving the ink canvas interactive.
const cover = document.querySelector(".cover");
const orbit = cover.querySelector(".orbit");
cover.addEventListener("pointermove", event => {
  if (still.matches || event.pointerType !== "mouse") return;
  const box = cover.getBoundingClientRect();
  orbit.style.rotate = ((event.clientY - box.top) / box.height - .5) * 38 + "deg";
});
cover.addEventListener("pointerleave", () => orbit.style.removeProperty("rotate"));

// Pass a short wave through the live text, then release the filter entirely.
const title = cover.querySelector(".name");
const header = document.querySelector(".navbar");
new IntersectionObserver(([entry]) => {
  header.classList.toggle("show-name", entry.boundingClientRect.bottom <= header.offsetHeight);
}, {rootMargin: "-"+header.offsetHeight+"px 0px 0px"}).observe(title);
const displacement = document.querySelector("#liquid feDisplacementMap");
const waves = document.querySelector("#liquid feOffset");
let frame, lastRipple, phase = 0;
function ripple(now) {
  const age = Math.max(0, now - lastRipple);
  if (age >= 720 || still.matches) {
    title.style.removeProperty("filter");
    frame = 0;
    phase = 0;
    return;
  }
  const amplitude = Math.min(1, (now - phase) / 120) * (1 - age / 720) ** 2;
  waves.setAttribute("dx", 18 * Math.sin((now - phase) / 180));
  displacement.setAttribute("scale", Math.min(22, title.clientHeight * .19) * amplitude);
  frame = requestAnimationFrame(ripple);
}
function stir() {
  if (still.matches) return;
  lastRipple = performance.now();
  if (frame) return;
  phase = lastRipple;
  title.style.filter = "url(#liquid)";
  frame = requestAnimationFrame(ripple);
}
title.addEventListener("pointermove", stir);
title.addEventListener("pointerdown", stir);


// Start at the wink, or immediately for returning visitors.
function enterHomepage() {
  if (still.matches || location.hash || scrollY > 0) return;
  const glide = document.body.classList.contains('landing-glide');
  const motions = [];
  function move(node,frames,duration,delay) {
    const a = node.animate(frames,{duration,delay,fill:'backwards',easing:'cubic-bezier(.2,.75,.25,1)'});
    motions.push(a);
    return a;
  }
  function rise(node,delay,distance=18) {
    move(node,[{opacity:0,translate:'0 '+distance+'px'},{opacity:1,translate:'0 0'}],460,delay);
  }
  const barDelay=glide?180:0;
  motions.push(header.animate([{translate:'0 -105%'},{translate:'0 0'}],{duration:920,delay:barDelay,fill:'backwards',easing:'cubic-bezier(.32,0,.16,1)'}));
  [...header.querySelectorAll('.main-nav a')].reverse().forEach((link,i)=>rise(link,barDelay+245+55*i,-4));
  if(!glide)rise(orbit,270,30);
  // Keep the live type and kerning intact as the wordmark opens.
  motions.push(cover.querySelector('h1').animate([
    {opacity:0, transform:'translateY(-32%) scale(.78,.52)', easing:'cubic-bezier(.32,0,.25,1)'},
    {opacity:1, transform:'translateY(3%) scale(1.025,1.055)', offset:.6, easing:'ease-in-out'},
    {opacity:1, transform:'translateY(-1%) scale(.995,.99)', offset:.83, easing:'ease-out'},
    {opacity:1, transform:'none'}
  ],{duration:680,delay:glide?410:170,fill:'backwards'}));
  move(cover.querySelector('.chat'),[{opacity:0,scale:'.83'},{opacity:1,scale:'1.05',offset:.72},{scale:'1'}],410,790);
  const bar=document.querySelector('.work-bar');
  move(bar,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],650,590);
  rise(bar.querySelector('h2'),750);
  bar.querySelectorAll('button').forEach((button,i)=>rise(button,805+i*55,12));
  const feature=document.querySelector('.spotlight');
  function revealFeature(delay){
    move(feature,[{clipPath:'inset(8% 6% 32% round 26px)',opacity:0,scale:'.965'},
      {clipPath:'inset(0 round 14px)',opacity:1,scale:'1'}],650,delay);
  }
  if(feature.getBoundingClientRect().top<innerHeight)revealFeature(865);
  else {
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){observer.disconnect();if(!still.matches)revealFeature(0);}
    });
    observer.observe(feature);
  }
  if(glide)document.querySelectorAll('.embers i').forEach((el,i)=>{
    const angle=i*2.4;
    move(el,[{translate:'0 0'},{translate:Math.cos(angle)*40+'px '+Math.sin(angle)*40+'px',offset:.35},{translate:'0 0'}],1050,0);
  });
  const cancel=()=>motions.forEach(a=>a.cancel());
  document.addEventListener('focusin',cancel,{once:true});
  still.addEventListener('change',cancel,{once:true});
}
if(document.body.classList.contains('opening')){
  document.addEventListener('hero-enter',enterHomepage,{once:true});
}else if(performance.getEntriesByType('navigation')[0]?.type!=='back_forward'){
  enterHomepage();
}
