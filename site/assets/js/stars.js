/* 奶蛙宇宙 · 3D 星海：透视星流 + 星尘指针物理 + 偶发流星（受全站「动效」开关控制） */
(function(){
  const NV = window.NV = window.NV || {};
  function motion(){ return NV.motion !== false; }
  let canvas=null, ctx=null, w=0, h=0, dpr=1;
  let stars=[], crosses=[], shooting=[], dust=[], raf=0, last=0, nextShoot=0, started=false, resizeTimer=0, visible=true;
  let ptr={x:-9999,y:-9999,active:false,sx:0,sy:0,tx:0,ty:0};
  function rand(a,b){ return a+Math.random()*(b-a); }
  function setup(){
    canvas=document.getElementById('stars'); if(!canvas) return false;
    w=Math.max(1,window.innerWidth); h=Math.max(1,window.innerHeight);
    dpr=Math.min(window.devicePixelRatio||1,1.5);
    canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
    ctx=canvas.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0);
    // 三层透视星：z 越小越近，慢慢向观众流过来
    const n=Math.min(380, Math.max(140, Math.round(w*h/6000)));
    stars=[];
    for(let i=0;i<n;i++){
      const z=0.08+Math.random()*0.92;
      stars.push({x:rand(-1,1), y:rand(-1,1), z, r:rand(.55,1.7), a:rand(.32,.92), warm:Math.random()<.36, tw:rand(.6,2.6), ph:Math.random()*6.283, v:rand(.014,.038)});
    }
    const cn=Math.max(9,Math.round(w/120)); crosses=[];
    for(let i=0;i<cn;i++) crosses.push({x:rand(0,w), y:rand(0,h), s:rand(3.5,8.5), tw:rand(.5,1.5), ph:Math.random()*6.283, a:rand(.3,.6)});
    dust=[]; const dn=Math.round(w*h/30000);
    for(let i=0;i<dn;i++){
      const bx=rand(0,w), by=rand(0,h);
      dust.push({bx,by,x:bx,y:by,vx:0,vy:0,r:rand(.7,1.6),a:rand(.16,.4),warm:Math.random()<.58,ph:Math.random()*6.283});
    }
    return true;
  }
  function drawStars(T,dt){
    ctx.clearRect(0,0,w,h);
    const cx=w/2, cy=h*0.44, f=Math.min(w,h)*0.95;
    // 指针慢速视差
    ptr.sx += (ptr.tx-ptr.sx)*0.055; ptr.sy += (ptr.ty-ptr.sy)*0.055;
    const parX=ptr.sx*22, parY=ptr.sy*15;
    for(const s of stars){
      if(motion()) s.z -= s.v*dt*0.95;
      if(s.z<=0.065){ s.z=1.0; s.x=rand(-1,1); s.y=rand(-1,1); }
      const depth=1/(s.z+0.16);
      const px=cx + s.x*f*0.62*depth + parX*(0.4+s.z*0.8);
      const py=cy + s.y*f*0.62*depth + parY*(0.4+s.z*0.8);
      if(px<-30||px>w+30||py<-30||py>h+30) continue;
      const size=Math.max(.45, s.r*depth*0.7);
      const a=s.a*(0.52+0.48*Math.sin(T*s.tw+s.ph))*(0.5+s.z*0.55);
      if(a<=0.02) continue;
      // 近星拖尾（速度感）
      if(s.z<0.34){
        const r=Math.hypot(px-cx,py-cy)||1, len=Math.min(30,Math.max(2,size*5.2));
        ctx.strokeStyle=s.warm?`rgba(240,208,150,${(a*0.55).toFixed(3)})`:`rgba(206,218,240,${(a*0.45).toFixed(3)})`;
        ctx.lineWidth=Math.max(.5,size*.7); ctx.lineCap='round';
        ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(px-(px-cx)/r*len, py-(py-cy)/r*len); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(px,py,size,0,6.2832);
      ctx.fillStyle=s.warm?`rgba(240,208,150,${a.toFixed(3)})`:`rgba(206,218,240,${a.toFixed(3)})`; ctx.fill();
      if(size>1.55){
        const gs=size*8;
        const gr=ctx.createRadialGradient(px,py,0,px,py,gs);
        gr.addColorStop(0,`rgba(244,214,150,${(a*.5).toFixed(3)})`); gr.addColorStop(1,'rgba(244,214,150,0)');
        ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(px,py,gs,0,6.2832); ctx.fill();
      }
    }
    for(const c of crosses){
      const a=c.a*(0.45+0.55*Math.sin(T*c.tw+c.ph));
      ctx.strokeStyle=`rgba(244,224,180,${Math.max(0,a).toFixed(3)})`; ctx.lineWidth=0.8;
      ctx.beginPath(); ctx.moveTo(c.x-c.s,c.y); ctx.lineTo(c.x+c.s,c.y); ctx.moveTo(c.x,c.y-c.s); ctx.lineTo(c.x,c.y+c.s); ctx.stroke();
      ctx.beginPath(); ctx.arc(c.x,c.y,1.2,0,6.2832); ctx.fillStyle=`rgba(255,246,224,${Math.max(0,a+0.18).toFixed(3)})`; ctx.fill();
    }
  }
  function drawDust(dt,T){
    for(const d of dust){
      if(motion()){
        if(ptr.active){
          const dx=d.x-ptr.x, dy=d.y-ptr.y, dist=Math.hypot(dx,dy);
          if(dist<160 && dist>0.5){ const f=(1-dist/160); const k=f*f*0.09; d.vx+=dx/dist*k; d.vy+=dy/dist*k; }
        }
        const driftX=Math.cos(T*0.17+d.ph)*0.018, driftY=Math.sin(T*0.13+d.ph)*0.012;
        d.vx+=(d.bx-d.x)*0.00075+driftX; d.vy+=(d.by-d.y)*0.00075+driftY;
        d.vx*=0.935; d.vy*=0.935; d.x+=d.vx*dt*60; d.y+=d.vy*dt*60;
      }
      const tw=0.62+0.38*Math.sin(T*1.1+d.ph);
      ctx.strokeStyle=d.warm?`rgba(244,214,150,${(d.a*tw).toFixed(3)})`:`rgba(196,214,244,${(d.a*tw*0.9).toFixed(3)})`;
      ctx.lineWidth=d.r; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(d.x-d.vx*2.6,d.y-d.vy*2.6); ctx.lineTo(d.x,d.y); ctx.stroke();
    }
  }
  function drawShooting(dt,T){
    if(!nextShoot) nextShoot=T+2.6+Math.random()*4;
    if(T>nextShoot){
      const x=w*(0.2+Math.random()*0.8), y=h*(0.02+Math.random()*0.22);
      const ang=Math.PI*(0.60+Math.random()*0.26), sp=560+Math.random()*420;
      shooting.push({x,y,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp,life:0,max:0.9+Math.random()*0.6});
      nextShoot=T+4.5+Math.random()*5.5;
    }
    for(let i=shooting.length-1;i>=0;i--){
      const sh=shooting[i]; sh.life+=dt;
      if(sh.life>sh.max){shooting.splice(i,1);continue;}
      sh.x+=sh.vx*dt; sh.y+=sh.vy*dt;
      const p=sh.life/sh.max, alpha=Math.sin(p*Math.PI);
      const tx=sh.x-sh.vx*0.16, ty=sh.y-sh.vy*0.16;
      const g=ctx.createLinearGradient(sh.x,sh.y,tx,ty);
      g.addColorStop(0,`rgba(255,242,208,${(0.95*alpha).toFixed(3)})`);
      g.addColorStop(.45,`rgba(240,205,140,${(0.45*alpha).toFixed(3)})`);
      g.addColorStop(1,'rgba(240,205,140,0)');
      ctx.strokeStyle=g; ctx.lineWidth=1.6; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(sh.x,sh.y); ctx.lineTo(tx,ty); ctx.stroke();
      ctx.beginPath(); ctx.arc(sh.x,sh.y,1.7,0,6.2832); ctx.fillStyle=`rgba(255,250,232,${alpha.toFixed(3)})`; ctx.fill();
    }
  }
  function frame(t){
    if(!ctx || !motion()){ raf=0; return; }
    if(document.hidden || !visible){ raf=0; return; }
    if(!last) last=t;
    const dt=Math.min(0.05,(t-last)/1000); last=t; const T=t/1000;
    drawStars(T,dt); drawDust(dt,T); drawShooting(dt,T);
    raf=requestAnimationFrame(frame);
  }
  function drawStatic(){
    if(!ctx) return;
    ctx.clearRect(0,0,w,h);
    for(const s of stars){
      const cx=w/2, cy=h*0.44, f=Math.min(w,h)*0.95, depth=1/(s.z+0.16);
      const px=cx+s.x*f*0.62*depth, py=cy+s.y*f*.62*depth;
      if(px<0||px>w||py<0||py>h) continue;
      ctx.beginPath(); ctx.arc(px,py,Math.max(.5,s.r*depth*.6),0,6.2832);
      ctx.fillStyle=s.warm?'rgba(240,208,150,.5)':'rgba(206,218,240,.45)'; ctx.fill();
    }
    for(const c of crosses){
      ctx.strokeStyle='rgba(244,224,180,.35)'; ctx.lineWidth=.8;
      ctx.beginPath(); ctx.moveTo(c.x-c.s,c.y); ctx.lineTo(c.x+c.s,c.y); ctx.moveTo(c.x,c.y-c.s); ctx.lineTo(c.x,c.y+c.s); ctx.stroke();
    }
  }
  function start(){
    if(!setup()) return;
    if(!started){
      window.addEventListener('pointermove',function(e){ if(!canvas) return; const r=canvas.getBoundingClientRect(); ptr.x=e.clientX-r.left; ptr.y=e.clientY-r.top; ptr.active=true; ptr.tx=((e.clientX/innerWidth)-.5)*2; ptr.ty=((e.clientY/innerHeight)-.5)*2; },{passive:true});
      window.addEventListener('pointerdown',function(e){ if(!canvas) return; const r=canvas.getBoundingClientRect(); ptr.x=e.clientX-r.left; ptr.y=e.clientY-r.top; ptr.active=true; },{passive:true});
      document.addEventListener('pointerleave',function(){ ptr.active=false; });
      window.addEventListener('blur',function(){ ptr.active=false; });
      document.addEventListener('visibilitychange',function(){ if(!document.hidden && visible && motion() && ctx && !raf){ last=0; raf=requestAnimationFrame(frame); } });
      window.addEventListener('nv:motion',function(){ if(!ctx) return; if(NV.motion===false){ cancelAnimationFrame(raf); raf=0; drawStatic(); } else if(visible && !document.hidden){ cancelAnimationFrame(raf); last=0; raf=requestAnimationFrame(frame); } });
      if(typeof IntersectionObserver!=='undefined'){
        new IntersectionObserver(function(es){ es.forEach(function(e){ visible=e.isIntersecting; if(visible && motion() && !raf && ctx && !document.hidden){ last=0; raf=requestAnimationFrame(frame); } }); },{threshold:0.01}).observe(canvas);
      }
      started=true;
    }
    cancelAnimationFrame(raf); raf=0; last=0;
    if(!motion() || document.hidden || !visible){ drawStatic(); return; }
    raf=requestAnimationFrame(frame);
  }
  NV.drawStars=function(){ if(!canvas){ start(); return; } if(!ctx) start(); else if(!motion()){ cancelAnimationFrame(raf); raf=0; drawStatic(); } else if(!raf){ last=0; raf=requestAnimationFrame(frame); } };
  window.addEventListener('load',start);
  window.addEventListener('resize',function(){ clearTimeout(resizeTimer); resizeTimer=setTimeout(start,180); });
})();