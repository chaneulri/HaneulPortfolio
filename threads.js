// Damped height field. A translucent reflection layer keeps the page palette visible.
(() => {
  const canvas = document.querySelector('#threads');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const disabled = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const page = document.querySelector('.work-page');
  let w, h, cell, front, back, image, raf, last, accumulator, touched;
  let pointer, previousScroll = scrollY, lastDrop = performance.now();

  function drop(x, y, radius, power) {
    if (disabled.matches || document.hidden) return;
    x /= cell;
    y /= cell;
    const r = radius / cell;
    for (let j = Math.max(1, Math.floor(y-r)); j <= Math.min(h-2,y+r); j++) {
      for (let i = Math.max(1, Math.floor(x-r)); i <= Math.min(w-2,x+r); i++) {
        const d = Math.max(0,1-((i-x)**2+(j-y)**2)/(r*r));
        front[j*w+i] += power*d*d*d;
      }
    }
    touched = performance.now();
    if (!raf) {
      last = touched;
      accumulator = 0;
      raf = requestAnimationFrame(draw);
    }
  }

  function resize() {
    cancelAnimationFrame(raf);
    raf = 0;
    pointer = null;
    if (disabled.matches) return;
    cell = Math.max(2, Math.sqrt(innerWidth*innerHeight/180000));
    w = canvas.width = Math.ceil(innerWidth/cell);
    h = canvas.height = Math.ceil(innerHeight/cell);
    front = new Float32Array(w*h);
    back = new Float32Array(w*h);
    image = ctx.createImageData(w,h);
    drop(innerWidth*.58,innerHeight*.4,32,2.6);
  }

  function step() {
    for (let j=1;j<h-1;j++) {
      for (let i=j*w+1,end=i+w-2;i<end;i++) {
        const laplace = front[i-1]+front[i+1]+front[i-w]+front[i+w]-4*front[i];
        back[i] = front[i]+.982*(front[i]-back[i])+.46*laplace;
      }
    }
    [front,back] = [back,front];
  }

  function draw(now) {
    raf = 0;
    if (disabled.matches || now-touched > 3100) {
      ctx.clearRect(0,0,w,h);
      return;
    }
    accumulator += Math.min(50,now-last)*.26/cell;
    last = now;
    while (accumulator >= 1) {
      step();
      accumulator--;
    }
    const pixels = image.data;
    const fade = Math.min(1,(3100-now+touched)/700);
    for (let i=w+1;i<front.length-w-1;i++) {
      const dx = front[i+1]-front[i-1], dy = front[i+w]-front[i-w];
      const tilt = (dx*.55+dy*.83)*2.25;
      const glint = tilt/Math.sqrt(1+tilt*tilt);
      const shine = Math.max(0,glint)**4;
      const k = 4*i;
      pixels[k] = glint>0 ? 210+45*shine : 6;
      pixels[k+1] = glint>0 ? 68+160*shine : 1;
      pixels[k+2] = glint>0 ? 121+120*shine : 14;
      pixels[k+3] = fade*(Math.abs(glint)*64+shine*107);
    }
    ctx.putImageData(image,0,0);
    raf = requestAnimationFrame(draw);
  }

  page.addEventListener('pointermove', e => {
    const x=e.clientX,y=e.clientY;
    const distance=pointer ? Math.hypot(x-pointer.x,y-pointer.y) : 0;
    if (pointer && distance<7) return;
    const steps=Math.min(6,Math.ceil(distance/13));
    if (distance<160) {
      for (let i=1;i<steps;i++) {
        drop(pointer.x+(x-pointer.x)*i/steps,pointer.y+(y-pointer.y)*i/steps,21,.32);
      }
    }
    drop(x,y,19,.55);
    pointer={x,y};
  },{passive:true});
  page.addEventListener('pointerleave',()=>{pointer=null});
  page.addEventListener('pointerdown',e=>{
    drop(e.clientX,e.clientY,29,3.6);
    // A second, smaller disturbance produces the trailing ring.
    setTimeout(()=>drop(e.clientX,e.clientY,21,-1.8),145);
  },{passive:true});
  window.addEventListener('scroll',()=>{
    if (Math.abs(scrollY-previousScroll)<105) return;
    const now=performance.now();
    const speed=Math.min(2, Math.abs(scrollY-previousScroll)/Math.max(16,now-lastDrop));
    lastDrop=now; previousScroll=scrollY;
    drop(innerWidth*(.5+.43*Math.sin(scrollY*.004)),innerHeight*.61,23+speed*4,.75+speed*.35);
  },{passive:true});
  window.addEventListener('resize',resize);
  disabled.addEventListener('change',resize);
  resize();
})();

// Negative delays distribute the sparks across the viewport on first paint.
(() => {
  const layer = document.createElement('div');
  layer.className = 'embers';
  layer.setAttribute('aria-hidden','true');
  const palette = ['#ff89b8','#ffb994','#ffd8b6','#ff7598'];
  for (let i=0;i<76;i++) {
    const spark = document.createElement('i');
    const star = i%6 === 0;
    spark.className = star ? 'star' : i%3 === 1 ? 'coal' : '';
    const duration = 8 + Math.random()*13;
    const lane = (i*.618034 + .035)%1;
    spark.style.left = lane*100 + '%';
    spark.style.color = palette[i%palette.length];
    spark.style.setProperty('--size',(star ? 9+Math.random()*9 : 1.5+Math.random()*2)+'px');
    spark.style.setProperty('--duration',duration+'s');
    spark.style.setProperty('--offset',-duration*((i*.413+.23)%1)+'s');
    spark.style.setProperty('--sway',(Math.random()-.5)*100+'px');
    spark.style.setProperty('--beat',(.75+Math.random()*1.8)+'s');
    layer.append(spark);
  }
  document.querySelector('#threads').after(layer);
})();
