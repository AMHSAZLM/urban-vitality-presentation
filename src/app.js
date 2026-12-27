function sizeStage(){
  const scale=Math.min(innerWidth/1600,innerHeight/900);
  stage.style.transform='translate(-50%,-50%) scale('+scale+')';
}
addEventListener('resize',sizeStage);
sizeStage();

const deckFont=getComputedStyle(document.body).fontFamily;
const PRE_COUNT = 10;
const pages=[...slides.querySelectorAll(':scope > .slide')];
const rendered=new Set();
if(pages.length!==PRE_COUNT+titles.length || titles.some((_,i)=>pages[PRE_COUNT+i].id!=='s'+i)) throw Error('页序不符');
function tocPart(title,list,offset){
  return '<h3>'+title+'</h3><div class="toc-grid">'+list.map((s,k)=>{
    const i=offset+k, no=String(i+1).padStart(2,'0');
    return `<button class="toc-item" data-slide="${i}"><span class="tnum">${no}${offset?' · P'+String(k+1).padStart(2,'0'):''}</span><span>${esc(s)}</span></button>`;
  }).join('')+'</div>';
}
$('tocGrid').innerHTML=tocPart('第一部分 · 问题引入与研究框架（01–10）',pages.slice(0,PRE_COUNT).map(p=>p.querySelector('h1').textContent),0)+
  tocPart('第二部分 · 实证研究与空间机制（11–27｜P01–P17）',titles,PRE_COUNT);
const links=[...$('tocGrid').querySelectorAll('.toc-item')];
function go(i){
  i=Math.max(0,Math.min(pages.length-1,i));
  closeZoom();intro.close();$('toc').classList.remove('open');$('brandModal').classList.remove('open');
  state.slide=i;
  pages.forEach((p,n)=>{
    p.classList.toggle('active',i===n);
    links[n].classList.toggle('cur',i===n);
    if(i===n)links[n].setAttribute('aria-current','page');else links[n].removeAttribute('aria-current');
  });
  $('pageNum').textContent=(i+1)+' / '+pages.length;
  $('prevBtn').disabled=!i;
  $('nextBtn').disabled=i===pages.length-1;
  $('progress').style.width=((i+1)/pages.length*100)+'%';
  if(location.hash!=='#'+(i+1)) history.replaceState(null,'','#'+(i+1));
  if(i>=PRE_COUNT) renderStudy(i - PRE_COUNT);
}
function route(){go(/^#(?:[1-9]|1\d|2[0-7])$/.test(location.hash)?Number(location.hash.slice(1))-1:0)}
window.addEventListener('hashchange',route);
$('prevBtn').onclick=()=>go(state.slide-1);
$('nextBtn').onclick=()=>go(state.slide+1);
$('fullBtn').onclick=async()=>{
  try{if(document.fullscreenElement) await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{$('fullBtn').title='无法切换全屏，可用 F11'}
};
document.addEventListener('fullscreenchange',()=>{$('fullBtn').textContent=document.fullscreenElement?'退出':'全屏';sizeStage()});
$('tocBtn').onclick=()=>{$('toc').classList.add('open');links[state.slide].focus({preventScroll:true})};
$('closeToc').onclick=()=>{$('toc').classList.remove('open');$('tocBtn').focus({preventScroll:true})};
$('toc').onclick=e=>{if(e.target===$('toc'))$('closeToc').click()};
$('tocGrid').onclick=e=>{const b=e.target.closest('[data-slide]');if(b)go(+b.dataset.slide)};
function setFoot(i,text){
  const el=$('foot'+i);
  if(el) el.textContent=text;
}

// 前置模块：只在 10 个静态 section 中查找组件；与正文共享导航，不共享索引。
const intro = (()=>{
  const zoom=document.getElementById('photoZoom');
  const $=(q,root=document)=>root.querySelector(q);
  const all=(q,root)=>root ? [...root.querySelectorAll(q)] : pages.slice(0,PRE_COUNT).flatMap(p=>[...p.querySelectorAll(q)]);
  const images = JSON.parse($('#images').textContent);
  all('[data-photo]').forEach(img => { img.src = images[img.dataset.photo]; });
  $('#images').remove();
  let modal=null, restoreFocus=null;
  function show(el) {
    if (modal) close();
    restoreFocus = document.activeElement;
    modal = el;
    el.hidden = false;
    $('.close', el).focus({preventScroll:true});
  }
  function close() {
    if (!modal) return;
    modal.hidden = true;
    modal = null;
    restoreFocus?.focus({preventScroll:true});
  }
  $('.close',zoom).onclick=close;
  zoom.onclick=e=>{if(e.target===zoom || e.target.matches('.zoom-canvas')) close()};
  // 灯箱只借用已解码的内联原图；双案例允许来回切换。
  function enlarge(img) {
    const box = img.closest('.photo,.case'), pair = box.classList.contains('case');
    const large = $('img',zoom), other = $('.other',zoom);
    large.src = img.src;
    large.alt = img.alt;
    $('#photoTitle').textContent = img.alt + (box.classList.contains('tile') ? '　/　' + $('.pre-tag',box).textContent : '');
    $('p',zoom).textContent = pair ? all('.dx span',box).slice(1).map(s => s.textContent).join(' ') : ($('p',box)?.innerText || '').replace(/\n/g,' · ');
    $('p',zoom).hidden = !$('p',zoom).textContent;
    if (box.closest('.costs')) {
      $('p',zoom).textContent += '。更新投入大、周期长，动工前需要先辨别问题在街区、建筑还是场内经营。';
    }
    other.hidden = !pair;
    if (pair) {
      const alt = all('img',box).find(x => x !== img);
      other.textContent = alt === $('img',box) ? '查看改造前' : '查看改造后';
      other.onclick = () => enlarge(alt);
    }
    if (modal !== zoom) show(zoom);
  }
  all('.photo').forEach(b => b.onclick = () => enlarge($('img',b)));
  function segmented(selector, apply) {
    const buttons = all(selector + ' button');
    function select(i) {
      buttons.forEach((b,j) => {b.classList.toggle('active',i===j);b.setAttribute('aria-pressed',String(i===j))});
      apply(i);
    }
    buttons.forEach((b,i) => b.onclick = () => select(i));
    return select;
  }
  const blinds = all('.blind');
  blinds.forEach(b => b.dataset.default = b.textContent);
  segmented('.toggle', i => {
    $('.scene').classList.toggle('problem',!!i);
    blinds.forEach(b => b.textContent = i ? b.dataset.alt : b.dataset.default);
  });
  let group = 0;
  const filter = segmented('.filters', i => {
    group = i;
    $('.wall').classList.toggle('filtered',i !== 0);
    all('.tile').forEach(t => t.hidden = i !== 0 && Number(t.dataset.group) !== i);
  });
  // 整张相片都能拖动。仅在没有拖动时打开灯箱，触摸与鼠标共用逻辑。
  const comparisons = all('.case').map(card => {
    const area = $('.compare',card), thumb = $('.thumb',area);
    const photos = all('img',area), presets = all('[data-val]',card);
    let position, drag = null, moved = false;
    function set(v) {
      position = Math.max(0,Math.min(100,Math.round(v)));
      area.style.setProperty('--split',position+'%');
      thumb.setAttribute('aria-valuenow',position);
      thumb.setAttribute('aria-valuetext',`改造前 ${position}%，改造后 ${100-position}%`);
      $('.pre-tag:not(.after)',area).hidden = position < 33;
      $('.after',area).hidden = position > 64;
      presets.forEach(b => b.setAttribute('aria-pressed',String(Number(b.dataset.val) === position)));
    }
    function percent(e) {
      const r = area.getBoundingClientRect();
      return (e.clientX - r.left) / r.width * 100;
    }
    area.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      drag = {id:e.pointerId,x:e.clientX,y:e.clientY,handle:e.target === thumb};
      moved = false;
      area.setPointerCapture(e.pointerId);
    };
    area.onpointermove = e => {
      if (drag?.id !== e.pointerId) return;
      if (Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4) moved = true;
      if (moved) set(percent(e));
    };
    area.onpointerup = e => {
      if (drag?.id !== e.pointerId) return;
      if (moved) set(percent(e));
      else if (!drag.handle) enlarge(photos[percent(e)<position ? 0 : 1]);
      drag = null;
    };
    area.onpointercancel = area.onlostpointercapture = () => { drag = null; };
    thumb.onkeydown = e => {
      const keys = {ArrowLeft:position-2,ArrowRight:position+2,ArrowUp:position+2,ArrowDown:position-2,PageUp:position+10,PageDown:position-10,Home:0,End:100};
      if (Object.hasOwn(keys,e.key)) { e.preventDefault(); set(keys[e.key]); }
    };
    presets.forEach(b => b.onclick = () => set(Number(b.dataset.val)));
    $('.expand',card).onclick = () => enlarge(photos[position >= 50 ? 0 : 1]);
    set(52);
    return {set, get:() => position};
  });
  // 五栏与六段是多对多关系；悬停临时预览，再次点击或 Esc 解除锁定。
  const steps = all('.step'), rail = all('.rail button'), targets = [...steps,...rail];
  const guide = $('#guide span'), overview = guide.textContent;
  let locked = null;
  function highlight(target) {
    const linked = new Set(target ? [target] : []);
    for (const b of rail) {
      const stages = b.dataset.stages.split(' ').map(n => steps[Number(n)-1]);
      if (b === target) stages.forEach(s => linked.add(s));
      if (stages.includes(target)) linked.add(b);
    }
    for (const b of targets) {
      b.classList.toggle('on', linked.has(b));
      b.setAttribute('aria-pressed',String(b === locked));
    }
    for (const edge of all('.wire')) {
      edge.classList.toggle('on',edge.dataset.ends.split(' ').some(n => linked.has(steps[Number(n)-1])));
    }
    guide.textContent = target ? target.dataset.guide : overview;
    $('#guide b').textContent = !target ? '导读' : target === locked ? '锁定' : '预览';
  }
  for (const b of targets) {
    b.onpointerenter = e => { if (e.pointerType !== 'touch') highlight(b); };
    b.onfocus = () => { if (b.matches(':focus-visible')) highlight(b); };
    b.onpointerleave = b.onblur = () => highlight(locked);
    b.onclick = () => { locked = locked === b ? null : b; highlight(locked); };
    if (steps.includes(b)) b.onkeydown = e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (!e.repeat) b.dispatchEvent(new MouseEvent('click',{bubbles:true}));
    };
  }
  rail.forEach((b,i)=>{
    const dest=PRE_COUNT+[0,4,8,10,13,16][i];
    b.title=`双击跳至第 ${dest+1} 页`;
    b.ondblclick=()=>{locked=null;highlight(null);go(dest)};
  });
  highlight(null);
  let snapshot;
  window.addEventListener('beforeprint', () => {
    if (snapshot) return;
    snapshot = {locked,group, values:comparisons.map(c => c.get())};
    locked=null;highlight(null);
    filter(0);
    comparisons.forEach(c => c.set(52));
  });
  window.addEventListener('afterprint', () => {
    if (!snapshot) return;
    locked=snapshot.locked;highlight(locked);
    filter(snapshot.group);
    comparisons.forEach((c,i) => c.set(snapshot.values[i]));
    snapshot = null;
  });
  return {close,unlock(){if(!locked)return false;locked=null;highlight(null);return true}};
})();
// Brand detail modal (P5)
let bmCurrentBrands=[];
function openBrandModal(m){
  const bd=D.brandDetail[m.pid]||[];
  bmCurrentBrands=bd;
  $('bmTitle').textContent=m.name+' · 品牌与楼层明细（共 '+bd.length+' 个品牌）';
  const fkeys=Array.from(new Set(bd.flatMap(b=>b[4]||[]))).sort();
  $('bmFloor').innerHTML='<option value="">全部楼层（'+bd.length+' 品牌）</option>'+fkeys.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('');
  $('bmSearch').value='';
  renderBrandModalList();
  $('brandModal').classList.add('open');
}
function renderBrandModalList(){
  const fl=$('bmFloor').value, kw=$('bmSearch').value.trim().toLowerCase();
  const subset=bmCurrentBrands.filter(x=>{
    if(fl && !(x[4]||[]).includes(fl)) return false;
    if(kw){
      const hay=((x[1]||'')+' '+(x[2]||'')+' '+(x[3]||'')+' '+(x[4]||[]).join(' ')).toLowerCase();
      if(!hay.includes(kw)) return false;
    }
    return true;
  });
  $('bmCount').textContent='显示 '+subset.length+' / '+bmCurrentBrands.length+' 个品牌';
  $('bmGrid').innerHTML=subset.length
    ? subset.map(x=>'<span class="brand-chip" title="'+esc((x[2]||'')+' / '+(x[3]||'')+' · 楼层：'+(x[4]||[]).join(','))+'">'+esc(x[1])+(x[4]?.length?'<small>'+esc(x[4].join('/'))+'</small>':'')+'</span>').join('')
    : '<p class="tiny">无匹配品牌记录。</p>';
}
$('bmFloor').onchange=renderBrandModalList;
$('bmSearch').oninput=renderBrandModalList;
$('closeBm').onclick=()=>$('brandModal').classList.remove('open');
$('brandModal').onclick=e=>{if(e.target===$('brandModal'))$('brandModal').classList.remove('open')};

// Upgraded Figure Zoom Lightbox (zoom/pan + open in new window)
const zoomBox=$('figureZoom'), zoomImg=$('zoomImg'), zoomTitle=$('zoomTitle'), zoomCanvas=$('zoomCanvas'), zPct=$('zPct');
let zScale=1, zx=0, zy=0, dragging=false, sx0=0, sy0=0, currentZoomSrc='', currentZoomTitle='';
function applyZoom(){
  zoomImg.style.transform='translate('+zx+'px,'+zy+'px) scale('+zScale+')';
  zPct.textContent=Math.round(zScale*100)+'%';
}
function openZoom(src,title){
  currentZoomSrc=src; currentZoomTitle=title||'原始科研图';
  zoomImg.src=src; zoomImg.alt=currentZoomTitle; zoomTitle.textContent=currentZoomTitle;
  zScale=1; zx=0; zy=0; applyZoom();
  zoomBox.classList.add('open');
}
function closeZoom(){zoomBox.classList.remove('open')}
$('zIn').onclick=()=>{zScale=Math.min(3,zScale+0.25);applyZoom()};
$('zOut').onclick=()=>{zScale=Math.max(0.75,zScale-0.25);if(zScale<=1){zx=0;zy=0}applyZoom()};
$('zReset').onclick=()=>{zScale=1;zx=0;zy=0;applyZoom()};
$('zClose').onclick=closeZoom;
$('zPop').onclick=()=>{
  const w=window.open('','_blank','width=1160,height=1020');
  if(!w)return;
  w.document.write('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>'+esc(currentZoomTitle)+'</title><style>body{margin:0;background:#121e28;display:grid;place-items:center;min-height:100vh;padding:18px;box-sizing:border-box}img{max-width:100%;height:auto;background:#fff;box-shadow:0 8px 40px #0008}</style></head><body><img src="'+currentZoomSrc+'" alt="'+esc(currentZoomTitle)+'"></body></html>');
  w.document.close();
};
zoomCanvas.onwheel=e=>{
  e.preventDefault();
  zScale=Math.max(0.75,Math.min(3,zScale+(e.deltaY<0?0.2:-0.2)));
  if(zScale<=1){zx=0;zy=0}
  applyZoom();
};
zoomCanvas.onmousedown=e=>{if(zScale<=1)return;dragging=true;sx0=e.clientX-zx;sy0=e.clientY-zy;zoomCanvas.classList.add('dragging')};
window.addEventListener('mousemove',e=>{if(!dragging)return;zx=e.clientX-sx0;zy=e.clientY-sy0;applyZoom()});
window.addEventListener('mouseup',()=>{dragging=false;zoomCanvas.classList.remove('dragging')});
zoomCanvas.onclick=e=>{if(e.target===zoomCanvas&&zScale===1)closeZoom()};

slides.addEventListener('click',e=>{
  if(e.target.closest('.pre-slide'))return;
  const z=e.target.closest('[data-zoom]');
  if(z&&D.figures?.[z.dataset.zoom]){openZoom(D.figures[z.dataset.zoom],z.dataset.title||'原始科研图');return}
  const img=e.target.closest('img');
  if(img&&img.src.startsWith('data:image/')) openZoom(img.src,img.alt||'原始科研图');
});

// Keyboard shortcuts: navigation + per-slide 1..5 tab switching
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
  const overlay=[zoomBox,$('photoZoom'),$('brandModal'),$('toc')].find(el=>el.id==='photoZoom'?!el.hidden:el.classList.contains('open'));
  if(e.key==='Escape'){
    e.preventDefault();
    if(overlay===zoomBox)closeZoom();
    else if(overlay===$('photoZoom'))intro.close();
    else if(overlay===$('brandModal'))$('closeBm').click();
    else if(overlay===$('toc'))$('closeToc').click();
    else if(state.slide===PRE_COUNT-1 && intro.unlock())return;
    else if(document.fullscreenElement)document.exitFullscreen();
    return;
  }
  if(overlay){
    if(e.key==='Tab'){
      const items=[...overlay.querySelectorAll('button,select,input')].filter(b=>!b.disabled&&b.getClientRects().length);
      const i=items.indexOf(document.activeElement);
      e.preventDefault();items[(i<0?(e.shiftKey?items.length-1:0):i+(e.shiftKey?-1:1)+items.length)%items.length]?.focus({preventScroll:true});
    }
    return;
  }
  if(e.target.closest('input,select,textarea,[contenteditable=true]'))return;
  if(e.key===' ' && e.target.closest('button,[role=button],[role=slider],a[href]'))return;
  switch(e.key){
    case 'ArrowRight':case 'ArrowDown':case 'PageDown':case ' ':go(state.slide+1);break;
    case 'ArrowLeft':case 'ArrowUp':case 'PageUp':go(state.slide-1);break;
    case 'Home':go(0);break;
    case 'End':go(pages.length-1);break;
    case 'f':case 'F':$('fullBtn').click();break;
    default:
      if(!/^[1-5]$/.test(e.key))return;
      pages[state.slide].querySelectorAll('.topbar .tabs .tab')[+e.key-1]?.click();
  }
  e.preventDefault();
});
// GIS & Canvas Helpers
function fitExtent(ms){const xs=ms.map(m=>m.xy[0]),ys=ms.map(m=>m.xy[1]);return [Math.min(...xs)-800,Math.min(...ys)-800,Math.max(...xs)+800,Math.max(...ys)+800]}
const range80=fitExtent(D.study), rangeRef=fitExtent(allPos);
const bufferRange=range80.map((v,i)=>v+(i<2?-400:400));
const worldExtent=(()=>{let x=[],y=[];for(const d of D.districts){for(const m of d.path.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)){x.push(+m[1]);y.push(+m[2])}}return [Math.min(...x)-300,Math.min(...y)-300,Math.max(...x)+300,Math.max(...y)+300]})();
const pathCache=new Map();
function P(s){if(!s)return null;if(!pathCache.has(s))pathCache.set(s,new Path2D(s));return pathCache.get(s)}
function mapTransform(canvas,bounds){const [w,h]=[canvas.width,canvas.height],s=Math.min(w/(bounds[2]-bounds[0]),h/(bounds[3]-bounds[1])),cx=(bounds[0]+bounds[2])/2,cy=(bounds[1]+bounds[3])/2;return {s,tx:w/2-cx*s,ty:h/2-cy*s,to:p=>[p[0]*s+w/2-cx*s,p[1]*s+h/2-cy*s],inv:p=>[(p[0]-w/2)/s+cx,(p[1]-h/2)/s+cy]}}
function clean(c){const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);return x}
function drawPath(ctx,s,fill,stroke,width){if(!s)return;const p=P(s);if(fill){ctx.fillStyle=fill;ctx.fill(p,'evenodd')}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p)}}
function bufferPath(centers,radius,transform=p=>p){const p=new Path2D();for(const center of centers){const [x,y]=transform(center),r=radius;p.moveTo(x+r,y);p.arc(x,y,r,0,Math.PI*2)}return p}
const sampleCenters=D.study.map(m=>m.xy);
function inBuffers(p,radius,centers=sampleCenters){return centers.some(([x,y])=>(p[0]-x)**2+(p[1]-y)**2<=radius*radius)}
function tileIntersects(tile,centers,r){const [x0,y0,x1,y1]=tile;return centers.some(([x,y])=>(Math.max(x0-x,0,x-x1))**2+(Math.max(y0-y,0,y-y1))**2<=r*r)}
function circle(ctx,x,y,r,fill,stroke=''){ctx.beginPath();ctx.arc(x,y,Math.max(.4,r),0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}}
function rgb(a,b,p){return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*p)).join(',')+')'}
function gcolor(p){return rgb([205,226,208],[25,94,69],Math.max(0,Math.min(1,p)))}
function getEvent(e,c){const r=c.getBoundingClientRect();return [(e.clientX-r.left)/r.width*c.width,(e.clientY-r.top)/r.height*c.height]}
function tip(id,canvas,e,html){const z=$(id),p=getEvent(e,canvas);z.innerHTML=html;z.style.display='block';z.style.left=Math.min(canvas.clientWidth-245,Math.max(8,p[0]*canvas.clientWidth/canvas.width+14))+'px';z.style.top=Math.min(canvas.clientHeight-88,Math.max(8,p[1]*canvas.clientHeight/canvas.height+14))+'px'}
function hide(id){if($(id))$(id).style.display='none'}
function nearest(ms,t,p,r=9){let best=null,ds=r*r;for(const m of ms){let[x,y]=t.to(m.xy),d=(x-p[0])**2+(y-p[1])**2;if(d<ds){ds=d;best=m}}return best}

