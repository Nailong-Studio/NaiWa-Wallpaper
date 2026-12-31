// 奶蛙壁纸 · 新标签页主逻辑

const $ = s => document.querySelector(s);

const DEFAULT_SETTINGS = { source: 'naiwa', naiwaCat: 'all', customUrl: '', autoSwitch: 0, engine: 'baidu' };
const ENGINES = {
  baidu: 'https://www.baidu.com/s?wd=',
  bing: 'https://www.bing.com/search?q=',
  google: 'https://www.google.com/search?q='
};

let settings = { ...DEFAULT_SETTINGS };
let current = null;   // 当前展示的壁纸 { source, url?, thumb?, css?, title, copyright, date?, updatedAt }
let favs = [];        // 收藏列表
let picsumCache = null;
let naiwaCache = null;

const absUrl = p => new URL(p, location.href).href;
const cssUrl = src => 'url("' + String(src).replace(/[\r\n\f]/g, '').replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '")';

/* ---------------- 启动 ---------------- */

async function init() {
  settings = { ...DEFAULT_SETTINGS, ...((await store.get('nw:settings').catch(() => null)) || {}) };
  current = await store.get('nw:current').catch(() => null);
  favs = (await store.get('nw:favs').catch(() => null)) || [];

  renderClock();
  setInterval(renderClock, 1000);
  const verEl = document.getElementById('ver');
  try { if (verEl && chrome.runtime && chrome.runtime.getManifest) verEl.textContent = chrome.runtime.getManifest().version; } catch (e) {}
  bindEvents();
  renderSettingsUI();
  renderFavGrid();

  if (current) {
    queueApply(() => applyCurrent(current, true)); // 先瞬间铺上缓存壁纸，再在后台刷新
  } else if (settings.source === 'naiwa') {
    // 内置壁纸随扩展打包，读本地清单即可，不必先闪一帧「离线渐变」再换图。
    // 清单读不到时才退到渐变兜底。
    naiwaCache = await fetchNaiwaList();
    syncCategoryCounts();
    if (!naiwaCache.length) pickGradient();
  } else {
    pickGradient(); // 网络壁纸加载前先铺一层渐变，避免一片空白
  }
  await refresh(false);
  setInterval(maybeAutoSwitch, 30000);
}

function maybeAutoSwitch() {
  if (document.hidden || !settings.autoSwitch || !current) return;
  if (Date.now() - (current.updatedAt || 0) < settings.autoSwitch * 60000) return;
  refresh(false);
}

// 分类下拉的数量从实际清单计算，避免清单精简后静态文案再次漂移
function syncCategoryCounts() {
  if (!Array.isArray(naiwaCache) || !naiwaCache.length) return;
  const counts = { all: naiwaCache.length };
  naiwaCache.forEach(it => { counts[it.category] = (counts[it.category] || 0) + 1; });
  const names = { all: '奶蛙全部', desktop: '桌面横屏', vertical: '手机竖屏', square: '方形大图', '4k': '4K 巨幕' };
  document.querySelectorAll('#naiwa-cat option').forEach(opt => {
    const cat = opt.dataset.cat || opt.value;
    if (counts[cat] != null) opt.textContent = `${names[cat] || cat} · ${counts[cat]} 张`;
  });
}

/* ---------------- 背景应用（串行队列，防止交叉错位） ---------------- */

const bgEls = [$('#bg-a'), $('#bg-b')];
let bgFront = 0;

let applyChain = Promise.resolve();
function queueApply(fn) {
  applyChain = applyChain.then(fn).catch(e => console.warn('apply failed:', e));
  return applyChain;
}

function swapBg(back, front, instant) {
  if (instant) {
    back.style.transition = 'none';
    back.classList.add('show');
    front.classList.remove('show');
    requestAnimationFrame(() => { back.style.transition = ''; });
    return;
  }
  back.classList.add('show');
  front.classList.remove('show');
}

