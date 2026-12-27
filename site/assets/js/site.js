/* 奶蛙壁纸 · 落地页交互：动效开关 / 滚动入场 / 3D 倾斜 / 实时预览 / 壁纸墙与大图 / 下载页复制 */
(function(){
  const NV = window.NV = window.NV || {};
  const esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); };
  const $ = function(s, el){ return (el || document).querySelector(s); };
  const $$ = function(s, el){ return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  function syncMotionBtn(){
    const b = document.getElementById('motionBtn'); if(!b) return;
    b.textContent = NV.motion ? '✦ 动效 · 开' : '✧ 动效 · 关';
    b.setAttribute('aria-pressed', String(NV.motion));
  }
  function setMotion(on){
    NV.motion = !!on;
    try { localStorage.setItem('nw_motion', NV.motion ? 'on' : 'off'); } catch(e){}
    document.documentElement.classList.toggle('motion-off', !NV.motion);
    syncMotionBtn();
    window.dispatchEvent(new CustomEvent('nv:motion', {detail: NV.motion}));
    if(NV.motion){ bindTilt(document); revealCheck(); }
  }
  NV.setMotion = setMotion;

  /* 滚动入场 */
  let revealIO = null;
  function revealCheck(){
    $$('.rv:not(.in)').forEach(function(el){
      const r = el.getBoundingClientRect();
      if(r.top < window.innerHeight * 1.04 && r.bottom > 0) el.classList.add('in');
    });
  }
  function initReveal(){
    const els = $$('.rv');
    if(!els.length) return;
    if(!('IntersectionObserver' in window)){
      els.forEach(function(e){ e.classList.add('in'); }); return;
    }
    revealIO = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add('in'); revealIO.unobserve(en.target); } });
    }, {threshold: .06, rootMargin: '0px 0px -4% 0px'});
    els.forEach(function(e){ revealIO.observe(e); });
    window.addEventListener('load', function(){ setTimeout(revealCheck, 1200); setTimeout(function(){ $$('.rv:not(.in)').forEach(function(e){ if(e.getBoundingClientRect().top < window.innerHeight) e.classList.add('in'); }); }, 2600); });
  }

  /* 3D 倾斜（仅桌面指针设备 + 动效开启） */
  function bindTilt(root){
    if(!NV.motion) return;
    if(!window.matchMedia || !window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    $$('[data-tilt]', root).forEach(function(el){
      if(el.dataset.tiltBound === '1') return;
      el.dataset.tiltBound = '1';
      const max = parseFloat(el.dataset.tilt || '4');
      let raf = 0, tx = 0, ty = 0;
      function apply(){ raf = 0; el.style.setProperty('--tx', tx.toFixed(2) + 'deg'); el.style.setProperty('--ty', ty.toFixed(2) + 'deg'); }
      el.addEventListener('pointermove', function(e){
        if(!NV.motion) return;
        const r = el.getBoundingClientRect();
        const nx = ((e.clientX - r.left) / r.width - .5) * 2;
        const ny = ((e.clientY - r.top) / r.height - .5) * 2;
        ty = nx * max; tx = -ny * max;
        el.classList.add('tilting');
        if(!raf) raf = requestAnimationFrame(apply);
      });
      el.addEventListener('pointerleave', function(){
        el.classList.remove('tilting'); el.style.setProperty('--tx', '0deg'); el.style.setProperty('--ty', '0deg');
      });
    });
  }

  /* 浏览器插件在线预览：桌面端滚到附近再加载 iframe，加载完成后淡入覆盖静态截图 */
  function initLiveFrame(){
    const frame = $('.live-frame'); if(!frame) return;
    const iframe = $('iframe[data-src]', frame); if(!iframe) return;
    function load(){
      if(iframe.getAttribute('src') || !window.matchMedia('(min-width: 901px)').matches) return;
      iframe.src = iframe.dataset.src;
      iframe.addEventListener('load', function(){ frame.classList.add('ready'); }, {once:true});
    }
    let near = false;
    if('IntersectionObserver' in window){
      const io = new IntersectionObserver(function(es){ es.forEach(function(en){ near = en.isIntersecting; if(near) load(); }); }, {rootMargin: '360px 0px'});
      io.observe(frame);
      window.addEventListener('resize', function(){ if(near) load(); }, {passive:true});
    } else { near = true; load(); }
  }

  /* 桌面场景任务栏时钟 */
  function initDeskClock(){
    const el = $('.tclock'); if(!el) return;
    const days = ['周日','周一','周二','周三','周四','周五','周六'];
    function upd(){
      const d = new Date();
      const hh = String(d.getHours()).padStart(2,'0'), mm = String(d.getMinutes()).padStart(2,'0');
      el.innerHTML = hh + ':' + mm + '<small>' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + days[d.getDay()] + '</small>';
    }
    upd(); setInterval(upd, 30000);
  }

  /* 复制按钮（下载页 SHA-256） */
  function initCopy(){
    $$('.copy-btn').forEach(function(btn){
      if(btn.dataset.copyBound === '1') return;
      btn.dataset.copyBound = '1';
      btn.addEventListener('click', function(){
        const val = btn.dataset.copy || '';
        const label = btn.dataset.label || '复制';
        function done(){ btn.textContent = '已复制 ✓'; setTimeout(function(){ btn.textContent = label; }, 1700); }
        function fallback(){
          try { const ta = document.createElement('textarea'); ta.value = val; ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done(); } catch(e){}
        }
        try { if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(val).then(done).catch(fallback); } else fallback(); } catch(e){ fallback(); }
      });
    });
  }

  /* 壁纸墙 + 大图灯箱 */
  function initWall(){
    const grid = document.getElementById('wallGrid'); if(!grid) return;
    const filters = document.getElementById('wallFilters');
    const count = document.getElementById('wallCount');
    const lb = document.getElementById('wallLb');
    let data = [], curList = [], curIdx = 0, curCat = 'all';
    let lbLastFocus = null;

    function showLb(i){
      if(!lb || !curList.length) return;
      curIdx = (i + curList.length) % curList.length;
      const x = curList[curIdx];
      const img = $('.lb-img', lb);
      img.src = x.full; img.alt = x.title;
      $('.lb-title', lb).textContent = x.title;
      $('.lb-meta', lb).textContent = x.catName + ' · ' + x.w + ' × ' + x.h + ' · 内置壁纸包';
      $('.lb-idx', lb).textContent = (curIdx + 1) + ' / ' + curList.length;
      const dl = $('#lbDl', lb); if(dl){ dl.href = x.full; dl.setAttribute('download', x.slug + '.webp'); }
      const wasHidden = lb.hidden;
      if(wasHidden) lbLastFocus = document.activeElement;
      lb.hidden = false; document.documentElement.classList.add('nw-lb-open');
      if(wasHidden){ requestAnimationFrame(function(){ const cb = $('[data-lb-close]', lb); if(cb) cb.focus({preventScroll:true}); }); }
    }
    function closeLb(){
      if(!lb) return;
      lb.hidden = true; imgClear(); document.documentElement.classList.remove('nw-lb-open');
      if(lbLastFocus && document.contains(lbLastFocus) && lbLastFocus.focus){ try{ lbLastFocus.focus({preventScroll:true}); }catch(e){} }
      lbLastFocus = null;
    }
    function imgClear(){ const im = lb && $('.lb-img', lb); if(im) im.removeAttribute('src'); }
    if(lb){
      $$('[data-lb-close]', lb).forEach(function(b){ b.addEventListener('click', closeLb); });
      $('.lb-prev', lb).addEventListener('click', function(){ showLb(curIdx - 1); });
      $('.lb-next', lb).addEventListener('click', function(){ showLb(curIdx + 1); });
      lb.addEventListener('click', function(e){ if(e.target === lb) closeLb(); });
      let touchX = null, touchY = null;
      lb.addEventListener('touchstart', function(e){ if(e.touches.length === 1){ touchX = e.touches[0].clientX; touchY = e.touches[0].clientY; } }, {passive:true});
      lb.addEventListener('touchend', function(e){
        if(touchX === null) return;
        const t = e.changedTouches[0] || {clientX: touchX, clientY: touchY};
        const dx = t.clientX - touchX, dy = t.clientY - touchY;
        touchX = null; touchY = null;
        if(Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.35) showLb(curIdx + (dx < 0 ? 1 : -1));
      }, {passive:true});
      document.addEventListener('keydown', function(e){
        if(lb.hidden) return;
        if(e.key === 'Escape'){ closeLb(); }
        else if(e.key === 'ArrowLeft'){ showLb(curIdx - 1); }
        else if(e.key === 'ArrowRight'){ showLb(curIdx + 1); }
        else if(e.key === 'Tab'){
          const focusables = $$('a[href], button:not([disabled])', lb).filter(function(el){ return el.offsetParent !== null; });
          if(!focusables.length) return;
          const first = focusables[0], last = focusables[focusables.length - 1];
          if(!lb.contains(document.activeElement)){ e.preventDefault(); first.focus(); }
          else if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
          else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
        }
      });
    }
    function render(){
      curList = curCat === 'all' ? data.slice() : data.filter(function(x){ return x.cat === curCat; });
      grid.innerHTML = curList.map(function(x, i){
        return '<button type="button" class="wall-card" data-slug="' + esc(x.slug) + '" style="animation-delay:' + Math.min(i * 28, 230) + 'ms" aria-label="查看 ' + esc(x.title) + ' 大图"><img src="' + esc(x.thumb) + '" alt="' + esc(x.title) + '" loading="lazy"><span class="wc-zoom">看大图 ↗</span><span class="wc-meta"><b>' + esc(x.short) + '</b><span>' + esc(x.catName) + '</span></span></button>';
      }).join('');
      if(count) count.textContent = '当前显示 ' + curList.length + ' / 内置完整 205 张';
      $$('.wall-card', grid).forEach(function(b){
        b.addEventListener('click', function(){ const idx = curList.findIndex(function(x){ return x.slug === b.dataset.slug; }); if(idx >= 0) showLb(idx); });
      });
    }
    function renderFilters(){
      if(!filters) return;
      const cats = [['all','全部'],['desktop','桌面横屏'],['vertical','手机竖屏'],['square','方形大图'],['4k','4K 巨幕'],['poses','姿势壁纸']];
      filters.innerHTML = cats.map(function(c){
        const n = c[0] === 'all' ? data.length : data.filter(function(x){ return x.cat === c[0]; }).length;
        return '<button type="button" class="wall-filter' + (c[0] === 'all' ? ' on' : '') + '" data-cat="' + c[0] + '">' + c[1] + '<b>' + n + '</b></button>';
      }).join('');
      $$('button', filters).forEach(function(b){ b.addEventListener('click', function(){ curCat = b.dataset.cat; $$('button', filters).forEach(function(x){ x.classList.toggle('on', x === b); }); render(); }); });
    }
    fetch('assets/wallpapers.json').then(function(r){ if(!r.ok) throw new Error('wallpapers.json ' + r.status); return r.json(); }).then(function(items){
      data = items; renderFilters(); render();
    }).catch(function(err){
      console.error(err);
      grid.innerHTML = '<div style="padding:26px;color:#a79e8d;font-size:13px;grid-column:1/-1">壁纸清单加载失败，请刷新页面重试。</div>';
    });
  }

  /* 移动端顶栏菜单 */
  function initNav(){
    const btn = document.getElementById('navToggle'); if(!btn) return;
    const top = btn.closest('.top'); if(!top) return;
    const navLinks = $$('.nav a', top), firstLink = navLinks[0];
    function closeNav(returnFocus){
      top.classList.remove('nav-open'); btn.setAttribute('aria-expanded', 'false'); btn.textContent = '☰';
      if(returnFocus) btn.focus();
    }
    btn.addEventListener('click', function(e){
      e.stopPropagation();
      const open = top.classList.toggle('nav-open');
      btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? '✕' : '☰';
      if(open && firstLink) firstLink.focus({preventScroll:true});
    });
    navLinks.forEach(function(a){ a.addEventListener('click', function(){ closeNav(false); }); });
    document.addEventListener('click', function(e){ if(top.classList.contains('nav-open') && !e.target.closest('.top')) closeNav(false); });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && top.classList.contains('nav-open')) closeNav(true); });
  }

  /* 桌面场景：点缩略图切换壁纸（仅演示预览） */
  function initDeskSwitch(){
    const box = document.getElementById('dsList'); if(!box) return;
    const bg = document.getElementById('deskBg'), nameEl = document.getElementById('dsName');
    fetch('assets/wallpapers.json').then(function(r){ return r.json(); }).then(function(items){
      const list = items.filter(function(x){ return x.cat === 'desktop'; }); if(!list.length) return;
      box.innerHTML = list.map(function(x, i){
        return '<button type="button" class="ds-btn' + (i === 0 ? ' on' : '') + '" data-slug="' + esc(x.slug) + '" title="' + esc(x.title) + '" aria-label="预览桌面壁纸：' + esc(x.title) + '" aria-pressed="' + (i === 0) + '"><img src="' + esc(x.thumb) + '" alt="" loading="lazy"></button>';
      }).join('');
      let cur = list[0].slug, seq = 0;
      if(nameEl) nameEl.textContent = list[0].short;
      $$('.ds-btn', box).forEach(function(btn){
        btn.addEventListener('click', function(){
          const x = list.find(function(y){ return y.slug === btn.dataset.slug; }); if(!x || x.slug === cur) return;
          cur = x.slug;
          $$('.ds-btn', box).forEach(function(b){ b.classList.toggle('on', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
          if(nameEl) nameEl.textContent = x.short;
          if(!bg) return;
          const my = ++seq;
          bg.style.opacity = '0';
          const tmp = new Image();
          tmp.onload = function(){ setTimeout(function(){ if(my !== seq) return; bg.src = x.full; bg.style.opacity = '1'; }, 170); };
          tmp.onerror = function(){ if(my === seq) bg.style.opacity = '1'; };
          tmp.src = x.full;
        });
      });
    }).catch(function(){});
  }

  function init(){
    document.documentElement.classList.add('js');
    if(!document.getElementById('motionBtn')){
      const b = document.createElement('button');
      b.id = 'motionBtn'; b.type = 'button'; b.className = 'motion-btn'; b.setAttribute('aria-label', '切换全站动效');
      document.body.appendChild(b);
      b.addEventListener('click', function(){ setMotion(!NV.motion); });
    }
    document.documentElement.classList.toggle('motion-off', NV.motion === false);
    syncMotionBtn();
    initNav(); initReveal(); bindTilt(document); initLiveFrame(); initDeskClock(); initDeskSwitch(); initCopy(); initWall();
    document.documentElement.classList.add('nw-ready');
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