function drawBase(c,bounds,kind='',extra='',centers=[],radius=0){
  const ctx=clean(c),t=mapTransform(c,bounds);
  ctx.fillStyle='#e6ede6';ctx.fillRect(0,0,c.width,c.height);
  ctx.setTransform(t.s,0,0,t.s,t.tx,t.ty);
  for(const d of D.districts) drawPath(ctx,d.path,'#f6f7ef','#bacac0',1/t.s);
  drawPath(ctx,D.basemap.water,'#c1d8e3',null,0);
  if(centers.length&&radius){ctx.save();ctx.clip(bufferPath(centers,radius),'nonzero')}
  if(kind==='C'&&extra==='C1') drawPath(ctx,D.land.res,'#d1c6ad',null,0);
  if(kind==='C'&&extra==='C2') drawPath(ctx,D.land.off,'#c2aae0',null,0);
  if(kind==='C'&&extra==='C3'||kind==='cover') drawPath(ctx,D.basemap.green,'#b4d4af',null,0);
  if(kind==='C'&&extra==='C4') drawPath(ctx,D.land.rivers,'#90bec9',null,0);
  if(kind==='C'&&extra==='C5'&&centers.length&&D.buildingTiles){
    for(const tile of D.buildingTiles){
      if(tile[2]<bounds[0]||tile[0]>bounds[2]||tile[3]<bounds[1]||tile[1]>bounds[3]||!tileIntersects(tile,centers,radius)) continue;
      drawPath(ctx,tile[4],'#91a8b9','#4b6478',Math.max(.18/t.s,.07));
    }
  }
  if(kind==='C'&&extra==='C6') drawPath(ctx,D.land.roadnet,null,'#b89d6d',.55/t.s);
  else if(t.s>.12) drawPath(ctx,D.basemap.road,null,'#c6ccbe',.65/t.s);
  if(t.s>.4) drawPath(ctx,D.basemap.street,null,'#d3d9ce',.4/t.s);
  if(centers.length&&radius) ctx.restore();
  ctx.setTransform(1,0,0,1,0,0);
  if(t.s<.18){
    ctx.font='13px '+deckFont;ctx.fillStyle='#96a397';ctx.textAlign='center';
    for(const d of D.districts){const [x,y]=t.to(d.xy);if(x>0&&x<c.width&&y>12&&y<c.height)ctx.fillText(d.name??'',x,y)}
    ctx.textAlign='left';
  }
  const km=1000*.2*t.s;
  if(km>8&&km<300){
    const n=km<35?5:1,len=km*n,x=Math.max(12,c.width-24-len);
    ctx.fillStyle='#4f5e54';ctx.fillRect(x,c.height-22,len,2.2);
    ctx.font='12.5px '+deckFont;ctx.fillText(n+' km',x,c.height-27);
  }
  return {ctx,t};
}