// 应用一张壁纸：有缩略图时先模糊垫底（渐进加载），原图就绪后再变清晰。
// 返回 Promise，队列据此串行化；原图异步补全，不阻塞用户连续点「换一张」。
let applySeq = 0;
function applyCurrent(item, instant = false) {
  return new Promise(resolve => {
    if (!item) return resolve();
    const seq = ++applySeq;
    const back = bgEls[1 - bgFront];
    const front = bgEls[bgFront];
    const paint = (el, src, preview) => {
      el.classList.toggle('grad', !!item.css);
      el.classList.toggle('preview', !!preview);
      el.style.setProperty('--img', item.css || cssUrl(src));
    };
    let settled = false;
    const finish = () => {
      if (settled) return resolve();
      settled = true;
      swapBg(back, front, instant);
      bgFront = 1 - bgFront;

      const credit = item.title ? (item.copyright ? `${item.title} · ${item.copyright}` : item.title) : '';
      $('#credit').textContent = credit;
      updateFavButton();
      resolve();
    };

    if (item.css) {
      paint(back, '', false); finish(); return;
    }
    if (!item.url) { finish(); return; }
    const hasPreview = !!(item.thumb && item.thumb !== item.url);
    if (hasPreview) {
      // 先用缩略图完成首屏切换：模糊但立即出图，不空白
      paint(back, item.thumb, true);
      finish();
      const full = new Image();
      full.onload = () => {
        if (seq !== applySeq) return;
        paint(back, item.url, false);
      };
      full.onerror = () => {
        if (seq !== applySeq) return;
        // 内置壁纸原图异常时保留模糊缩略图，不退回渐变；网络图源按旧逻辑兜底
        if (!instant && item.source !== 'gradient' && item.source !== 'naiwa') {
          current = pickGradientItem();
          saveAndApply();
        }
      };
      full.src = item.url;
      return;
    }
    const img = new Image();
    let done = false;
    const onReady = () => {
      if (done) return;
      done = true;
      if (seq !== applySeq) return resolve();
      paint(back, item.url, false); finish();
    };
    img.onload = onReady;
    img.onerror = () => {
      if (done) return;
      done = true;
      if (seq !== applySeq) return resolve();
      // 原图失败也先切过去（旧行为），再按来源决定是否退到渐变
      paint(back, item.url, false); finish();
      if (!instant && item.source !== 'gradient') {
        current = pickGradientItem();
        saveAndApply();
      }
    };
    img.src = item.url;
    setTimeout(() => { if (!img.complete && !done) onReady(); }, 8000);
  });
}

// 重新应用当前壁纸（不写存储）
function reapply() {
  return queueApply(() => applyCurrent(current));
}

// 写存储并应用
function saveAndApply() {
  if (!current) return reapply();
  const snapshot = current;
  return queueApply(async () => {
    try { await store.set({ 'nw:current': snapshot }); }
    catch (e) { toast('保存失败：存储空间不足，本次仅临时生效'); }
    await applyCurrent(snapshot);
  });
}

/* ---------------- 壁纸调度 ---------------- */

let refreshTicket = 0;
async function refresh(force = false) {
  const ticket = ++refreshTicket;
  const nextBtn = $('#btn-next');
  nextBtn.classList.add('spinning');
  try {
    await refreshInner(force);
  } finally {
    if (ticket === refreshTicket) nextBtn.classList.remove('spinning');
  }
}

