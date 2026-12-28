(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const replay = new URLSearchParams(location.search).has('intro');
  if (reduced.matches || location.hash || performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return;
  try {
    if (!replay && sessionStorage.tinySeen) return;
    sessionStorage.tinySeen = 'yes';
  } catch {}

  const body = document.body;
  body.classList.add("opening");
  const events = new AbortController();
  const animations = [];
  const scene = document.createElement('button');
  scene.id = 'hello';
  scene.setAttribute('aria-label','oh, a visitor! quick, act professional. Enter portfolio');
  const options = {signal:events.signal};
  let waiting = true;
  function finish() {
    waiting = false;
    events.abort();
    animations.forEach(a => a.cancel());
    scene.remove();
    body.classList.remove('opening','landing-glide');
    document.querySelectorAll('[data-intro-hidden]').forEach(el => {
      el.inert = false;
      delete el.dataset.introHidden;
    });
  }
  function play(el,frames,duration,delay=0,easing='cubic-bezier(.2,.8,.2,1)') {
    const a = el.animate(frames,{duration,delay,easing,fill:'both'});
    animations.push(a);
    return a;
  }
  setTimeout(finish,8000);
  reduced.addEventListener('change',finish,options);
  window.addEventListener('pagehide',finish,options);
  window.addEventListener('resize',finish,options);
  document.addEventListener('DOMContentLoaded',()=>{
    const orbit = document.querySelector('.cover .orbit');
    const content = document.querySelectorAll('.navbar,.work-page,footer');
    content.forEach(el => {el.inert=true;el.dataset.introHidden='';});
    scene.innerHTML = '<span class="greeting">oh, a visitor!<small>quick, act professional.</small></span><span class="orbit"></span><span class="cue">tap or scroll ↓</span>';
    const face=scene.querySelector('.orbit');
    face.innerHTML=orbit.innerHTML.replaceAll('flare','hello-flare');
    const portrait=face.querySelector('img');
    const eyelid=document.createElement('canvas');
    eyelid.className='eye';
    eyelid.width=771;
    eyelid.height=573;
    portrait.after(eyelid);
    // Map the eye in the original portrait's pixel coordinates. Each column
    // carries its own skin and blush into the gap as the eyelids converge.
    function wink(clock){
      const ctx=eyelid.getContext('2d');
      if(!ctx || !portrait.naturalWidth)return;
      const bounds=[[394,345,355],[403,343,358],[416,337,364],[424,335,371],
        [435,332,372],[450,331,371],[469,332,370],[476,334,360],[494,340,351],[497,341,347]];
      // Use clear skin from the bridge for the inner corner, avoiding
      // the eyebrow. The outer corner retains its original warm blush.
      const skin=document.createElement('canvas');
      skin.width=771;skin.height=573;
      const base=skin.getContext('2d');
      base.drawImage(portrait,366,343,25,12,392,330,105,42);
      for(let y=340;y<373;y++){
        base.globalAlpha=(y-340)/32;
        base.drawImage(portrait,394,373,79,1,394,y,79,1);
        base.drawImage(portrait,473,359,24,1,473,y,24,1);
      }
      let previous=-1;
      function render(){
        const t=clock.currentTime ?? 0;
        if(t>=450 || events.signal.aborted){
          eyelid.style.opacity=0;
          return;
        }
        const phase=Math.max(0,Math.min(1,t/100,(450-t)/120));
        const close=phase*phase*(3-2*phase);
        if(close===previous){requestAnimationFrame(render);return;}
        previous=close;
        ctx.drawImage(portrait,0,0,771,573);
        for(let j=1;j<bounds.length;j++){
          const [left,a,b]=bounds[j-1], [right,c,d]=bounds[j];
          for(let x=left;x<right;x++){
            const mix=(x-left)/(right-left);
            const top=Math.round(a+(c-a)*mix),bottom=Math.round(b+(d-b)*mix);
            const arch=347+13*((x-444)/43)**2;
            const lid=Math.max(top+1,Math.min(bottom-1,arch));
            const upper=Math.round(top+(lid-top-1)*close);
            const lower=Math.round(bottom+(lid-bottom+1)*close);
            ctx.drawImage(skin,x,top,1,bottom-top,x,top,1,bottom-top);
            ctx.globalAlpha=Math.min(1,(1-close)*3);
            ctx.drawImage(portrait,x,top,1,bottom-top,x,upper,1,lower-upper);
            ctx.globalAlpha=1;
          }
        }
        ctx.globalAlpha=close;
        ctx.fillStyle='#160f11';
        ctx.beginPath();
        ctx.moveTo(401,361);
        ctx.bezierCurveTo(425,337,459,336,486,359);
        ctx.bezierCurveTo(455,346,431,346,401,361);
        ctx.fill();
        ctx.globalAlpha=1;
        eyelid.style.opacity=1;
        requestAnimationFrame(render);
      }
      render();
    }
    body.prepend(scene);
    const line=scene.querySelector('small');
    const greeting=line.parentElement, cue=scene.querySelector('.cue');
    play(face,[{translate:'0 44px',opacity:0,rotate:'-9deg'},{translate:'0 0',opacity:1,rotate:'0deg'}],720);
    play(face,[{rotate:'0deg'},{rotate:'7deg'},{rotate:'3deg'}],930,770,'ease-in-out').effect.updateTiming({fill:'forwards'});
    play(greeting,[{opacity:0,translate:'0 -25%'},{opacity:1,translate:'0 -50%'}],560,240);
    const copy=line.textContent;
    line.textContent='';
    for(const [i,ch] of [...copy].entries()){
      const letter=document.createElement('span');
      letter.textContent=ch;
      line.append(letter);
      play(letter,[{opacity:0},{opacity:1}],15,800+i*34);
    }
    play(line,[{opacity:0},{opacity:1}],50,790);
    play(cue,[{opacity:0},{opacity:1}],450,1350);
    function enter(){
      if(!waiting)return;
      waiting=false;
      const dest=orbit.getBoundingClientRect();
      const dx=dest.x+dest.width/2-scene.clientWidth/2;
      const dy=dest.y+dest.height/2-scene.clientHeight/2;
      const size=dest.width/face.offsetWidth;
      const current=getComputedStyle(face);
      const path=[{transform:current.transform,rotate:current.rotate,translate:current.translate,opacity:current.opacity,offset:0,easing:'ease-in-out'}];
      for(let i=8;i<=60;i++){
        const t=i/60,u=Math.max(0,(t-.24)/.76),f=u*u*u*(10-15*u+6*u*u);
        const bounce=Math.sin(Math.PI*Math.min(1,t/.32))**2;
        path.push({offset:t,transform:'translate('+dx*f+'px,'+(dy*f-36*Math.sin(Math.PI*f)+6*bounce)+'px) scale('+(1+(size-1)*f-.035*bounce)+')',rotate:(-4*bounce+5*Math.sin(Math.PI*f))+'deg',translate:'0 0',opacity:1});
      }
      const glide=play(face,path,1250,0,'linear');
      glide.onfinish=finish;
      wink(glide);
      for(const el of [cue,greeting])play(el,[{opacity:getComputedStyle(el).opacity},{opacity:0}],200);
      for(let i=0;i<3;i++){
        const ring=document.createElement('span');ring.className='ring';scene.prepend(ring);
        play(ring,[{scale:'.55',opacity:.85},{scale:'4',opacity:0}],890,i*80);
      }
      for(let i=0;i<13;i++){
        const star=document.createElement('span');star.className='dust';star.textContent='✦';scene.append(star);
        const a=i*2.4,r=face.offsetWidth*(.68+i%5*.14);
        const pos=f=>'translate('+r*Math.cos(a)*f+'px,'+r*Math.sin(a)*f+'px)';
        play(star,[{transform:pos(.29)+' scale(0)'},{transform:pos(.7)+' scale(1)',opacity:1,offset:.36},{transform:pos(1)+' scale(.2)',opacity:0}],650+i*13,i*5);
      }
      play(orbit,[{opacity:0},{opacity:0}],1250);
      body.classList.remove("opening");
      body.classList.add("landing-glide");
      document.dispatchEvent(new Event("hero-enter"));
    }
    scene.onpointermove=e=>{
      if(!waiting||e.pointerType==='touch')return;
      const x=e.clientX/scene.clientWidth-.5,y=e.clientY/scene.clientHeight-.5;
      face.style.transform='translate('+22*x+'px,'+22*y+'px) rotate('+x*16+'deg)';
    };
    scene.onclick=enter;
    window.addEventListener('wheel',enter,options);
    scene.ontouchmove=enter;
    window.addEventListener('keydown',e=>{
      if(e.key==='Escape'||e.key==='Tab')finish();
      else if(['ArrowDown','PageDown','Enter',' '].includes(e.key)){e.preventDefault();enter();}
    },options);
    setTimeout(enter,4900);
  },options);
})();