// P1 Cover Map
function drawCover(){
  const c=$('coverMap'),{ctx,t}=drawBase(c,range80,'cover');
  for(const m of D.study){
    const [x,y]=t.to(m.xy);
    circle(ctx,x,y,4.6+Math.sqrt(m.fixed[0])/6.5,gradeColors[grades.indexOf(m.grade)]||'#597b68','#fff');
  }
  ctx.fillStyle='#ffffffeb';ctx.fillRect(14,14,104,100);
  ctx.strokeStyle='#d4dfd4';ctx.strokeRect(14,14,104,100);
  ctx.font='13.5px '+deckFont;
  for(let j=0;j<grades.length;j++){
    circle(ctx,30,32+j*22,6,gradeColors[j],'#fff');
    ctx.fillStyle='#354f44';ctx.fillText(grades[j],44,37+j*22);
  }
}

// P2 Similarity Matrix & Histograms
const heatRefs=D.reference.slice().sort((a,b)=>(a.district+a.name).localeCompare(b.district+b.name,'zh'));
function similarity(a,b){return a.reduce((s,v,i)=>s+Math.min(v,b[i]||0),0)}
function heatDraw(){
  const c=$('heat'),ctx=c.getContext('2d'),a=state.heat==='一级'?'primary':'secondary',n=heatRefs.length,img=ctx.createImageData(n,n);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const v=similarity(heatRefs[i][a],heatRefs[j][a]),p=(i*n+j)*4;
    const col=v<.5?[Math.round(242-v*2*117),Math.round(242-v*2*59),Math.round(215-v*2*84)]:[Math.round(125-(v-.5)*2*102),Math.round(183-(v-.5)*2*93),Math.round(131-(v-.5)*2*58)];
    img.data.set([...col,255],p);
  }
  ctx.putImageData(img,0,0);
  $('heatChoices').querySelectorAll('[data-heat]').forEach(b=>b.classList.toggle('active',b.dataset.heat===state.heat));
}
$('heatChoices').onclick=e=>{const b=e.target.closest('[data-heat]');if(b){state.heat=b.dataset.heat;heatDraw()}};
$('heat').onmousemove=e=>{
  const [x,y]=getEvent(e,$('heat')),a=heatRefs[Math.min(532,Math.floor(y))],b=heatRefs[Math.min(532,Math.floor(x))],k=state.heat==='一级'?'primary':'secondary';
  $('heatInfo').innerHTML='<b>'+esc(a.name)+'</b><br>'+esc(b.name)+'<div class="big small" style="margin-top:6px">'+percent(similarity(a[k],b[k]))+'</div><div class="tiny">'+state.heat+'业态比例重合度</div>';
};
function histSvg(data){
  const m=Math.max(...data);
  return '<svg viewBox="0 0 420 175" class="chart" aria-label="相似度频数分布">'+
    data.map((v,i)=>'<rect x="'+(i*20+10)+'" y="'+(148-v/m*134)+'" width="17" height="'+(v/m*134)+'" rx="1" fill="'+(i<10?'#b3ccb2':'#4b7c63')+'"/>').join('')+
    '<line x1="10" y1="150" x2="410" y2="150" stroke="#ccd6cc"/>'+
    '<text x="10" y="168" font-size="13" fill="#637269">0.0</text>'+
    '<text x="200" y="168" text-anchor="middle" font-size="13" fill="#637269">0.5</text>'+
    '<text x="410" y="168" text-anchor="end" font-size="13" fill="#637269">1.0</text></svg>';
}
$('primaryHist').innerHTML=histSvg(D.levels['一级'].hist);
$('secondaryHist').innerHTML=histSvg(D.levels['二级'].hist);

// P3 Brands Top 20 & Map
let brandBounds=rangeRef;
function brandRender(){
  const b=D.popular.find(v=>v.id===state.brand),ps=new Set(b.pids);
  $('brandBars').innerHTML=D.popular.map((x,i)=>
    '<button class="brand-row '+(x.id===b.id?'sel':'')+'" data-brand="'+x.id+'">'+
      '<span class="rk">'+(i+1)+'</span>'+
      '<b>'+esc(x.name)+'</b>'+
      '<span class="btrack"><i style="background:'+(x.id===b.id?'#1d524c':'#88ab94')+';width:'+(x.pids.length/D.popular[0].pids.length*100).toFixed(2)+'%"></i></span>'+
      '<span class="bpct">'+percent(x.pids.length/533)+'</span>'+
    '</button>'
  ).join('');
  const c=$('brandMap'),{ctx,t}=drawBase(c,brandBounds,'cover');
  for(const m of allPos){
    const [x,y]=t.to(m.xy);
    circle(ctx,x,y,ps.has(m.pid)?4.8:2.6,ps.has(m.pid)?'#246950':'#b4c2b5',ps.has(m.pid)?'#fff':'');
  }
  const mapped=allPos.filter(m=>ps.has(m.pid)).length;
  $('brandLegend').innerHTML='<span style="color:#246950">●</span> 含该品牌　<span style="color:#a8b8aa">●</span> 其他可定位商场<br><span class="tiny">地图 '+mapped+'/'+allPos.length+' 家 · 全市统计 '+b.pids.length+'/533 家</span>';
  $('brandStats').innerHTML='<div style="display:flex;align-items:baseline;gap:14px"><div class="big med">'+percent(b.pids.length/533)+'</div><div><h3 style="font-size:19px">'+esc(b.name)+'</h3><p class="tiny">在 533 家参照库的 '+b.pids.length+' 家商场出现；未定位项目仅纳入全市覆盖率统计。</p></div></div>';
  c.onmousemove=e=>{
    const a=getEvent(e,c),hit=nearest(allPos,t,a,11);
    if(hit) tip('brandTip',c,e,'<b>'+esc(hit.name)+'</b><br>'+(ps.has(hit.pid)?'含该品牌':'未记录该品牌'));
    else hide('brandTip');
  };
  c.onmouseleave=()=>hide('brandTip');
}
$('brandBars').onclick=e=>{const b=e.target.closest('[data-brand]');if(b){state.brand=b.dataset.brand;brandRender()}};
$('brandZoom').onclick=()=>{brandBounds=brandBounds===rangeRef?worldExtent:rangeRef;brandRender()};

// Scatter Axes Helper (P4, P13, P16)
function scatterAxes(c,xlabel,ylabel,xlim,ylim){
  const ctx=clean(c),W=c.width,H=c.height,pad={l:80,r:24,t:24,b:52};
  const xx=x=>pad.l+(x-xlim[0])/(xlim[1]-xlim[0])*(W-pad.l-pad.r);
  const yy=y=>H-pad.b-(y-ylim[0])/(ylim[1]-ylim[0])*(H-pad.t-pad.b);
  ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
  ctx.font='13.5px '+deckFont;ctx.textAlign='center';ctx.fillStyle='#637469';
  for(let i=0;i<=5;i++){
    const v=xlim[0]+(xlim[1]-xlim[0])*i/5,x=xx(v);
    ctx.strokeStyle='#e5eae4';ctx.beginPath();ctx.moveTo(x,pad.t);ctx.lineTo(x,H-pad.b);ctx.stroke();
    ctx.fillText(nfmt(v,Math.abs(xlim[1]-xlim[0])<4?1:0),x,H-pad.b+20);
  }
  ctx.textAlign='right';
  for(let i=0;i<=4;i++){
    const v=ylim[0]+(ylim[1]-ylim[0])*i/4,y=yy(v);
    ctx.strokeStyle='#e5eae4';ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(W-pad.r,y);ctx.stroke();
    ctx.fillText(nfmt(v,Math.abs(ylim[1]-ylim[0])<4?1:0),pad.l-9,y+4);
  }
  ctx.textAlign='center';ctx.fillStyle='#41574e';ctx.font='14px '+deckFont;
  ctx.fillText(xlabel,(W+pad.l-pad.r)/2,H-10);
  ctx.save();ctx.translate(18,(H-pad.b+pad.t)/2);ctx.rotate(-Math.PI/2);ctx.fillText(ylabel,0,0);ctx.restore();
  return {ctx,xx,yy,pad};
}

// P4 Dwell vs Visit
function dwellRender(){
  const c=$('dwellChart'),pts=D.study.map(m=>({m,x:m.y[1]-m.y[0],y:m.y[3]-m.y[2]}));
  const mx=Math.max(...pts.map(p=>Math.abs(p.x)))*1.06,my=Math.max(...pts.map(p=>Math.abs(p.y)))*1.06;
  const {ctx,xx,yy}=scatterAxes(c,'日均人流密度变化（人/公顷）','人均停留时间变化（小时）',[-mx,mx],[-my,my]);
  ctx.fillStyle='#e2efe0';ctx.fillRect(xx(0),yy(0),xx(mx)-xx(0),yy(-my)-yy(0));
  ctx.strokeStyle='#5a7364';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(xx(0),yy(-my));ctx.lineTo(xx(0),yy(my));ctx.moveTo(xx(-mx),yy(0));ctx.lineTo(xx(mx),yy(0));ctx.stroke();
  for(const p of pts) circle(ctx,xx(p.x),yy(p.y),6,p.x>0&&p.y<0?'#226045':'#aeb9b0','#fff');
  ctx.font='bold 21px '+deckFont;ctx.fillStyle='#2a5c44';ctx.fillText('人流增加 · 停留减少：42 家',xx(mx*.52),yy(-my*.84));
  ctx.font='15px '+deckFont;ctx.fillStyle='#6d7c70';
  ctx.fillText('29 家两项均减少',xx(-mx*.55),yy(-my*.84));
  ctx.fillText('8 家两项均增加',xx(mx*.55),yy(my*.84));
  ctx.fillText('1 家密度降 · 停留升',xx(-mx*.55),yy(my*.84));
  c.onmousemove=e=>{
    const a=getEvent(e,c),p=pts.find(p=>Math.hypot(xx(p.x)-a[0],yy(p.y)-a[1])<9);
    if(p) tip('dwellTip',c,e,'<b>'+esc(p.m.name)+'</b><br>密度变化：'+nfmt(p.x,0)+' 人/ha<br>停留变化：'+nfmt(p.y*60,1)+' 分钟');
    else hide('dwellTip');
  };
  c.onmouseleave=()=>hide('dwellTip');
}