async function refreshInner(force = false) {
  const elapsed = settings.autoSwitch > 0 &&
    (!current || Date.now() - (current.updatedAt || 0) > settings.autoSwitch * 60000);

  if (settings.source === 'custom') {
    if (!/^https?:\/\//i.test(settings.customUrl)) {
      if (!force) toast('请先在设置里填写以 http(s):// 开头的图片链接');
      if (!current) pickGradient();
      return;
    }
    if (!force && !elapsed && current && current.source === 'custom' && current.url === settings.customUrl) {
      return reapply();
    }
    current = { source: 'custom', url: settings.customUrl, thumb: settings.customUrl, title: '自定义壁纸', copyright: '', updatedAt: Date.now() };
    return saveAndApply();
  }

  if (settings.source === 'local') {
    if (current) reapply();
    else pickGradient();
    return;
  }

  if (settings.source === 'naiwa') {
    if (!naiwaCache) naiwaCache = await fetchNaiwaList();
    syncCategoryCounts();
    if (!naiwaCache.length) {
      if (current) return reapply();
      return pickGradient();
    }
    if (!force && !elapsed && current && current.source === 'naiwa') {
      return reapply();
    }
    const urlOf = it => absUrl(it.file);
    const cat = settings.naiwaCat || 'all';
    let catPool = cat === 'all' ? naiwaCache : naiwaCache.filter(it => it.category === cat);
    if (!catPool.length) catPool = naiwaCache;
    const pool = catPool.filter(it => !current || current.url !== urlOf(it));
    const chosen = pool[Math.floor(Math.random() * pool.length)] || catPool[0];
    const CAT_LABELS = { desktop: '桌面横屏', vertical: '手机竖屏', square: '方形大图', '4k': '4K 巨幕' };
    const catLabel = CAT_LABELS[chosen.category] || '全部素材';
    current = {
      source: 'naiwa',
      url: urlOf(chosen),
      thumb: absUrl(chosen.thumb),
      title: chosen.title,
      copyright: '奶蛙素材 · 本地 ' + catLabel,
      category: chosen.category,
      updatedAt: Date.now()
    };
    saveAndApply();
    // 预热另一张，换一张时即刻显示
    const other = catPool.find(it => urlOf(it) !== current.url);
    if (other) { const img = new Image(); img.src = urlOf(other); }
    return;
  }

  if (settings.source === 'random') {
    if (!force && !elapsed && current && current.source === 'random') {
      return reapply();
    }
    return pickRandom('随机美图', force);
  }

  // bing
  const list = await fetchBingList();
  if (!list.length) {
    // Bing 不可用时退到随机美图；连 picsum 也不通就保留现有壁纸（pickRandom 内处理）
    return pickRandom('随机美图', force);
  }
  const needSwitch = force || elapsed || !current ||
    current.source !== 'bing' ||
    (current.date && current.date !== list[0].date);
  if (!needSwitch) return reapply();

  let idx = 0;
  if (current && current.source === 'bing' && Number.isInteger(current.index) && (force || elapsed)) {
    idx = (current.index + 1) % list.length;
  }
  current = { ...list[idx], source: 'bing', index: idx, updatedAt: Date.now() };
  saveAndApply();

  // 预加载下一张，切换更顺滑
  const next = list[(idx + 1) % list.length];
  if (next) { const img = new Image(); img.src = next.url; }
}

async function pickRandom(label, force = false) {
  if (!picsumCache) picsumCache = await fetchPicsumList();
  if (!picsumCache.length) {
    // 网络不通：有壁纸就保留，没有就铺渐变；用户主动点“换一张”时给出提示
    if (current) {
      if (force) toast('网络似乎不太顺畅，稍后再试');
      return reapply();
    }
    return pickGradient();
  }
  const urlOf = p => `https://picsum.photos/id/${p.id}/1920/1080`;
  const pool = picsumCache.filter(p => !current || current.url !== urlOf(p));
  const chosen = pool[Math.floor(Math.random() * pool.length)] || picsumCache[0];
  current = {
    source: 'random',
    url: urlOf(chosen),
    thumb: `https://picsum.photos/id/${chosen.id}/420/262`,
    title: label,
    copyright: `Photo by ${chosen.author} / Picsum`,
    updatedAt: Date.now()
  };
  saveAndApply();
}

function pickGradient() {
  current = pickGradientItem();
  saveAndApply();
}

function pickGradientItem() {
  const g = GRADIENTS[Math.floor(Math.random() * GRADIENTS.length)];
  return { source: 'gradient', title: g.name, copyright: '离线渐变壁纸', css: g.css, updatedAt: Date.now() };
}

/* ---------------- 时钟 ---------------- */

function renderClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const hhEl = $('#hh');
  const mmEl = $('#mm');
  if (hhEl.textContent !== hh) hhEl.textContent = hh;
  if (mmEl.textContent !== mm) {
    mmEl.textContent = mm;
    mmEl.classList.remove('tick');
    void mmEl.offsetWidth; // 重启动画
    mmEl.classList.add('tick');
  }

  const week = ['日', '一', '二', '三', '四', '五', '六'][now.getDay()];
  $('#date').textContent = `${now.getMonth() + 1}月${now.getDate()}日 星期${week}`;

  const h = now.getHours();
  const greet =
    h >= 5 && h < 11 ? '早上好' :
    h >= 11 && h < 13 ? '中午好' :
    h >= 13 && h < 18 ? '下午好' :
    h >= 18 && h < 23 ? '晚上好' : '夜深了';
  $('#greet').textContent = greet;
}