// P5-P8 ABCD Maps
function getMapItems(g,f){return (g==='A'&&(f==='A1'||f.startsWith('P')||f.startsWith('S')))?allPos:D.study}
function metricValue(m,f,g){
  if(f.startsWith('P')) return m.primary?.[+f.slice(1)]??null;
  if(f.startsWith('S')) return m.secondary?.[+f.slice(1)]??null;
  if(g==='A'&&f==='A1') return m.n??m.fixed?.[0];
  return val(m,f,state.scale);
}
function labelFor(f){
  if(f.startsWith('P')) return primary[+f.slice(1)]+'占比';
  if(f.startsWith('S')) return secondary[+f.slice(1)]+'占比';
  return f+' '+names[f];
}
function display(v,f){return f.startsWith('P')||f.startsWith('S')?(v==null?'—':percent(v)):ffmt(v,f)}
function selectOptions(g){
  const select=$('mall'+g);
  const candidates=(g==='A'&&(state.metrics.A==='A1'||state.metrics.A.startsWith('P')||state.metrics.A.startsWith('S')))?D.reference:D.study;
  const arr=candidates.slice().sort((a,b)=>a.name.localeCompare(b.name,'zh'));
  let pid=state.mall;
  if(!arr.some(m=>m.pid===pid)){pid=arr[0]?.pid;state.mall=pid}
  select.innerHTML=arr.map(m=>'<option value="'+esc(m.pid)+'" '+(m.pid===pid?'selected':'')+'>'+esc(m.name)+(m.xy?'':'（无坐标）')+'</option>').join('');
  return pid;
}
function drawShape(ctx,t,m,value,max,mode){
  const [x,y]=t.to(m.xy),h=Math.max(4,Math.min(72,mode==='B3'?value/max*58:Math.sqrt(value/max)*68));
  const form=D.forms[m.id];
  if(mode==='B5'&&form&&form.parts?.length){
    const parts=form.parts.slice(0,12);
    let scale=Math.max(t.s*.2,0.026),extent=1;
    for(const part of parts)for(const poly of part.poly??[])for(const ring of poly)for(const [a,b] of ring)extent=Math.max(extent,Math.abs(a),Math.abs(b));
    const cap=15/extent;scale=Math.min(Math.max(scale,cap*.45),cap*2);
    for(const part of parts)for(const poly of part.poly??[]){
      const ring=poly[0];if(!ring?.length)continue;
      const pp=ring.map(p=>[x+p[0]*scale,y+p[1]*scale*.65]);
      const height=Math.max(2,h*(part.height||value)/Math.max(value,part.height||value));
      ctx.beginPath();pp.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));for(let j=pp.length-1;j>=0;j--)ctx.lineTo(pp[j][0],pp[j][1]-height);ctx.closePath();ctx.fillStyle='#3c745b';ctx.fill();
      ctx.beginPath();pp.forEach(([a,b],i)=>i?ctx.lineTo(a,b-height):ctx.moveTo(a,b-height));ctx.closePath();ctx.fillStyle='#91b39c';ctx.fill();ctx.strokeStyle='#345d49';ctx.lineWidth=.6;ctx.stroke();
    }
  }else{
    ctx.fillStyle='#4b775d';ctx.fillRect(x-3.5,y-h,7,h);
    ctx.beginPath();ctx.ellipse(x,y-h,3.5,1.7,0,0,Math.PI*2);ctx.fillStyle='#aac7b2';ctx.fill();ctx.strokeStyle='#3e6b53';ctx.stroke();
  }
  return [x,y,h];
}

function setMapDetail(g,m,f){
  const box=$('detail'+g);
  if(!m){box.innerHTML='<p>点选地图上的商场，查看真实指标。</p>';return}
  const raw=metricValue(m,f,g),area=studyByPid.get(m.pid),ref=refByPid.get(m.pid);
  let h='<div><h3>'+esc(m.name)+'</h3><p class="tiny" style="margin-top:2px">'+esc(m.district||area?.district||'')+'　'+esc(m.grade||area?.grade||'商业参照库')+'</p></div>'+
        '<div><div class="big">'+display(raw,f)+'</div><p class="tiny">'+esc(labelFor(f))+(g==='C'||g==='D'?' · '+state.scale+' km':'')+'</p></div>';
  if(g==='A'){
    const p=ref?.primary||m.mix, bd=D.brandDetail[m.pid]||[];
    if(p){
      h+='<div class="mixbar" title="六大一级业态构成">'+p.map((v,i)=>'<span style="width:'+(v*100).toFixed(2)+'%;background:'+['#c49d5d','#a3aaa1','#56798d','#668f66','#588a83','#b86e50'][i]+'" title="'+esc(primary[i])+' '+percent(v)+'"></span>').join('')+'</div>'+
         '<div class="mix-grid">'+p.map((v,i)=>'<span>'+esc(primary[i])+' <b>'+percent(v)+'</b></span>').join('')+'</div>';
    }
    h+='<div style="margin-top:2px"><button class="chip sel" id="openBrandModalBtn" style="width:100%">查看楼层品牌明细（'+bd.length+' 个品牌）↗</button></div>';
    h+='<div style="margin-top:auto;display:flex;flex-direction:column;gap:5px"><div class="tiny" style="font-weight:700;color:var(--ink)">双商场重合度对比</div><div class="pair"><select id="compareMall" aria-label="比较商场">'+D.reference.slice().sort((a,b)=>a.name.localeCompare(b.name,'zh')).map(x=>'<option value="'+esc(x.pid)+'" '+(state.compare===x.pid?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select><button class="chip" id="compareNow">对比</button></div><div id="pairResult" class="pair-box"></div></div>';
  }else if(g==='B'){
    const desc=f==='B6'?'入口数据为候选门点，非完整实地核查。':f==='B5'?'建筑轮廓为原资料估算形态，三维高度作视觉放大。':f==='B3'?'圆点面积与色彩深浅共同表达估算容积率，非建筑实际高度。':f==='B2'?'B2 表示项目范围面积，不等于商业总建筑面积。':'圆点面积按商业建筑面积比例编码。';
    h+='<p style="margin-top:6px;color:#384b44">'+desc+'</p>';
  }else if(g==='C'||g==='D'){
    const radius=state.scale*200;
    const desc=g==='D'
      ?'250 m 网格按圈内原始目的地记录汇总；图示格内计数与去重、剔除本项目 AOI 后的模型指标口径不同。'
      :f==='C5'?'显示 80 家缓冲区并集内的真实周边建筑轮廓；周边容积率仍以最终表值为准。'
      :(f==='C7'||f==='C8')?'显示圆内原始交通 POI 点位（悬停可查站名）；与模型去重口径可能存在差异。'
      :'全市专题图层严格裁剪在 80 家样本的 '+state.scale+' km 缓冲区并集内。';
    h+='<p class="tiny" style="margin-top:2px">地图范围：80 家 '+state.scale+' km 缓冲区并集；详情：当前选中商场。</p><p style="color:#374a43">'+desc+'</p>';
    if(f==='C7'||f==='C8'){
      const pts=(D.transit?.[f]||[]).filter(p=>(p[0]-m.xy[0])**2+(p[1]-m.xy[1])**2<=radius**2);
      h+='<div style="margin-top:auto"><span class="poi-pill">圈内原始 POI：'+pts.length+' 条（地图悬停可看站名）</span></div>';
    }
    if(g==='D'&&D.destinationGrids?.[f]){
      const rows=D.destinationGrids[f].malls[m.pid]?.[state.scale===5?1:0]||[];
      h+='<div style="margin-top:auto"><span class="poi-pill">圈内原始 POI '+rows.reduce((a,p)=>a+p[2],0)+' 条 · 有记录网格 '+rows.length+' 个</span></div>';
    }
  }
  box.innerHTML=h;
  if(g==='A'){
    $('openBrandModalBtn').onclick=()=>openBrandModal(m);
    function compare(){
      const other=refByPid.get($('compareMall').value);
      state.compare=$('compareMall').value;
      const x=refByPid.get(m.pid);
      if(!x||!other){$('pairResult').textContent='缺少参考业态数据';return}
      const p1=similarity(x.primary,other.primary),p2=similarity(x.secondary,other.secondary);
      const a=new Set((D.brandDetail[x.pid]||[]).map(z=>z[0])),b=new Set((D.brandDetail[other.pid]||[]).map(z=>z[0]));
      const n=[...a].filter(id=>b.has(id)).length,j=a.size&&b.size?n/new Set([...a,...b]).size:null;
      $('pairResult').innerHTML='一级重合 <b>'+percent(p1)+'</b> · 二级 <b>'+percent(p2)+'</b><br>'+(j!=null?'品牌 Jaccard <b>'+percent(j)+'</b>（共同品牌 '+n+' 个）':'品牌明细不全，仅展示业态重合度');
    }
    $('compareNow').onclick=compare;$('compareMall').onchange=compare;
    compare();
  }
}

const mergedGridCache=new Map();
function cityGrids(f,scale){
  const d=D.destinationGrids[f],i=scale===5?1:0;
  if(d.union) return d.union[i];
  const id=f+'-'+scale;
  if(!mergedGridCache.has(id)){
    const cells=new Map();
    for(const m of D.study){
      for(const p of d.malls[m.pid]?.[i]||[]){
        const key=Math.floor(p[0]/50)+','+Math.floor(p[1]/50),old=cells.get(key);
        if(!old||p[2]>old[2]) cells.set(key,p);
      }
    }
    mergedGridCache.set(id,[...cells.values()]);
  }
  return mergedGridCache.get(id);
}
function bufferBounds(m,scale){const r=scale*200*1.12;return [m.xy[0]-r,m.xy[1]-r,m.xy[0]+r,m.xy[1]+r]}

function renderMap(g,refresh=true){
  const f=state.metrics[g],items=getMapItems(g,f),c=$('map'+g);
  const rows=items.map(m=>[m,metricValue(m,f,g)]).filter(x=>x[1]!=null);
  const numeric=rows.map(r=>r[1]).filter(Number.isFinite);
  const local=(g==='C'||g==='D');
  const domain=local?D.study.flatMap(m=>[val(m,f,1),val(m,f,5)]).filter(Number.isFinite):numeric;
  const max=Math.max(...domain,1e-9), min=numeric.length?Math.min(...domain):0;
  const area=['B1','B2','B3'].includes(f);
  const selPid=refresh?selectOptions(g):$('mall'+g).value;
  const sel=items.find(m=>m.pid===selPid)||(g==='A'?refByPid.get(selPid):studyByPid.get(selPid));
  const radius=local?state.scale*200:0,inside=p=>!radius||inBuffers(p,radius);
  const bounds=state.views[g]||(local?bufferRange:(g==='A'&&items===allPos?rangeRef:range80));
  const {ctx,t}=drawBase(c,bounds,g,f,radius?sampleCenters:[],radius);

  let poiHits=[];
  if(radius){
    const selected=t.to(sel.xy),rpx=radius*t.s;
    ctx.save();ctx.clip(bufferPath(sampleCenters,rpx,t.to),'nonzero');
    if(g==='C'&&(f==='C7'||f==='C8')){
      const pts=(D.transit?.[f]||[]).filter(inside);
      for(const p of pts){
        const [px,py]=t.to(p);if(px<0||px>c.width||py<0||py>c.height)continue;
        const rr=t.s<.1?(f==='C7'?2.0:1.15):(f==='C7'?3.8:2.6);
        circle(ctx,px,py,rr,f==='C7'?'#22578e':'#487fa2',t.s>.1&&f==='C7'?'#fff':'');
        poiHits.push([px,py,p[2]||'交通站点',rr]);
      }
    }else if(g==='D'&&D.destinationGrids?.[f]){
      const d=D.destinationGrids[f],ls=cityGrids(f,state.scale),maxn=d.cityMax||d.max||1;
      const ratio=t.s<.09?0.42:t.s<.18?0.72:1;
      for(const p of ls.slice().sort((a,b)=>a[2]-b[2])){
        const [px,py]=t.to(p);if(px<0||px>c.width||py<0||py>c.height)continue;
        const z=Math.sqrt(p[2]/maxn),r=Math.max(0.9,Math.min(14,Math.max(1.8,z*14)*ratio));
        circle(ctx,px,py,r,rgb([157,196,224],[15,65,126],Math.sqrt(z)));
        poiHits.push([px,py,'250 m 网格 · '+p[2]+' 条原始 POI',r]);
      }
    }
    ctx.restore();
    ctx.save();ctx.lineWidth=.8;ctx.strokeStyle='#7894a594';
    for(const center of sampleCenters){
      const [x,y]=t.to(center);if(x+rpx<0||x-rpx>c.width||y+rpx<0||y-rpx>c.height)continue;
      ctx.beginPath();ctx.arc(x,y,rpx,0,Math.PI*2);ctx.stroke();
    }
    ctx.beginPath();ctx.arc(selected[0],selected[1],rpx,0,Math.PI*2);ctx.strokeStyle='#a92543';ctx.lineWidth=1.9;ctx.setLineDash([5,4]);ctx.stroke();
    ctx.restore();
  }

  const sorted=rows.slice().sort((a,b)=>local&&a[0].pid===selPid?1:local&&b[0].pid===selPid?-1:typeof a[1]==='number'&&typeof b[1]==='number'?a[1]-b[1]:0);
  let hits=[],selHit=null;
  for(const [m,v] of sorted){
    const [x,y]=t.to(m.xy);if(x<0||y<0||x>c.width||y>c.height)continue;
    let height=0,r=3.8;
    if(g==='B'&&f==='B5'){const sh=drawShape(ctx,t,m,v,max,f);height=sh[2]}
    else if(f==='B4'){circle(ctx,x,y,5.6,gradeColors[grades.indexOf(v)]||'#8a9b83','#fff')}
    else{
      const pos=max>min?Math.max(0,(v-min)/(max-min)):0.5;
      r=local?(m.pid===selPid?6.2:4.3):area?Math.max(2.5,Math.sqrt(Math.max(0,v/max))*22):f==='A1'?Math.max(2.8,Math.sqrt(Math.max(0,v/max))*13):4.8+pos*4.8;
      circle(ctx,x,y,r,local?(m.pid===selPid?'#d21f42':'#b64e32'):gcolor(pos),'#fff');
    }
    const hObj={m,x,y,height,r};
    hits.push(hObj);
    if(m.pid===selPid) selHit=hObj;
  }
  if(selHit){
    const {m,x,y,height,r}=selHit;
    ctx.beginPath();ctx.arc(x,y,Math.max(r+5,13),0,Math.PI*2);ctx.strokeStyle=local?'#bd1635':'#182f27';ctx.lineWidth=local?3:2;ctx.stroke();
    ctx.font='bold 14.5px '+deckFont;
    const name=m.name,tw=ctx.measureText(name).width;
    const lx=Math.min(c.width-tw-14,Math.max(6,x+12)),ly=Math.max(26,y-height-12);
    ctx.fillStyle='#ffffffef';ctx.fillRect(lx-4,ly-15,tw+8,20);
    ctx.strokeStyle='#ccd6cc';ctx.lineWidth=.8;ctx.strokeRect(lx-4,ly-15,tw+8,20);
    ctx.fillStyle=local?'#9f1833':'#163e31';ctx.fillText(name,lx,ly);
  }
  if(g==='B'&&f==='B6'&&sel?.id&&D.forms[sel.id]&&t.s>.3){
    for(const gate of D.forms[sel.id].gates||[]){
      const [x,y]=t.to([sel.xy[0]+gate.xy[0]*.2,sel.xy[1]+gate.xy[1]*.2]);
      circle(ctx,x,y,3.5,'#bc6c45','#fff');
    }
  }

  const sweep=(()=>{
    if(g==='C') return '<div class="tiny" style="margin-top:3px">80 家 '+state.scale+' km 缓冲区并集'+(f==='C5'?' · 真实建筑轮廓':(f==='C7'||f==='C8')?' · 原始 POI':'')+'</div>';
    if(g==='D'){
      const d=D.destinationGrids?.[f];
      return '<div style="display:flex;align-items:center;gap:8px;margin-top:4px;font-size:12px"><span style="color:#c43142">● 选中</span><span style="color:#b64e32">● 样本</span><span style="color:#245a95">● 250m网格</span></div><div class="tiny">1/5 km 同色标 · 上限 '+(d?.cityMax||d?.max||'—')+' 条/格</div>';
    }
    if(f==='B3') return '<div class="tiny" style="margin-top:3px">面积与深浅 = 估算容积率</div>';
    if(f==='B5') return '<div class="tiny" style="margin-top:3px">源体块轮廓 · 高度视觉放大</div>';
    return '';
  })();
  $('key'+g).innerHTML='<b>'+esc(labelFor(f))+'</b>'+
    (f==='B4'
      ?'<div style="display:flex;flex-wrap:wrap;gap:6px 10px;margin-top:4px;font-size:12px">'+grades.map((gr,i)=>'<span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px;background:'+gradeColors[i]+'"></i>'+gr+'</span>').join('')+'</div>'
      :local?'<div class="tiny">选中商场：'+display(metricValue(sel,f,g),f)+'</div>'
      :'<div class="ramp"></div><div class="ends"><span>低 '+display(min,f)+'</span><span>高 '+display(max,f)+'</span></div>'
    )+sweep;

  if(refresh){
    $('scope'+g).textContent=(g==='A'&&items===allPos?'175 可定位 / 533 家':'80 家建模样本');
    $('distTitle'+g).textContent='样本分布';
    if(f==='B4'){
      $('median'+g).textContent='4 类商业等级';
      $('hist'+g).innerHTML=grades.map((gr,i)=>'<b style="height:'+(D.study.filter(m=>m.grade===gr).length/22*100)+'%;background:'+gradeColors[i]+'" title="'+gr+'"></b>').join('');
      $('range'+g).textContent=grades.join(' / ');
    }else{
      const vals=(g==='A'&&items===allPos)?D.reference.map(m=>metricValue(m,f,g)).filter(Number.isFinite):numeric;
      const lo=Math.min(...vals),hi=Math.max(...vals),hist=Array(12).fill(0);
      vals.forEach(v=>hist[Math.min(11,Math.floor((v-lo)/(hi-lo||1)*12))]++);
      const mMax=Math.max(...hist,1);
      $('hist'+g).innerHTML=hist.map(v=>'<b style="height:'+(v/mMax*100)+'%" title="'+v+' 个样本"></b>').join('');
      $('median'+g).textContent='中位数 '+display(median(vals),f);
      $('range'+g).textContent=display(lo,f)+' — '+display(hi,f)+' · '+vals.length+' 个样本';
    }
    setMapDetail(g,sel,f);
  }
  c.onmousemove=e=>{
    const a=getEvent(e,c);
    const hit=hits.filter(h=>Math.hypot(h.x-a[0],h.y-a[1])<Math.max(local?6:9,h.r+2)||(h.height&&Math.abs(h.x-a[0])<10&&a[1]>=h.y-h.height&&a[1]<=h.y+4)).sort((h,j)=>Math.hypot(h.x-a[0],h.y-a[1])-Math.hypot(j.x-a[0],j.y-a[1]))[0];
    if(hit) tip('tip'+g,c,e,'<b>'+esc(hit.m.name)+'</b><br>'+esc(labelFor(f))+'：'+display(metricValue(hit.m,f,g),f));
    else{
      const pt=poiHits.find(z=>Math.hypot(z[0]-a[0],z[1]-a[1])<Math.max(5,z[3]||0));
      if(pt) tip('tip'+g,c,e,esc(pt[2])); else hide('tip'+g);
    }
  };
  c.onmouseleave=()=>hide('tip'+g);
  c.onclick=e=>{
    const a=getEvent(e,c);
    let m=nearest(items,t,a,18);
    if(!m){const hit=hits.find(h=>h.height&&Math.abs(h.x-a[0])<10&&a[1]>=h.y-h.height&&a[1]<=h.y+4);m=hit?.m}
    if(m){state.mall=m.pid;renderMap(g)}
  };
  c.onwheel=e=>{
    e.preventDefault();
    const p=t.inv(getEvent(e,c)),q=e.deltaY>0?1.2:.8,bb=bounds.map((v,i)=>p[i%2]+(v-p[i%2])*q);
    if(bb[2]-bb[0]>150&&bb[2]-bb[0]<80000){state.views[g]=bb;renderMap(g,false)}
  };
}

function mapInit(g){
  const keys=fields.filter(f=>f[0]===g),box=$('metric'+g);
  box.innerHTML=keys.map(f=>'<button class="chip" data-f="'+f+'">'+f+' '+names[f].replace(/平均|估算/g,'')+'</button>').join('')+
    (g==='A'?'<select id="catSelect" style="width:100%;font-size:13px;margin-top:3px" aria-label="选择业态占比"><option value="">分业态构成比例…</option><optgroup label="一级业态">'+primary.map((k,i)=>'<option value="P'+i+'">'+esc(k)+'</option>').join('')+'</optgroup><optgroup label="二级业态">'+secondary.map((k,i)=>'<option value="S'+i+'">'+esc(k)+'</option>').join('')+'</optgroup></select>':'');
  function buttons(){
    box.querySelectorAll('[data-f]').forEach(b=>b.classList.toggle('sel',b.dataset.f===state.metrics[g]));
    if(g==='A') $('catSelect').value=state.metrics.A[0]==='A'?'':state.metrics.A;
    if(g==='C'||g==='D'){
      $('scale'+g).innerHTML=[1,5].map((s,idx)=>'<button class="tab '+(state.scale===s?'active':'')+'" data-scale="'+s+'"><kbd>'+(idx+1)+'</kbd>'+s+' km '+(s===1?'社区尺度':'片区尺度')+'</button>').join('');
    }
  }
  box.onclick=e=>{
    const f=e.target.dataset.f;if(!f)return;
    state.metrics[g]=f;delete state.views[g];state.localOnly[g]=false;
    if(g!=='A'&&!studyByPid.has(state.mall)) state.mall=D.study[0].pid;
    buttons();renderMap(g);
  };
  if(g==='A') $('catSelect').onchange=e=>{if(e.target.value){state.metrics.A=e.target.value;delete state.views.A;buttons();renderMap('A')}};
  if(g==='C'||g==='D'){
    $('scale'+g).onclick=e=>{
      const b=e.target.closest('[data-scale]');if(!b)return;
      state.scale=+b.dataset.scale;delete state.views.C;delete state.views.D;state.localOnly.C=false;state.localOnly.D=false;
      buttons();renderMap(g);
    };
  }
  $('mall'+g).onchange=e=>{
    state.mall=e.target.value;
    if(state.localOnly[g]) state.views[g]=bufferBounds(studyByPid.get(state.mall),state.scale);
    renderMap(g);
  };
  document.querySelectorAll('[data-g="'+g+'"][data-map-act]').forEach(b=>b.onclick=()=>{
    const act=b.dataset.mapAct,base=(g==='C'||g==='D')?bufferRange:(g==='A'&&getMapItems(g,state.metrics[g])===allPos?rangeRef:range80);
    const m=studyByPid.get(state.mall)||refByPid.get(state.mall);
    state.localOnly[g]=(act==='zoom');
    if(act==='fit') state.views[g]=base;
    else if(act==='city') state.views[g]=worldExtent;
    else if(act==='zoom'){
      if(!m?.xy){$('detail'+g).innerHTML+='<p class="tiny">该商场无空间坐标，无法定位。</p>';return}
      const r=(g==='C'||g==='D')?state.scale*200*1.2:(g==='B'?550:460);
      state.views[g]=[m.xy[0]-r,m.xy[1]-r,m.xy[0]+r,m.xy[1]+r];
    }else{
      const z=state.views[g]||base,cx=(z[0]+z[2])/2,cy=(z[1]+z[3])/2;
      state.views[g]=z.map((v,i)=>(i%2?cy:cx)+(v-(i%2?cy:cx))*1.35);
    }
    renderMap(g);
  });
  return ()=>{
    if(g!=='A'&&!studyByPid.has(state.mall)) state.mall=D.study.find(x=>x.name.includes('紫荆'))?.pid||D.study[0].pid;
    buttons();renderMap(g);
  };
}
const mapFns=Object.fromEntries(['A','B','C','D'].map(g=>[g,mapInit(g)]));

// P9 Enlarged Spatial vs Random 5-Fold SVG
function foldFigure(){
  const cols=['#2266a0','#cf513d','#27816f','#c38d28','#8067a5'];
  const xMin=320,xMax=380,yMin=3420,yMax=3475,pxPerKm=7.4;
  let out='<svg viewBox="0 0 1500 530" role="img" aria-label="上海80家商业综合体空间五折与随机五折分布"><rect width="1500" height="530" fill="#fff"/>'+
    '<text x="20" y="28" fill="#182c3d" font-size="20" font-weight="700">空间交叉验证与固定随机划分</text>'+
    '<text x="315" y="28" font-size="14" fill="#52687b">同一组 80 家真实坐标 · 五折各 16 家</text>';
  cols.forEach((color,i)=>{out+='<circle cx="'+(930+i*108)+'" cy="22" r="5.5" fill="'+color+'"/><text x="'+(942+i*108)+'" y="27" font-size="14" fill="#33465a">Fold '+(i+1)+'</text>'});
  for(const [idx,mode,title,detail] of [[0,'fold','(a) 空间五折','按地理位置聚类分组'],[1,'random','(b) 随机五折','固定随机均匀划分']]){
    const off=idx*750,x0=off+68,y0=74,W=(xMax-xMin)*pxPerKm,H=(yMax-yMin)*pxPerKm;
    const x=v=>x0+(v-xMin)*pxPerKm,y=v=>y0+(yMax-v)*pxPerKm;
    const nearestCross=D.study.reduce((cnt,m)=>{let near=null,ds=Infinity;for(const o of D.study){if(o===m)continue;const d=(m.xy[0]-o.xy[0])**2+(m.xy[1]-o.xy[1])**2;if(d<ds){ds=d;near=o}}return cnt+(m[mode]!==near[mode]?1:0)},0);
    out+='<text x="'+(off+20)+'" y="58" font-size="18" font-weight="700" fill="#243848">'+title+'</text><rect x="'+x0+'" y="'+y0+'" width="'+W+'" height="'+H+'" fill="#f7f9fb" stroke="#adbdc9"/>';
    for(let v=320;v<=380;v+=10) out+='<path d="M'+x(v)+' '+y0+' V'+(y0+H)+'" stroke="#e0e7ed" stroke-dasharray="3 3"/><text x="'+x(v)+'" y="'+(y0+H+19)+'" text-anchor="middle" font-size="13" fill="#53677a">'+v+'</text>';
    for(let v=3420;v<=3470;v+=10) out+='<path d="M'+x0+' '+y(v)+' H'+(x0+W)+'" stroke="#e0e7ed" stroke-dasharray="3 3"/><text x="'+(x0-10)+'" y="'+(y(v)+4)+'" text-anchor="end" font-size="13" fill="#53677a">'+v+'</text>';
    out+='<text x="'+(x0+W/2)+'" y="520" text-anchor="middle" font-size="14" fill="#455c70">东向坐标 E (km)</text>'+
         '<text x="'+(off+16)+'" y="'+(y0+H/2)+'" transform="rotate(-90 '+(off+16)+' '+(y0+H/2)+')" text-anchor="middle" font-size="14" fill="#455c70">北向坐标 N (km)</text>';
    for(const m of D.study){
      out+='<circle cx="'+x(350+m.xy[0]/200).toFixed(2)+'" cy="'+y(3455-m.xy[1]/200).toFixed(2)+'" r="5.6" stroke="#fff" stroke-width=".8" fill="'+cols[m[mode]]+'"><title>'+esc(m.name)+' · Fold '+(m[mode]+1)+'</title></circle>';
    }
    const pct=(nearestCross/D.study.length*100).toFixed(1),tx=off+542;
    out+='<line x1="'+(tx-16)+'" y1="95" x2="'+(tx-16)+'" y2="430" stroke="#cdd6de"/>'+
         '<text x="'+tx+'" y="146" fill="#50657a" font-size="15.5">'+detail+'</text>'+
         '<text x="'+tx+'" y="218" fill="'+(idx?'#a83f45':'#215a87')+'" font-size="52" font-weight="700">'+pct+'%</text>'+
         '<text x="'+tx+'" y="252" fill="#334e62" font-size="16">最近邻跨折率</text>'+
         '<text x="'+tx+'" y="280" fill="#52687a" font-size="16">'+nearestCross+' / 80 家</text>'+
         '<text x="'+tx+'" y="352" fill="#52687a" font-size="14">每折训练 64 · 测试 16</text>'+
         '<text x="'+tx+'" y="378" fill="#52687a" font-size="14">坐标投影 UTM 51N</text>';
  }
  out+='<line x1="749" y1="44" x2="749" y2="520" stroke="#d7e0e7"/></svg>';
  $('foldComparison').innerHTML=out;
}

// P10 Model Comparison & R² Matrix (3 views)
function renderMatrixHtml(compact=false){
  const ms=['均值','MLR','Ridge','RF','XGB','M5 CatB','SVR','LGBM'];
  const msFull=['均值基线','MLR','Ridge','随机森林','XGBoost','M5 CatBoost','SVR','LightGBM'];
  const td=(v,i,max)=>{
    const c=v>=0?rgb([248,250,253],[67,126,184],Math.min(1,v/.46)):rgb([253,248,249],[201,70,93],Math.min(1,Math.abs(v)/.75));
    return '<td title="'+msFull[i]+' 折外 R² = '+v.toFixed(4)+'" class="'+(v===max?'best ':'')+(i===5?'cat':'')+'" style="background:'+c+'">'+v.toFixed(3)+'</td>';
  };
  return [['人流密度（聚人）','Y1','Y2'],['停留时长（留人）','Y3','Y4']].map(([ttl,a,b])=>
    '<div class="panel accent" style="padding:'+(compact?'10px 12px':'14px 16px')+';justify-content:center">'+
      '<div class="panel-head" style="margin-bottom:6px;padding-bottom:6px"><strong>'+ttl+'</strong><span>8 种算法空间折外 R²</span></div>'+
      '<table class="matrix '+(compact?'compact':'')+'"><thead><tr><th>情景</th>'+ms.map((n,i)=>'<th style="'+(i===5?'color:#9c6118':'')+'">'+n+'</th>').join('')+'</tr></thead><tbody>'+
      [a,b].flatMap(y=>['1km','5km'].map(scale=>{
        const r=D.matrix.find(x=>x.scale===scale&&x.target===y),v=ms.map((_,i)=>r['M'+i]);
        return '<tr><td>'+(y===a?'周三':'周六')+' '+scale+'</td>'+v.map((z,i)=>td(z,i,Math.max(...v))).join('')+'</tr>';
      })).join('')+'</tbody></table>'+
    '</div>'
  ).join('');
}
function renderModel(){
  const v=state.modelView, main=$('modelMain');
  $('modelTabs').querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.mv===v));
  if(v==='figure'){
    main.className='p10-main one';
    main.innerHTML='<article class="fig-card"><div class="fig-head"><div class="fig-title"><strong>八个独立任务的预测算法比较与统一解释模型选择</strong><span>原始科研图 · 点击可缩放或新窗口查看</span></div><div class="card-actions"><button class="mini-btn" data-zoom="choice" data-title="八个独立任务的预测算法比较与统一解释模型选择">放大 / 新窗口 ↗</button></div></div><div class="fig-canvas"><img src="'+D.figures.choice+'" alt="原始模型比较科研图" data-zoom="choice" data-title="八个独立任务的预测算法比较与统一解释模型选择"></div></article>';
    setFoot(9,'来源：figures/choice、results/spatial_r2_matrix.csv；80 家空间五折折外 R²。按 2/3 键可切至 8 种算法完整 R² 矩阵或同屏对照。');
  }else if(v==='table'){
    main.className='p10-main two';
    main.innerHTML=renderMatrixHtml(false);
    setFoot(9,'来源：results/spatial_r2_matrix.csv；深绿框线标示各情景最优模型，金黄双竖线标示统一解释模型 M5 CatBoost。');
  }else{
    main.className='p10-main split';
    main.innerHTML='<article class="fig-card"><div class="fig-head"><div class="fig-title"><strong>模型比较原始科研图</strong><span>点击放大</span></div><div class="card-actions"><button class="mini-btn" data-zoom="choice" data-title="八个独立任务的预测算法比较与统一解释模型选择">放大 ↗</button></div></div><div class="fig-canvas wide-img"><img src="'+D.figures.choice+'" alt="原始模型比较科研图" data-zoom="choice" data-title="八个独立任务的预测算法比较与统一解释模型选择"></div></article><div style="display:flex;flex-direction:column;gap:10px;min-height:0">'+renderMatrixHtml(true)+'</div>';
    setFoot(9,'来源：figures/choice 与 results/spatial_r2_matrix.csv；右表深绿框为情景最优，金黄双线为 M5 CatBoost。');
  }
}
$('modelTabs').onclick=e=>{const b=e.target.closest('[data-mv]');if(b){state.modelView=b.dataset.mv;renderModel()}};