/* ---------------- 收藏 ---------------- */

function isFaved() {
  return current && favs.some(f => f.url === current.url);
}

function updateFavButton() {
  $('#btn-fav').classList.toggle('faved', isFaved());
}

async function toggleFav() {
  if (!current || current.source === 'gradient') return toast('当前壁纸不支持收藏');
  const favBtn = $('#btn-fav');
  favBtn.classList.remove('pop');
  void favBtn.offsetWidth;
  favBtn.classList.add('pop');
  if (isFaved()) {
    favs = favs.filter(f => f.url !== current.url);
    toast('已取消收藏');
  } else {
    favs.unshift({
      url: current.url, thumb: current.thumb, title: current.title,
      copyright: current.copyright, date: new Date().toISOString().slice(0, 10)
    });
    toast('已收藏 ♥');
  }
  try { await store.set({ 'nw:favs': favs }); }
  catch (e) { toast('收藏保存失败：存储空间不足'); }
  updateFavButton();
  renderFavGrid();
}

function renderFavGrid() {
  const grid = $('#fav-grid');
  grid.innerHTML = '';
  $('#fav-empty').style.display = favs.length ? 'none' : 'block';
  favs.forEach(f => {
    const item = document.createElement('div');
    item.className = 'fav-item';
    const img = document.createElement('img');
    img.src = f.thumb || f.url;
    img.loading = 'lazy';
    img.onerror = () => { item.remove(); };
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'fav-open';
    open.title = `应用收藏：${f.title || '壁纸'}`;
    open.setAttribute('aria-label', `应用收藏壁纸：${f.title || '壁纸'}`);
    open.appendChild(img);
    open.addEventListener('click', () => {
      current = { source: 'faved', url: f.url, thumb: f.thumb, title: f.title, copyright: f.copyright, updatedAt: Date.now() };
      saveAndApply();
      closePanel();
    });
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'fav-del';
    del.textContent = '×';
    del.title = '移除';
    del.setAttribute('aria-label', `移除收藏：${f.title || '壁纸'}`);
    del.addEventListener('click', async e => {
      e.stopPropagation();
      favs = favs.filter(x => x.url !== f.url);
      try { await store.set({ 'nw:favs': favs }); }
      catch (err) { toast('收藏保存失败：存储空间不足'); }
      updateFavButton();
      renderFavGrid();
    });
    item.append(open, del);
    grid.appendChild(item);
  });
}

/* ---------------- 下载 ---------------- */