// P11 & P14 Overall SHAP (4 views — exact approved P11 example grammar)
const shapMeta={
  Y1:{
    day:'工作日',slideIdx:10,
    '1km':{
      title:'1 km · 社区尺度',sub:'22 项指标总 SHAP 蜂群',
      shortNote:'<b>D 类贡献 38.9% 居首</b>；体育目的地(11.7%)、容积率(10.8%)、品牌数(9.9%)位列前三。',
      deepNote:'<strong>工作日 1 km 解读：</strong>周边城市设施协同潜力（D 类 38.9%）为最大贡献类别，其次为建筑自身（B 类 24.9%）与周边建成环境（C 类 20.9%）。体育目的地、容积率与品牌数居前，反映近邻工作日到访高度依赖日常活动供给与自身体量强度。'
    },
    '5km':{
      title:'5 km · 片区尺度',sub:'22 项指标总 SHAP 蜂群',
      shortNote:'<b>C 类贡献升至 31.1%</b>；建筑高度(10.4%)、品牌数(10.3%)、容积率(9.8%)关联突出。',
      deepNote:'<strong>工作日 5 km 解读：</strong>扩大至片区后，周边建成环境（C 类 31.1%）与建筑自身（B 类 29.9%）共同成为主解释源，D 类回落至 23.5%。建筑高度、品牌数、容积率与道路密度居前，说明跨片区工作日吸客更受大区位与综合体量级影响。'
    }
  },
  Y2:{
    day:'周末',slideIdx:13,
    '1km':{
      title:'1 km · 社区尺度',sub:'22 项指标总 SHAP 蜂群',
      shortNote:'<b>D 类贡献 38.0% 居首</b>；品牌数(18.6%)单指标遥遥领先，商业与体育设施协同显著。',
      deepNote:'<strong>周末 1 km 解读：</strong>类别层面仍以 D 类（38.0%）与 A 类（28.3%）为主；单指标中 A1 在营品牌数占比高达 18.6% 居首位，D1 商业目的地与 D2 体育目的地紧随其后，体现周末近邻聚客对商业内容与商圈集聚的双重依赖。'
    },
    '5km':{
      title:'5 km · 片区尺度',sub:'22 项指标总 SHAP 蜂群',
      shortNote:'<b>A 类贡献升至 31.6% 居首</b>；品牌数(21.1%)占比进一步扩大，D 类 27.7% 居次。',
      deepNote:'<strong>周末 5 km 解读：</strong>在跨片区周末出行情景下，A 类商业配置跃居第一（31.6%），单指标 A1 在营品牌数贡献达 21.1% 稳居榜首，D 类城市设施（27.7%）与 B 类建筑自身（21.1%）共同发挥补充解释作用。'
    }
  }
};
function groupRowsFor(t,scale){return ['A','B','C','D'].map(g=>D.groups.find(r=>r.target===t&&r.scale===scale&&r.group===g))}
function miniStripHtml(t,scale){
  return '<div class="mini-strip" title="ABCD 四类整体贡献率（有符号求和后归一化）">'+
    groupRowsFor(t,scale).map(r=>'<span style="width:'+(r.group_share*100).toFixed(2)+'%;background:'+colors[r.group]+'" title="'+r.group+' '+groupNames[r.group]+' '+percent(r.group_share)+'"><i>'+r.group+' '+percent(r.group_share)+'</i></span>').join('')+'</div>';
}
function bigStripHtml(t,scale){
  return '<div class="group-big">'+
    groupRowsFor(t,scale).map(r=>{
      const lbl=r.group_share>=0.19?(r.group+' '+groupNames[r.group]+' '+percent(r.group_share)):(r.group+' '+percent(r.group_share));
      return '<span style="width:'+(r.group_share*100).toFixed(2)+'%;background:'+colors[r.group]+'" title="'+r.group+' '+groupNames[r.group]+' '+percent(r.group_share)+'">'+lbl+'</span>';
    }).join('')+'</div>';
}
function shapBarsHtml(t,scale){
  const allRows=D.shap.filter(r=>r.target===t),max=Math.max(...allRows.map(r=>r.share));
  const rows=allRows.filter(r=>r.scale===scale).sort((a,b)=>a.rank-b.rank);
  return rows.map(r=>
    '<div class="shap-row">'+
      '<span class="fname" title="'+esc(r.field+' '+names[r.field])+'"><b style="color:'+colors[r.field[0]]+'">'+r.field+'</b>'+esc(names[r.field])+'</span>'+
      '<div class="track"><div class="fill" style="background:'+colors[r.field[0]]+';width:'+(r.share/max*100).toFixed(2)+'%"></div></div>'+
      '<span class="v">'+percent(r.share)+'</span>'+
    '</div>'
  ).join('');
}
function renderShap(t){
  const view=state.shapView[t],meta=shapMeta[t],body=$('shapBody'+t);
  $('shapTabs'+t).querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.v===view));
  if(view==='dual'){
    body.className='stage-body grid2';
    body.innerHTML=['1km','5km'].map(sc=>{
      const m=meta[sc],fk=t+'_'+sc+'_all',ttl=meta.day+' '+m.title+' · 原始 22 项 SHAP 蜂群图';
      return '<article class="fig-card">'+
        '<div class="fig-head"><div class="fig-title"><strong>'+m.title+'</strong><span>'+m.sub+'</span></div>'+miniStripHtml(t,sc)+'<div class="card-actions"><button class="mini-btn" data-shap-focus="'+sc+'">单图精读</button><button class="mini-btn" data-zoom="'+fk+'" data-title="'+ttl+'">放大</button></div></div>'+
        '<div class="fig-canvas"><img src="'+D.figures[fk]+'" alt="'+ttl+'" data-zoom="'+fk+'" data-title="'+ttl+'"></div>'+
        '<div class="fig-foot"><span>'+m.shortNote+'</span><span class="hint">高值红 / 低值蓝 · 点击放大</span></div>'+
      '</article>';
    }).join('');
    setFoot(meta.slideIdx,'CatBoost 折外 SHAP（n=80）· 保留原始科研蜂群图（B4 为分类色）；上方彩条为 ABCD 类别有符号求和后归一化贡献。横截面关联，非因果。');
  }else if(view==='1km'||view==='5km'){
    const m=meta[view],other=view==='1km'?'5km':'1km',fk=t+'_'+view+'_all',ttl=meta.day+' '+m.title+' · 原始 22 项 SHAP 蜂群图';
    body.className='stage-body focus';
    body.innerHTML=
      '<article class="fig-card">'+
        '<div class="fig-head"><div class="fig-title"><strong>'+m.title+'</strong><span>原始 22 项 SHAP 蜂群图（单尺度放大）</span></div><div class="card-actions"><button class="mini-btn" data-shap-focus="'+other+'">切至 '+other.replace('km',' km')+'</button><button class="mini-btn" data-zoom="'+fk+'" data-title="'+ttl+'">灯箱 / 新窗口 ↗</button></div></div>'+
        '<div class="fig-canvas"><img src="'+D.figures[fk]+'" alt="'+ttl+'" data-zoom="'+fk+'" data-title="'+ttl+'"></div>'+
      '</article>'+
      '<aside class="companion">'+
        '<div class="comp-head"><h2>'+m.title+' · 贡献结构伴读</h2><span>ABCD 类别贡献 + 全部 22 项单指标份额</span></div>'+
        bigStripHtml(t,view)+
        '<div class="comp-note">'+m.deepNote+'</div>'+
        '<div class="bars-wrap">'+shapBarsHtml(t,view)+'</div>'+
      '</aside>';
    setFoot(meta.slideIdx,'当前为 '+m.title+' 精读视图 · 左侧展示单尺度放大原始蜂群图，右侧同步对照 ABCD 组贡献与 22 项单指标份额；按 1–4 键可切换视图。');
  }else{
    body.className='stage-body grid2';
    body.innerHTML=['1km','5km'].map(sc=>{
      const m=meta[sc];
      return '<article class="bars-card">'+
        '<div class="comp-head"><h2>'+m.title+'</h2><span>平均绝对 SHAP 贡献份额（22 项全览）</span></div>'+
        bigStripHtml(t,sc)+
        '<div class="bars-wrap">'+shapBarsHtml(t,sc)+'</div>'+
        '<div class="comp-note" style="padding:6px 10px;font-size:13px">'+m.shortNote+'</div>'+
      '</article>';
    }).join('');
    setFoot(meta.slideIdx,'条形图对比视图 · 顶部彩条为 ABCD 组贡献率（先对每家指标有符号求和再取平均幅度归一化），下方为单指标平均绝对 SHAP 份额（双尺度统一比例尺）。');
  }
}
for(const t of ['Y1','Y2']){
  $('shapTabs'+t).onclick=e=>{const b=e.target.closest('[data-v]');if(b){state.shapView[t]=b.dataset.v;renderShap(t)}};
  $('shapBody'+t).addEventListener('click',e=>{const b=e.target.closest('[data-shap-focus]');if(b){state.shapView[t]=b.dataset.shapFocus;renderShap(t)}});
}

// P12 & P15 Commercial Grades (summary + 4 subgroup enlarged dual/single views)
function gradeQuickCardsHtml(t){
  return '<div class="grade-strip">'+grades.map((gr,idx)=>{
    const k=gradeKeys[idx];
    const lineFor=sc=>{
      const rows=D.grades.filter(x=>x.target===t&&x.scale===sc&&x.level_label===gr).sort((a,b)=>a.group.localeCompare(b.group));
      const top=rows.slice().sort((a,b)=>b.group_share-a.group_share)[0];
      return '<div class="grade-bar-line"><span class="gs">'+sc.replace('km','k')+'</span><span class="gtrack">'+rows.map(r=>'<i style="width:'+(r.group_share*100).toFixed(1)+'%;background:'+colors[r.group]+'"></i>').join('')+'</span><span class="gtop">'+(top?top.group+' '+percent(top.group_share):'—')+'</span></div>';
    };
    const nSample=D.grades.find(x=>x.target===t&&x.scale==='1km'&&x.level_label===gr)?.n||'—';
    return '<button class="grade-card" data-jump-grade="'+k+'" title="点击进入'+gr+'分等级原图">'+
      '<div class="grade-card-top"><strong>'+gr+'</strong><span>n = '+nSample+' · 查看蜂群 ↗</span></div>'+
      '<div class="grade-mini-bars">'+lineFor('1km')+lineFor('5km')+'</div>'+
    '</button>';
  }).join('')+'</div>';
}
function renderGrades(t){
  const k=state.gradeView[t], focus=state.gradeFocus[t], body=$('gradeBody'+t);
  const day=t==='Y1'?'工作日':'周末', slideIdx=t==='Y1'?11:14;
  $('gradeTabs'+t).querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.k===k));
  if(k==='summary'){
    body.className='stage-body';
    const noteText=t==='Y1'
      ?'<b>工作日等级观察：</b>1 km 国际级 D 类达 41.6%；5 km 社区级与地区级 C 类分别达 44.4% 与 45.0%。同一去 B4 模型（21 项输入）按等级汇总，非分拆训练；国际级仅 14 家，避免过度外推。'
      :'<b>周末等级观察：</b>1 km 社区级 A 类达 32.3%、国际级 D 类达 43.3%；5 km 地区级 C 类 35.7%、市级 A 类高达 42.7%。同一去 B4 模型按等级汇总；国际级仅 14 家，避免过度外推。';
    body.innerHTML=
      '<article class="fig-card" style="flex:1">'+
        '<div class="fig-head"><div class="fig-title"><strong>'+day+' · 四商业等级 ABCD 组解释贡献总览</strong><span>1 km 与 5 km 人流密度 · 原始科研图（点击可放大或新窗口打开）</span></div><div class="card-actions"><button class="mini-btn" data-zoom="'+t+'_groups" data-title="'+day+'各商业等级四组解释贡献">放大 / 新窗口 ↗</button></div></div>'+
        '<div class="fig-canvas"><img src="'+D.figures[t+'_groups']+'" alt="'+day+'各商业等级四组解释贡献" data-zoom="'+t+'_groups" data-title="'+day+'各商业等级四组解释贡献"></div>'+
      '</article>'+
      gradeQuickCardsHtml(t)+
      '<div class="note sci" style="padding:7px 12px;font-size:13.5px">'+noteText+'</div>';
    setFoot(slideIdx,'来源：figures/groups/group_importance_without_b4.csv（n=80）；点击下方任一等级卡片或按 2–5 键可直接查看对应分等级 1 km / 5 km 原始蜂群图。');
    return;
  }
  const idx=gradeKeys.indexOf(k), gLabel=grades[idx];
  const nSample=D.grades.find(x=>x.target===t&&x.scale==='1km'&&x.level_label===gLabel)?.n||'—';
  const gradeMiniStrip=sc=>{
    const rows=D.grades.filter(x=>x.target===t&&x.scale===sc&&x.level_label===gLabel).sort((a,b)=>a.group.localeCompare(b.group));
    return '<div class="mini-strip" style="max-width:300px">'+rows.map(r=>'<span style="width:'+(r.group_share*100).toFixed(2)+'%;background:'+colors[r.group]+'"><i>'+r.group+' '+percent(r.group_share)+'</i></span>').join('')+'</div>';
  };
  if(focus==='1km'||focus==='5km'){
    const other=focus==='1km'?'5km':'1km',fk=t+'_'+focus+'_'+k,ttl=day+' '+focus.replace('km',' km')+' · '+gLabel+'原始 SHAP 蜂群图';
    const rows=D.grades.filter(x=>x.target===t&&x.scale===focus&&x.level_label===gLabel).sort((a,b)=>b.group_share-a.group_share);
    body.className='stage-body focus';
    body.innerHTML=
      '<article class="fig-card">'+
        '<div class="fig-head"><div class="fig-title"><strong>'+focus.replace('km',' km')+' · '+gLabel+'（n='+nSample+'）</strong><span>单尺度放大</span></div><div class="card-actions"><button class="mini-btn" data-gf="'+other+'">切至 '+other.replace('km',' km')+'</button><button class="mini-btn" data-gf="">返回双尺度</button><button class="mini-btn" data-zoom="'+fk+'" data-title="'+ttl+'">灯箱 ↗</button></div></div>'+
        '<div class="fig-canvas"><img src="'+D.figures[fk]+'" alt="'+ttl+'" data-zoom="'+fk+'" data-title="'+ttl+'"></div>'+
      '</article>'+
      '<aside class="companion">'+
        '<div class="comp-head"><h2>'+day+' · '+gLabel+'（'+focus.replace('km',' km')+'）</h2><span>同模型子组统计 · n = '+nSample+'</span></div>'+
        '<div class="group-big">'+D.grades.filter(x=>x.target===t&&x.scale===focus&&x.level_label===gLabel).sort((a,b)=>a.group.localeCompare(b.group)).map(r=>'<span style="width:'+(r.group_share*100).toFixed(2)+'%;background:'+colors[r.group]+'">'+(r.group_share>=0.19?r.group+' '+groupNames[r.group]+' '+percent(r.group_share):r.group+' '+percent(r.group_share))+'</span>').join('')+'</div>'+
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:4px">'+rows.map(r=>'<div class="kpi-card" style="padding:12px 14px;border-left-color:'+colors[r.group]+'"><div class="eyebrow">'+r.group+' '+groupNames[r.group]+'</div><div class="big small" style="color:'+colors[r.group]+'">'+percent(r.group_share)+'</div><div class="tiny">组贡献占比</div></div>').join('')+'</div>'+
        '<div class="comp-note" style="margin-top:auto"><strong>解读提示：</strong>当前子组为去除 B4 后的同一预测模型（21 项输入）在 '+gLabel+' 样本（n='+nSample+'）上的折外 SHAP 分布，并非单独重训子模型。红点为特征高值、蓝点为低值。'+(gLabel==='国际级'?' 国际级仅 14 家，应避免过度外推。':'')+'</div>'+
      '</aside>';
    setFoot(slideIdx,'当前为 '+gLabel+' '+focus.replace('km',' km')+' 单图精读视图 · 右侧同步展示该子组 ABCD 贡献占比；按 1 键返回四等级总览。');
    return;
  }
  body.className='stage-body grid2';
  body.innerHTML=['1km','5km'].map(sc=>{
    const fk=t+'_'+sc+'_'+k,ttl=day+' '+sc.replace('km',' km')+' · '+gLabel+'原始 SHAP 蜂群图';
    return '<article class="fig-card">'+
      '<div class="fig-head"><div class="fig-title"><strong>'+sc.replace('km',' km')+' · '+gLabel+'</strong><span>n='+nSample+'</span></div>'+gradeMiniStrip(sc)+'<div class="card-actions"><button class="mini-btn" data-gf="'+sc+'">单图精读</button><button class="mini-btn" data-zoom="'+fk+'" data-title="'+ttl+'">放大</button></div></div>'+
      '<div class="fig-canvas"><img src="'+D.figures[fk]+'" alt="'+ttl+'" data-zoom="'+fk+'" data-title="'+ttl+'"></div>'+
      '<div class="fig-foot"><span>同一去 B4 模型（21 项输入）的 <b>'+gLabel+'</b> 子组蜂群；'+(gLabel==='国际级'?'样本仅 14 家，慎防外推。':'高值红 / 低值蓝。')+'</span><span class="hint">点击原图放大</span></div>'+
    '</article>';
  }).join('');
  setFoot(slideIdx,'分等级双尺度视图 · 仍使用同一去 B4 预测模型（21 项输入）；点击卡片「单图精读」可进一步单尺度放大对照。');
}
for(const t of ['Y1','Y2']){
  $('gradeTabs'+t).onclick=e=>{const b=e.target.closest('[data-k]');if(b){state.gradeView[t]=b.dataset.k;state.gradeFocus[t]=null;renderGrades(t)}};
  $('gradeBody'+t).addEventListener('click',e=>{
    const jb=e.target.closest('[data-jump-grade]');if(jb){state.gradeView[t]=jb.dataset.jumpGrade;state.gradeFocus[t]=null;renderGrades(t);return}
    const gf=e.target.closest('[data-gf]');if(gf){state.gradeFocus[t]=gf.dataset.gf||null;renderGrades(t)}
  });
}