async function downloadWallpaper() {
  if (!current || current.css) return toast('当前壁纸不支持下载');
  try {
    const res = await fetch(current.url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    const mime = (blob.type || res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const mimeExt = { 'image/webp': 'webp', 'image/png': 'png', 'image/gif': 'gif', 'image/avif': 'avif', 'image/svg+xml': 'svg' }[mime];
    let urlExt = '';
    try { urlExt = (new URL(current.url, location.href).pathname.match(/\.(png|jpe?g|webp|gif|avif)$/i) || [])[1] || ''; } catch (e) {}
    const ext = mimeExt || (urlExt ? urlExt.toLowerCase().replace('jpeg', 'jpg') : 'jpg');
    const name = `奶蛙壁纸_${(current.title || 'wallpaper').replace(/[\\/:*?"<>|]/g, '')}_${new Date().toISOString().slice(0, 10)}.${ext}`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('已开始下载');
  } catch (e) {
    window.open(current.url, '_blank'); // 兜底：新窗口打开让用户手动保存
  }
}

/* ---------------- 设置面板 ---------------- */

let panelReturnFocus = null;
function openPanel() {
  const panel = $('#panel');
  if (panel.classList.contains('open')) return;
  panelReturnFocus = document.activeElement;
  panel.classList.add('open');
  panel.removeAttribute('inert');
  panel.setAttribute('aria-hidden', 'false');
  $('#btn-settings').setAttribute('aria-expanded', 'true');
  const close = $('#btn-close');
  if (close) close.focus({ preventScroll: true });
}
function closePanel() {
  const panel = $('#panel');
  if (!panel.classList.contains('open')) return;
  panel.classList.remove('open');
  panel.setAttribute('inert', '');
  panel.setAttribute('aria-hidden', 'true');
  $('#btn-settings').setAttribute('aria-expanded', 'false');
  const back = panelReturnFocus && document.contains(panelReturnFocus) ? panelReturnFocus : $('#btn-settings');
  panelReturnFocus = null;
  try { back.focus({ preventScroll: true }); } catch (e) {}
}

function renderSettingsUI() {
  document.querySelectorAll('input[name="source"]').forEach(r => { r.checked = r.value === settings.source; });
  $('#custom-url').value = settings.customUrl;
  $('#naiwa-cat').value = settings.naiwaCat || 'all';
  updateSourceExtra();
  $('#auto-switch').value = String(settings.autoSwitch);
  $('#engine').value = settings.engine;
}

function updateSourceExtra() {
  $('#custom-extra').classList.toggle('open', settings.source === 'custom');
  $('#naiwa-extra').classList.toggle('open', settings.source === 'naiwa');
}

function bindSettingsEvents() {
  document.querySelectorAll('input[name="source"]').forEach(r => {
    r.addEventListener('change', async () => {
      settings.source = r.value;
      updateSourceExtra();
      await saveSettings();
      refresh(true);
    });
  });

  $('#custom-url').addEventListener('change', async () => {
    settings.customUrl = $('#custom-url').value.trim();
    await saveSettings();
    if (settings.source === 'custom') refresh(true);
  });

  $('#naiwa-cat').addEventListener('change', async () => {
    settings.naiwaCat = $('#naiwa-cat').value;
    await saveSettings();
    await refresh(true);
    toast(settings.naiwaCat === 'all' ? '已切换为全部奶蛙素材' : '已切换奶蛙素材分类');
  });

  $('#auto-switch').addEventListener('change', async () => {
    settings.autoSwitch = Number($('#auto-switch').value);
    await saveSettings();
    toast('已保存自动切换设置');
  });

  $('#btn-upload').addEventListener('click', () => $('#file-input').click());
  $('#file-input').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      current = { source: 'local', url: reader.result, title: '本地图片', copyright: file.name, updatedAt: Date.now() };
      settings.source = 'local';
      document.querySelectorAll('input[name="source"]').forEach(r => { r.checked = false; });
      updateSourceExtra();
      await saveSettings();
      saveAndApply();
      toast('已应用本地图片');
      closePanel();
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  });

  $('#btn-reset').addEventListener('click', async () => {
    settings = { ...DEFAULT_SETTINGS };
    await saveSettings();
    renderSettingsUI();
    toast('已恢复默认设置');
    refresh(true);
  });
}

async function saveSettings() {
  try { await store.set({ 'nw:settings': settings }); return true; }
  catch (e) { toast('设置保存失败：存储空间不足'); return false; }
}

/* ---------------- 其它交互 ---------------- */

function bindEvents() {
  $('#search-form').addEventListener('submit', e => {
    e.preventDefault();
    const q = $('#q').value.trim();
    if (!q) return;
    location.href = ENGINES[settings.engine] + encodeURIComponent(q);
  });
  $('#engine').addEventListener('change', async () => {
    settings.engine = $('#engine').value;
    await saveSettings();
  });

  $('#btn-next').addEventListener('click', () => refresh(true));
  $('#btn-fav').addEventListener('click', toggleFav);
  $('#btn-download').addEventListener('click', downloadWallpaper);
  $('#btn-settings').addEventListener('click', () => {
    $('#panel').classList.contains('open') ? closePanel() : openPanel();
  });
  $('#btn-close').addEventListener('click', closePanel);
  bindSettingsEvents();

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if ($('#panel').classList.contains('open')) closePanel();
      return;
    }
    if ($('#panel').classList.contains('open')) return;
    const target = e.target;
    const interactive = target && target.closest && target.closest('button, a, input, select, textarea, summary, [contenteditable="true"]');
    if (interactive || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space') { e.preventDefault(); refresh(true); }
    else if (e.key.toLowerCase() === 'f') toggleFav();
    else if (e.key.toLowerCase() === 'd') downloadWallpaper();
    else if (e.key.toLowerCase() === 's') openPanel();
  });

  // 双击空白处换一张（避开面板、搜索框和底栏）
  document.addEventListener('dblclick', e => {
    if (e.target.closest('.panel, .search, .actions, .credit, button, input, select')) return;
    refresh(true);
  });
}

let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

init().catch(e => console.error('init failed:', e));