// P13 & P16 Interactions (4 views: default enlarged scatter, enlarged dual matrix, 1km matrix+scatter, 5km matrix+scatter)
function drawSingleInteractionScatter(o,canvasId,tipId,statsId,quadId){
  const xs=o.values.map(x=>x[0]),ys=o.values.map(x=>x[1]),xmed=median(xs),ymed=median(ys);
  const max=Math.max(...o.values.map(x=>Math.abs(x[3])),1e-6);
  const meanAbs=o.values.reduce((s,x)=>s+Math.abs(x[3]),0)/o.values.length;
  const meanSig=o.values.reduce((s,x)=>s+x[3],0)/o.values.length;
  const c=$(canvasId);
  const fx=units[o.u]==='%'?100:1, fy=units[o.v]==='%'?100:1;
  const xlo=Math.min(...xs)*fx, xhi=Math.max(...xs)*fx, ylo=Math.min(...ys)*fy, yhi=Math.max(...ys)*fy;
  const {ctx,xx,yy}=scatterAxes(
    c,
    names[o.u]+(units[o.u]?'（'+units[o.u]+'）':''),
    names[o.v]+(units[o.v]?'（'+units[o.v]+'）':''),
    [Math.max(0,xlo-(xhi-xlo)*.05),xhi+(xhi-xlo)*.05],
    [Math.max(0,ylo-(yhi-ylo)*.05),yhi+(yhi-ylo)*.05]
  );
  ctx.setLineDash([4,4]);ctx.strokeStyle='#62786b';ctx.lineWidth=1.2;
  ctx.beginPath();ctx.moveTo(xx(xmed*fx),yy(ylo));ctx.lineTo(xx(xmed*fx),yy(yhi));ctx.moveTo(xx(xlo),yy(ymed*fy));ctx.lineTo(xx(xhi),yy(ymed*fy));ctx.stroke();
  ctx.setLineDash([]);
  const groups={'低 × 高':[],'高 × 高':[],'低 × 低':[],'高 × 低':[]};
  for(const v of o.values){
    circle(ctx,xx(v[0]*fx),yy(v[1]*fy),3.2+Math.sqrt(Math.abs(v[3])/max)*6.2,v[3]>=0?'#ca3958C2':'#246bb3C2','#fff');
    groups[(v[0]>=xmed?'高':'低')+' × '+(v[1]>=ymed?'高':'低')].push(v);
  }
  $(statsId).innerHTML='<div>平均绝对交互<strong>'+nfmt(meanAbs,1)+'</strong></div><div>平均有符号交互<strong>'+nfmt(meanSig,1)+'</strong></div><div>正 / 负样本数<strong>'+o.values.filter(v=>v[3]>0).length+' / '+o.values.filter(v=>v[3]<0).length+'</strong></div>';
  $(quadId).innerHTML=Object.entries(groups).map(([k,a])=>'<div class="quadcell"><div>'+k+' <small>n='+a.length+' · 平均交互 '+nfmt(a.reduce((s,v)=>s+v[3],0)/a.length,1)+'</small></div><b>'+nfmt(median(a.map(v=>v[2])))+'</b></div>').join('');
  c.onmousemove=e=>{
    const p=getEvent(e,c),hit=o.values.find(v=>Math.hypot(p[0]-xx(v[0]*fx),p[1]-yy(v[1]*fy))<10);
    if(hit) tip(tipId,c,e,'<b>'+esc(hit[4])+'</b><br>人流密度：'+nfmt(hit[2])+' 人/ha<br>交互值：'+nfmt(hit[3],1));
    else hide(tipId);
  };
  c.onmouseleave=()=>hide(tipId);
}

function interactionCardHtml(o,t,i,cw,ch){
  return '<article class="interact-card">'+
    '<div class="panel-head" style="margin-bottom:0;padding-bottom:6px"><strong>'+o.scale.replace('km',' km')+' · '+esc(names[o.u])+' × '+esc(names[o.v])+'</strong><span>80 家真实 X 值 · 红正蓝负交互</span></div>'+
    '<div class="interact-canvas-wrap"><canvas width="'+cw+'" height="'+ch+'" id="int'+t+i+'"></canvas><div class="tooltip" id="intTip'+t+i+'"></div></div>'+
    '<div class="interact-stats" id="intStats'+t+i+'"></div>'+
    '<div class="tiny" style="margin-bottom:-4px">四象限实际人流密度中位数（人/公顷）</div>'+
    '<div class="quadgrid" id="quad'+t+i+'"></div>'+
  '</article>';
}

function renderInteraction(t){
  const view=state.interView[t],body=$('interBody'+t),day=t==='Y1'?'工作日':'周末',slideIdx=t==='Y1'?12:15;
  const list=D.interactions.filter(x=>x.target===t);
  $('interTabs'+t).querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.v===view));

  if(view==='scatter'){
    body.className='stage-body grid2';
    body.innerHTML=list.map((o,i)=>interactionCardHtml(o,t,i,726,455)).join('');
    list.forEach((o,i)=>drawSingleInteractionScatter(o,'int'+t+i,'intTip'+t+i,'intStats'+t+i,'quad'+t+i));
    setFoot(slideIdx,'重点交互有符号散点（n=80）· 红色正向交互、蓝色负向交互，点面积反映交互幅度，虚线为双变量中位数；不可解释为因果。按 2–4 键查看 22×22 原始交互矩阵。');
  }else if(view==='matrix'){
    body.className='stage-body grid2';
    body.innerHTML=['1km','5km'].map(sc=>{
      const fk=t+'_'+sc+'_interaction',ttl=day+' '+sc.replace('km',' km')+' · 原始 22×22 SHAP 交互矩阵';
      return '<article class="fig-card">'+
        '<div class="fig-head"><div class="fig-title"><strong>'+sc.replace('km',' km')+' · 22×22 交互强度矩阵</strong><span>平均绝对交互值</span></div><div class="card-actions"><button class="mini-btn" data-iv="'+sc+'">矩阵+散点对照</button><button class="mini-btn" data-zoom="'+fk+'" data-title="'+ttl+'">放大</button></div></div>'+
        '<div class="fig-canvas"><img src="'+D.figures[fk]+'" alt="'+ttl+'" data-zoom="'+fk+'" data-title="'+ttl+'"></div>'+
        '<div class="fig-foot"><span>色块深浅表示平均绝对交互强度（不区分正负方向），正负关系请对照重点交互散点。</span><span class="hint">点击放大</span></div>'+
      '</article>';
    }).join('');
    setFoot(slideIdx,'原始 22×22 交互矩阵 · 矩阵颜色反映平均绝对交互强度，不代表正负方向；按 3/4 键可矩阵与重点散点同屏对照。');
  }else{
    const sc=view,other=sc==='1km'?'5km':'1km',fk=t+'_'+sc+'_interaction',ttl=day+' '+sc.replace('km',' km')+' · 原始 22×22 SHAP 交互矩阵';
    const idx=list.findIndex(x=>x.scale===sc), o=list[idx>=0?idx:0];
    body.className='stage-body focus-wide';
    body.innerHTML=
      '<article class="fig-card">'+
        '<div class="fig-head"><div class="fig-title"><strong>'+sc.replace('km',' km')+' · 22×22 交互矩阵（放大）</strong><span>平均绝对交互强度</span></div><div class="card-actions"><button class="mini-btn" data-iv="'+other+'">切至 '+other.replace('km',' km')+'</button><button class="mini-btn" data-zoom="'+fk+'" data-title="'+ttl+'">灯箱 / 新窗口 ↗</button></div></div>'+
        '<div class="fig-canvas"><img src="'+D.figures[fk]+'" alt="'+ttl+'" data-zoom="'+fk+'" data-title="'+ttl+'"></div>'+
      '</article>'+
      interactionCardHtml(o,t,0,610,420);
    drawSingleInteractionScatter(o,'int'+t+'0','intTip'+t+'0','intStats'+t+'0','quad'+t+'0');
    setFoot(slideIdx,'当前为 '+sc.replace('km',' km')+' 交互矩阵与重点交互散点同屏对照视图；按 1–4 键可自由切换视图。');
  }
}
for(const t of ['Y1','Y2']){
  $('interTabs'+t).onclick=e=>{const b=e.target.closest('[data-v]');if(b){state.interView[t]=b.dataset.v;renderInteraction(t)}};
  $('interBody'+t).addEventListener('click',e=>{const b=e.target.closest('[data-iv]');if(b){state.interView[t]=b.dataset.iv;renderInteraction(t)}});
}

function renderStudy(i){
  rendered.add(i);
  if(i===0) drawCover();
  else if(i===1) heatDraw();
  else if(i===2) brandRender();
  else if(i===3) dwellRender();
  else if(i>=4&&i<=7) mapFns['ABCD'[i-4]]();
  else if(i===8) foldFigure();
  else if(i===9) renderModel();
  else if(i===10||i===13) renderShap(i===10?'Y1':'Y2');
  else if(i===11||i===14) renderGrades(i===11?'Y1':'Y2');
  else if(i===12||i===15) renderInteraction(i===12?'Y1':'Y2');
}

window.addEventListener('beforeprint',()=>{
  for(let k=0;k<titles.length;k++) if(!rendered.has(k)) renderStudy(k);
});
route();
