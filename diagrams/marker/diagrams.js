/* marker「马克笔手账」风格图解：财经科普短视频讲解页（上下分屏版面） */
(function () {
  'use strict';
  const L = { W:1080, H:1920, title:{x:96,y:96,w:888,h:120}, content:{x:96,y:250,w:888,h:820}, note:{x:96,y:1082,w:888,h:44}, video:{x:0,y:1150,w:1080,h:770}, caption:{x:88,y:1460,w:904,h:230} };
  const INK='#2B2622', PAPER='#FCF8EF', CORAL='#EE8A72', MUST='#F2C14E', SAGE='#9CC5A1', SKY='#8FC1D9', PINK='#F8B4C0', YEL='#F7E06B', RED='#D9503F', GREEN='#3E9A62', SOFT='#5A4F48', CARD='#FFFDF8';
  const FY = '"Microsoft YaHei","PingFang SC",sans-serif', FK = '"KaiTi","STKaiti","Microsoft YaHei","PingFang SC",sans-serif';

  let SEED = 7;
  const cache = new Map();

  /* ---------- 确定性随机 ---------- */
  function sid(s){ let h=2166136261; for (let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h|0; }
  function hash(a, b){
    let h = Math.imul(a|0, 374761393) + Math.imul(b|0, 668265263) + SEED*974711;
    h = (h ^ (h>>>13)) >>> 0; h = Math.imul(h, 1274126177); return ((h ^ (h>>>16)) >>> 0) / 4294967296;
  }
  function noise(id, x){ const i=Math.floor(x), f=x-i, a=hash(id,i), b=hash(id,i+1), u=f*f*(3-2*f); return (a+(b-a)*u)*2-1; }

  /* ---------- 缓动 / 时间 ---------- */
  function seg(t,a,b){ return Math.max(0, Math.min(1, (t-a)/(b-a))); }
  const eo3 = p => 1-Math.pow(1-p,3), ei3 = p => p*p*p;
  const eio3 = p => p<.5 ? 4*p*p*p : 1-Math.pow(-2*p+2,3)/2;
  const eob = p => { const c1=1.70158, c3=c1+1; return 1+c3*Math.pow(p-1,3)+c1*Math.pow(p-1,2); };
  const eBounce = p => { const n=7.5625, d=2.75; if (p<1/d) return n*p*p; if (p<2/d) return n*(p-=1.5/d)*p+.75; if (p<2.5/d) return n*(p-=2.25/d)*p+.9375; return n*(p-=2.625/d)*p+.984375; };
  /* 本镜太短时整体提速，保证所有动作在 dur-0.45 前完成 */
  function clock(t, o, tend){ const d=(o&&o.dur)||0; const k=(d && d-0.45<tend)? tend/Math.max(0.5,d-0.45) : 1; return t*k; }
  function pop(t,t0,d){ const p=seg(t,t0,t0+d); return { p, s: p>=1?1:eob(p), a: Math.min(1, seg(t,t0,t0+d*0.6)) }; }
  function withPop(ctx,t,t0,d,cx,cy,fn,rot){ const pp=pop(t,t0,d); if (pp.p<=0) return; ctx.save(); ctx.globalAlpha*=pp.a; ctx.translate(cx,cy); if (rot) ctx.rotate(rot); ctx.scale(pp.s,pp.s); ctx.translate(-cx,-cy); fn(); ctx.restore(); }

  /* ---------- 手绘形状 ---------- */
  function densify(pts, step){
    const out=[pts[0].slice()];
    for (let i=1;i<pts.length;i++){ const q=pts[i-1], p=pts[i], dx=p[0]-q[0], dy=p[1]-q[1], n=Math.max(1, Math.ceil(Math.hypot(dx,dy)/step));
      for (let k=1;k<=n;k++) out.push([q[0]+dx*k/n, q[1]+dy*k/n]); }
    return out;
  }
  function mkRaw(pts, id, amp, closed){
    const n=pts.length, p=new Array(n), cum=new Array(n); let len=0;
    let per=0; for (let i=0;i<n;i++){ const a=pts[i], b=pts[(i+1)%n]; per+=Math.hypot(b[0]-a[0], b[1]-a[1]); }
    const P=Math.max(3, Math.round(per/70));
    for (let i=0;i<n;i++){
      const a=pts[closed?(i-1+n)%n:Math.max(0,i-1)], b=pts[closed?(i+1)%n:Math.min(n-1,i+1)];
      let tx=b[0]-a[0], ty=b[1]-a[1]; const m=Math.hypot(tx,ty)||1; tx/=m; ty/=m;
      const lo = closed ? noise(id, ((i/n)*P)) : noise(id, i*0.09);
      const off = amp*(0.8*lo + 0.5*(hash(id, i*311+7)-0.5));
      p[i]=[pts[i][0]-ty*off, pts[i][1]+tx*off];
      if (i){ len+=Math.hypot(p[i][0]-p[i-1][0], p[i][1]-p[i-1][1]); } cum[i]=len;
    }
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for (const q of p){ x0=Math.min(x0,q[0]); y0=Math.min(y0,q[1]); x1=Math.max(x1,q[0]); y1=Math.max(y1,q[1]); }
    return { p, cum, total:len, closed:!!closed, bb:[x0,y0,x1,y1] };
  }
  function shape(key, build){ const k=SEED+':'+key; let s=cache.get(k); if (!s){ if (cache.size>900) cache.clear(); s=build(); cache.set(k,s); } return s; }
  function mk(key, pts, amp, closed){ const id=sid(key); return shape(key, ()=>mkRaw(densify(pts,7), id, amp, closed)); }
  function at(s, k){
    const T=s.total; if (s.closed) k=((k%T)+T)%T; else k=Math.max(0, Math.min(T,k));
    const c=s.cum, p=s.p, n=p.length; let lo=0, hi=n-1;
    while (lo<hi){ const m=(lo+hi)>>1; if (c[m]<k) lo=m+1; else hi=m; }
    if (lo===0) return p[0]; const a=p[lo-1], b=p[lo], d=(k-c[lo-1])/((c[lo]-c[lo-1])||1);
    return [a[0]+(b[0]-a[0])*d, a[1]+(b[1]-a[1])*d];
  }
  function p2d(s){
    if (s.pd) return s.pd; const q=s.p, p=new Path2D(); p.moveTo(q[0][0],q[0][1]);
    for (let i=1;i<q.length;i++) p.lineTo(q[i][0],q[i][1]); if (s.closed) p.closePath(); s.pd=p; return p;
  }
  function tracePath(ctx, s, from, to){ let k=from; const a=at(s,k); ctx.moveTo(a[0],a[1]); while (k+6<to){ k+=6; const q=at(s,k); ctx.lineTo(q[0],q[1]); } const b=at(s,to); ctx.lineTo(b[0],b[1]); }
  function strokeS(ctx, s, prog, w, col, alpha, over){
    if (prog<=0 || !s) return;
    ctx.save(); ctx.lineCap='round'; ctx.lineJoin='round'; ctx.lineWidth=w; ctx.strokeStyle=col; if (alpha!=null) ctx.globalAlpha*=alpha;
    if (prog>=1){
      /* 画完的笔画直接走缓存的 Path2D */
      ctx.stroke(p2d(s));
      if (s.closed){ const ov=over? Math.min(over, s.total*0.5) : 0;
        if (ov){ if (!s.ov){ const p=new Path2D(), a=at(s,0); p.moveTo(a[0],a[1]); let k=0; while (k+6<ov){ k+=6; const q=at(s,k); p.lineTo(q[0],q[1]); } const b=at(s,ov); p.lineTo(b[0],b[1]); s.ov=p; } ctx.stroke(s.ov); } }
      else { const T=s.total, a=at(s,0), b=at(s,6), e=at(s,T), e2=at(s,T-6); let dx=b[0]-a[0], dy=b[1]-a[1], m=Math.hypot(dx,dy)||1;
        ctx.beginPath(); ctx.moveTo(a[0]-dx/m*4, a[1]-dy/m*4); ctx.lineTo(a[0],a[1]); ctx.moveTo(e[0],e[1]);
        dx=e[0]-e2[0]; dy=e[1]-e2[1]; m=Math.hypot(dx,dy)||1; ctx.lineTo(e[0]+dx/m*4, e[1]+dy/m*4); ctx.stroke(); }
    } else { ctx.beginPath(); tracePath(ctx, s, 0, s.total*prog); ctx.stroke(); }
    ctx.restore();
  }
  /* 马克笔排线：按透明度分桶，每桶一条缓存好的 Path2D */
  function streaks(s, ang){
    const k=Math.round(ang*100); let st=s.st; if (!st) st=s.st={}; let b=st[k]; if (b) return b;
    const bb=s.bb, cx=(bb[0]+bb[2])/2, cy=(bb[1]+bb[3])/2, R=Math.hypot(bb[2]-bb[0], bb[3]-bb[1])/2+12;
    const dx=Math.cos(ang), dy=Math.sin(ang), nx=-dy, ny=dx, id=sid('streak'), map=new Map();
    for (let q=-R;q<=R;q+=19){ const a=Math.round((0.18+0.3*hash(id, Math.round(q)))*20)/20; let p=map.get(a); if (!p){ p=new Path2D(); map.set(a,p); }
      p.moveTo(cx+nx*q-dx*R, cy+ny*q-dy*R); p.lineTo(cx+nx*q+dx*R, cy+ny*q+dy*R); }
    b=[]; map.forEach((p,a)=>b.push({p, a})); st[k]=b; return b;
  }
  /* 带排线的马克笔填色：每个（形状, 颜色, 透明度, 方向）只光栅化一次，之后每帧一次 drawImage（不再每帧 clip + 画排线） */
  const fillCache=new WeakMap();
  function fillS(ctx, s, col, alpha, ang){
    if (!s || alpha<=0) return; const pd=p2d(s);
    if (ang==null){ ctx.save(); ctx.fillStyle=col; ctx.globalAlpha*=alpha; ctx.fill(pd); ctx.restore(); return; }
    const k=col+'|'+alpha+'|'+ang; let m=fillCache.get(s); if (!m){ m=new Map(); fillCache.set(s,m); }
    let sp=m.get(k);
    if (!sp){
      const bb=s.bb, x=Math.floor(bb[0]-10), y=Math.floor(bb[1]-10), w=Math.ceil(bb[2]-bb[0]+20), h=Math.ceil(bb[3]-bb[1]+20);
      const cv=document.createElement('canvas'); cv.width=w; cv.height=h; const c=cv.getContext('2d'); c.translate(-x,-y);
      c.fillStyle=col; c.globalAlpha=alpha; c.fill(pd); c.save(); c.clip(pd); c.lineCap='round'; c.lineWidth=15; c.strokeStyle=col;
      const b=streaks(s,ang); for (let i=0;i<b.length;i++){ c.globalAlpha=alpha*b[i].a; c.stroke(b[i].p); } c.restore();
      sp={cv,x,y,w,h}; m.set(k,sp);
    }
    ctx.drawImage(sp.cv, sp.x, sp.y, sp.w, sp.h);
  }
  function clipS(ctx, s){ ctx.clip(p2d(s)); }
  /* 基础点集 */
  function arcP(cx,cy,r,a0,a1){ const n=Math.max(6, Math.round(Math.abs(a1-a0)*r/6)), o=[]; for (let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; o.push([cx+Math.cos(a)*r, cy+Math.sin(a)*r]); } return o; }
  function ellipsePts(cx,cy,rx,ry,a0,a1){ const n=Math.max(10, Math.round(Math.abs(a1-a0)*Math.max(rx,ry)/6)), o=[]; for (let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; o.push([cx+Math.cos(a)*rx, cy+Math.sin(a)*ry]); } return o; }
  function rrectPts(x,y,w,h,r){ return [[x+r,y],[x+w-r,y]].concat(arcP(x+w-r,y+r,r,-Math.PI/2,0), [[x+w,y+h-r]], arcP(x+w-r,y+h-r,r,0,Math.PI/2), [[x+r,y+h]], arcP(x+r,y+h-r,r,Math.PI/2,Math.PI), [[x,y+r]], arcP(x+r,y+r,r,Math.PI,Math.PI*1.5)); }
  function circlePts(r){ return arcP(0,0,r,-Math.PI/2,Math.PI*1.5); }
  function ticketPts(w,h,sx){ const nr=17, r=16; return [[r,0],[sx-nr,0]].concat(arcP(sx,0,nr,Math.PI,0), [[w-r,0]], arcP(w-r,r,r,-Math.PI/2,0), [[w,h-r]], arcP(w-r,h-r,r,0,Math.PI/2), [[sx+nr,h]], arcP(sx,h,nr,0,-Math.PI), [[r,h]], arcP(r,h-r,r,Math.PI/2,Math.PI), [[0,r]], arcP(r,r,r,Math.PI,Math.PI*1.5)); }
  function splineP(c, n){
    const o=[]; for (let i=0;i<c.length-1;i++){ const p0=c[Math.max(0,i-1)], p1=c[i], p2=c[i+1], p3=c[Math.min(c.length-1,i+2)];
      for (let k=0;k<n;k++){ const u=k/n, u2=u*u, u3=u2*u; o.push([0.5*((2*p1[0])+(-p0[0]+p2[0])*u+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*u2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*u3), 0.5*((2*p1[1])+(-p0[1]+p2[1])*u+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*u2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*u3)]); } }
    o.push(c[c.length-1].slice()); return o;
  }
  function wavePts(x0,y0,len,amp,per,ph){ const o=[]; for (let x=0;x<=len;x+=6) o.push([x0+x, y0+Math.sin((x/per)*Math.PI*2+ph)*amp]); return o; }
  function arrowDownPts(x,y,w,h,hd){ const h2=w/2; return [[x-h2,y],[x+h2,y],[x+h2,y+h-hd],[x+h2*2.2,y+h-hd],[x,y+h],[x-h2*2.2,y+h-hd],[x-h2,y+h-hd]]; }
  function arrowRightPts(x,y,w,h,hd){ const h2=h/2; return [[x,y-h2],[x+w-hd,y-h2],[x+w-hd,y-h2*2.2],[x+w,y],[x+w-hd,y+h2*2.2],[x+w-hd,y+h2],[x,y+h2]]; }

  /* ---------- 文字 ---------- */
  function fontStr(size, weight, fam){ return (weight? weight+' ':'')+size+'px '+fam; }
  const measCache=new Map();
  function measure(ctx, str, size, fam, weight){ if (!str) return 0; const k=size+'|'+(weight||'b')+'|'+(fam||FY)+'|'+str; let w=measCache.get(k);
    if (w==null){ ctx.save(); ctx.font=fontStr(size, weight||'bold', fam||FY); w=ctx.measureText(str).width; ctx.restore(); if (measCache.size>4000) measCache.clear(); measCache.set(k,w); }
    return w; }
  function fit(ctx, str, size, maxW, fam, min){ const w=measure(ctx,str,size,fam); return w>maxW ? Math.max(min||size*0.8, Math.floor(size*maxW/w)) : size; }
  function txt(ctx, str, x, y, size, o){
    o=o||{}; if (!str) return; const a=o.alpha==null?1:o.alpha; if (a<=0) return;
    ctx.save(); ctx.font=fontStr(size, o.weight||'bold', o.fam||FY); ctx.textAlign=o.align||'left'; ctx.textBaseline=o.baseline||'alphabetic';
    const clip=(o.rev!=null && o.rev<1), w=clip? ctx.measureText(str).width : 0; ctx.globalAlpha*=a; ctx.fillStyle=o.col||INK;
    if (o.rot){ ctx.translate(x,y); ctx.rotate(o.rot); x=0; y=0; }
    if (o.rev!=null && o.rev<1){ const x0=ctx.textAlign==='center'? x-w/2 : ctx.textAlign==='right'? x-w : x; ctx.beginPath(); ctx.rect(x0-6, y-size*1.3, (w+12)*o.rev, size*1.8); ctx.clip(); }
    ctx.fillText(str,x,y);
    if (o.fat){ ctx.lineJoin='round'; ctx.lineWidth=o.fat; ctx.strokeStyle=o.col||INK; ctx.strokeText(str,x,y); }
    ctx.restore();
  }
  function numW(ctx, str, size){ const adv=measure(ctx,'0',size)*1.03, dot=measure(ctx,'.',size)*0.62; let tot=0; for (const ch of str) tot+= ch==='.'?dot:adv; return tot; }
  function num(ctx, str, x, y, size, o){
    o=o||{}; str=String(str==null?'':str); if (!str) return 0;
    const adv=measure(ctx,'0',size)*1.03, dot=measure(ctx,'.',size)*0.62; let tot=0; for (const ch of str) tot+= ch==='.'?dot:adv;
    const x0=o.align==='center'? x-tot/2 : x; const clip=(o.rev!=null && o.rev<1);
    if (clip){ ctx.save(); ctx.beginPath(); ctx.rect(x0-10, y-size*1.1, (tot+20)*o.rev, size*1.6); ctx.clip(); }
    let cx=x0, i=0;
    for (const ch of str){ const w=ch==='.'?dot:adv; const id=sid('n'+(o.id||'')+i);
      txt(ctx, ch, cx+w/2+(ch==='.'?-size*0.05:0), y+(hash(id,3)-.5)*size*0.035, size, {align:'center', col:o.col, alpha:o.alpha, rot:(hash(id,5)-.5)*0.07}); cx+=w; i++; }
    if (clip) ctx.restore(); return tot;
  }
  function hl(ctx, cx, cy, w, h, col, prog, id){
    if (prog<=0) return; const key='hl'+id+':'+Math.round(w)+':'+Math.round(h);
    const s=shape(key, ()=>{ const n=Math.max(10, Math.round(w/9)), sh=h*0.07, pts=[], hid=sid('hl'+id);
      for (let i=0;i<=n;i++) pts.push([i/n*w, (hash(hid,i)-.5)*3]);
      for (let i=n;i>=0;i--) pts.push([i/n*w+sh, h+(hash(hid,i+99)-.5)*3]);
      return mkRaw(densify(pts,6), hid, 1.1, true); });
    ctx.save(); ctx.globalCompositeOperation='multiply'; ctx.translate(cx-w/2, cy-h/2); ctx.rotate(0.02);
    if (prog<1){ ctx.beginPath(); ctx.rect(-12,-12,(w+24)*prog,h+24); ctx.clip(); }
    fillS(ctx, s, col, 0.78, -0.3); ctx.restore();
  }
  function label(ctx, str, x, y, size, o){
    o=o||{}; if (!str || (o.alpha!=null && o.alpha<=0) || (o.rev!=null && o.rev<=0)) return 0; const w=measure(ctx,str,size,o.fam);
    const x0=o.align==='center'? x-w/2 : o.align==='right'? x-w : x;
    txt(ctx, str, x, y, size, o);
    if (o.hl) hl(ctx, x0+w/2, o.hy==null? y-size*0.33 : o.hy, w+30, size*0.8, o.hl, o.hp==null?1:o.hp, o.id||str);
    return w;
  }
  function stampC(ctx, x, y, r, str, t, t0, col){
    const p=seg(t,t0,t0+0.28); if (p<=0) return; const s=1+(1-eo3(p))*0.9; col=col||RED;
    ctx.save(); ctx.translate(x,y); ctx.rotate(-0.2); ctx.scale(s,s); ctx.globalAlpha*=Math.min(1,p*1.8)*0.9;
    strokeS(ctx, mk('stamp'+r, circlePts(r), 1.8, true), 1, 9, col, 1, 16);
    strokeS(ctx, mk('stamp'+(r-13), circlePts(r-13), 1.4, true), 1, 3, col, 1, 10);
    txt(ctx, str, 0, 0, Math.round(r*0.62), {col, fam:FK, align:'center', baseline:'middle'});
    ctx.restore();
  }
  function stampR(ctx, x, y, w, h, str, size, t, t0, col){
    const p=seg(t,t0,t0+0.28); if (p<=0) return; const s=1+(1-eo3(p))*0.25;
    ctx.save(); ctx.translate(x,y); ctx.rotate(-0.08); ctx.scale(s,s); ctx.globalAlpha*=Math.min(1,p*1.8)*0.94;
    const b=mk('stampR'+w+'x'+h, rrectPts(-w/2,-h/2,w,h,12), 1.8, true); fillS(ctx,b,CARD,0.9,null); strokeS(ctx,b,1,7,col,1,12);
    txt(ctx, str, 0, 0, size, {col, fam:FK, align:'center', baseline:'middle'}); ctx.restore();
  }
  function bar(ctx, key, x, y, w, h, col, alpha, ang){
    if (w<=2 || alpha<=0) return;
    const s=shape(key+':'+Math.round(x)+'_'+Math.round(w), ()=>mkRaw(densify(rrectPts(x,y,w,h,h/2),7), sid(key), 1, true));
    fillS(ctx, s, col, alpha, ang==null?null:ang);
  }

  /* ---------- 小图标（不动的图标预渲染成 2 倍离屏小图，每帧只做一次 drawImage） ---------- */
  const SS=2, sprites=new Map();
  function sprite(key, sc, bx, by, bw, bh, draw){
    key=SEED+':'+key+':'+sc; let sp=sprites.get(key); if (sp) return sp;
    const cv=document.createElement('canvas'), k=sc*SS; cv.width=Math.max(1,Math.ceil(bw*k)); cv.height=Math.max(1,Math.ceil(bh*k));
    const c=cv.getContext('2d'); c.scale(k,k); c.translate(-bx,-by); c.lineCap='round'; c.lineJoin='round'; draw(c);
    sp={cv, x:bx, y:by, w:cv.width/k, h:cv.height/k}; if (sprites.size>160) sprites.clear(); sprites.set(key,sp); return sp;
  }
  function icon(ctx, key, sc, x, y, bx, by, bw, bh, draw){ const sp=sprite(key,sc,bx,by,bw,bh,draw); ctx.drawImage(sp.cv, x+sp.x*sc, y+sp.y*sc, sp.cv.width/SS, sp.cv.height/SS); }
  function ship(ctx, x, y, sc){ icon(ctx,'ship',sc,x,y,-142,-74,284,168,shipDraw); }
  function shipDraw(ctx){
    for (let j=0;j<2;j++) strokeS(ctx, mk('shw'+j, wavePts(-136,70+j*13,272,4,68,j*1.7), 1, false), 1, 5, INK, 0.45);
    const hull=mk('shHull', [[-100,12],[100,12],[76,54],[-84,54]], 1.6, true); fillS(ctx,hull,SKY,.6,.3); strokeS(ctx,hull,1,9,INK,1,12);
    const cols=[MUST,CORAL,SAGE];
    for (let i=0;i<3;i++){ const b=mk('shBox'+i, rrectPts(-70+i*46,-22,40,34,5), 1.1, true); fillS(ctx,b,cols[i],.65,-.6); strokeS(ctx,b,1,6,INK,1,8); }
    strokeS(ctx, mk('shMast', [[72,12],[72,-66]], 1, false), 1, 8, INK);
    const fl=mk('shFlag', [[73,-66],[110,-54],[73,-41]], 1.3, true); fillS(ctx,fl,RED,.7,null); strokeS(ctx,fl,1,6,INK,1,10);
  }
  function parcel(ctx, x, y, sc){ icon(ctx,'parcel',sc,x,y,-56,-46,112,92,parcelDraw); }
  function parcelDraw(ctx){
    const b=mk('pcBox', rrectPts(-50,-40,100,80,7), 1.4, true); fillS(ctx,b,MUST,.6,-.5); strokeS(ctx,b,1,8,INK,1,12);
    const tp=mk('pcTape', rrectPts(-10,-41,20,82,3), 1, true); fillS(ctx,tp,PINK,.65,null);
    strokeS(ctx, mk('pcLid', [[-50,-14],[50,-14]], 1, false), 1, 4, INK, .5);
  }
  function bagDraw(ctx){ const b=mk('bagB', [[-62,-16],[62,-16],[74,74],[-74,74]], 1.6, true); fillS(ctx,b,MUST,.6,-.6); strokeS(ctx,b,1,9,INK,1,12); strokeS(ctx, mk('bagH', arcP(0,-16,34,Math.PI,Math.PI*2), 1.4, false), 1, 9, INK); strokeS(ctx, mk('bagS', [[-58,26],[62,24]], 1, false), 1, 6, CORAL, .9); }
  function cartonDraw(ctx){
    const f=mk('ctF', rrectPts(-70,-20,140,90,5), 1.5, true); const t=mk('ctT', [[-70,-20],[-30,-56],[110,-56],[70,-20]], 1.5, true); const r=mk('ctR', [[70,-20],[110,-56],[110,34],[70,70]], 1.5, true);
    fillS(ctx,f,MUST,.62,-.6); fillS(ctx,t,MUST,.4,.8); fillS(ctx,r,MUST,.3,.2);
    strokeS(ctx,f,1,8,INK,1,10); strokeS(ctx,t,1,8,INK,1,10); strokeS(ctx,r,1,8,INK,1,10);
    strokeS(ctx, mk('ctTape', [[20,-56],[20,-20]], 1, false), 1, 10, PINK, .9);
  }
  function office(ctx, x, y, sc){ icon(ctx,'office',sc,x,y,-104,-154,208,264,officeDraw); }
  function officeDraw(ctx){
    const b=mk('ofB', rrectPts(-80,-100,160,200,8), 1.8, true); fillS(ctx,b,SKY,.5,-.7); strokeS(ctx,b,1,9,INK,1,12);
    strokeS(ctx, mk('ofRoof', [[-94,-100],[94,-100]], 1.4, false), 1, 12, INK); strokeS(ctx, mk('ofAnt', [[44,-100],[44,-146]], 1, false), 1, 6, INK);
    const fl=mk('ofFlag', [[45,-146],[80,-135],[45,-125]], 1.2, true); fillS(ctx,fl,RED,.75,null); strokeS(ctx,fl,1,5,INK);
    for (let i=0;i<2;i++) for (let j=0;j<2;j++){ const w=mk('ofW'+i+j, rrectPts(-58+i*66,-78+j*50,46,34,4), 1, true); fillS(ctx,w,PAPER,.95,null); strokeS(ctx,w,1,5,INK,1,8); }
    const d=mk('ofD', rrectPts(-20,46,40,54,4), 1, true); fillS(ctx,d,MUST,.55,null); strokeS(ctx,d,1,6,INK,1,8);
  }
  function van(ctx, x, y, sc){ icon(ctx,'van',sc,x,y,-134,-66,258,142,vanDraw); }
  function vanDraw(ctx){
    const b=mk('vnB', rrectPts(-124,-56,146,96,10), 1.8, true); const c=mk('vnC', [[20,-56],[82,-56],[114,-14],[114,40],[20,40]], 1.8, true);
    fillS(ctx,b,SKY,.6,-.5); fillS(ctx,c,SKY,.45,-.5); strokeS(ctx,b,1,9,INK,1,12); strokeS(ctx,c,1,9,INK,1,12);
    const w=mk('vnW', [[40,-46],[76,-46],[100,-14],[40,-14]], 1.2, true); fillS(ctx,w,PAPER,.95,null); strokeS(ctx,w,1,5,INK,1,8);
    for (const wx of [-72,72]){ const wh=mk('vnWh', circlePts(21), 1.3, true); ctx.save(); ctx.translate(wx,44); fillS(ctx,wh,INK,.9,null); strokeS(ctx,wh,1,7,INK,1,10); strokeS(ctx, mk('vnWh2', circlePts(7), .8, true), 1, 5, PAPER); ctx.restore(); }
    strokeS(ctx, mk('vnS1', [[-106,-22],[-26,-22]], 1, false), 1, 7, INK, .6); strokeS(ctx, mk('vnS2', [[-106,0],[-26,0]], 1, false), 1, 7, INK, .6);
  }
  function ticketCard(ctx, id, w, h, sx, col, sc){
    icon(ctx, 'tk'+id+'_'+w+'x'+h+'_'+sx+'_'+(col||'-')+'_'+(sc||0), 1, 0, 0, -20, -20, w+40, h+40, (c)=>ticketCardDraw(c,id,w,h,sx,col,sc));
  }
  function ticketCardDraw(ctx, id, w, h, sx, col, sc){
    const s=shape('tk'+id+':'+w+'x'+h+':'+sx, ()=>mkRaw(densify(ticketPts(w,h,sx),7), sid('tk'+id), 1.8, true));
    fillS(ctx, s, CARD, 0.96, null);
    if (col){ ctx.save(); clipS(ctx,s); ctx.beginPath(); ctx.rect(-20,-20,sx+2,h+40); ctx.clip();
      fillS(ctx, mk('stub'+id, rrectPts(-30,-30,sx+30,h+60,10), 2, true), col, 0.62, -0.5); ctx.restore(); }
    strokeS(ctx, s, 1, 10, INK, 1, 16);
    ctx.save(); ctx.setLineDash([9,13]); strokeS(ctx, mk('pf'+id+':'+w+'x'+h+':'+sx, [[sx,28],[sx,h-28]], 1.5, false), 1, 4, INK, 0.5); ctx.restore();
    if (sc) ship(ctx, sx/2, h/2-2, sc);
  }
  /* 线条较细的小票（图标用） */
  function smallTicket(ctx, id, w, h, sx, col, sw){
    icon(ctx, 'st'+id+'_'+w+'x'+h+'_'+sx+'_'+(col||'-')+'_'+sw, 1, 0, 0, -12, -12, w+24, h+24, (c)=>smallTicketDraw(c,id,w,h,sx,col,sw));
  }
  function smallTicketDraw(ctx, id, w, h, sx, col, sw){
    const s=shape('st'+id, ()=>mkRaw(densify(ticketPts(w,h,sx),6), sid('st'+id), 1.2, true));
    fillS(ctx,s,CARD,.97,null);
    if (col){ ctx.save(); clipS(ctx,s); ctx.beginPath(); ctx.rect(-20,-20,sx+2,h+40); ctx.clip(); fillS(ctx, mk('stub'+id, rrectPts(-30,-30,sx+30,h+60,10), 1.5, true), col, .62, -.5); ctx.restore(); }
    strokeS(ctx,s,1,sw,INK,1,sw*1.4);
    ctx.save(); ctx.setLineDash([6,9]); strokeS(ctx, mk('pf'+id, [[sx,14],[sx,h-14]], 1, false), 1, 3, INK, .5); ctx.restore();
  }
  function head(ctx, s, frac, size, alpha){
    const T=s.total, p=at(s,frac*T), a=at(s,frac*T-6), b=at(s,frac*T+6); let dx=b[0]-a[0], dy=b[1]-a[1]; const m=Math.hypot(dx,dy)||1; dx/=m; dy/=m;
    ctx.save(); ctx.globalAlpha*=alpha==null?1:alpha; ctx.lineCap='round'; ctx.lineWidth=9; ctx.strokeStyle=INK; ctx.beginPath();
    ctx.moveTo(p[0]-dx*size-dy*size*.7, p[1]-dy*size+dx*size*.7); ctx.lineTo(p[0],p[1]); ctx.lineTo(p[0]-dx*size+dy*size*.7, p[1]-dy*size-dx*size*.7); ctx.stroke(); ctx.restore();
  }
  function redHead(ctx, s, frac, size, alpha){
    const T=s.total, p=at(s,frac*T), a=at(s,frac*T-6), b=at(s,frac*T+6); let dx=b[0]-a[0], dy=b[1]-a[1]; const m=Math.hypot(dx,dy)||1; dx/=m; dy/=m;
    ctx.save(); ctx.globalAlpha*=alpha==null?1:alpha; ctx.lineCap='round'; ctx.lineWidth=9; ctx.strokeStyle=RED; ctx.beginPath();
    ctx.moveTo(p[0]-dx*size-dy*size*.7, p[1]-dy*size+dx*size*.7); ctx.lineTo(p[0],p[1]); ctx.lineTo(p[0]-dx*size+dy*size*.7, p[1]-dy*size-dx*size*.7); ctx.stroke(); ctx.restore();
  }
  /* 甲板上的一个座位格子：格子 + 椅背 + 坐垫，有人就坐着一个小包裹 */
  function seatBase(ctx){
    const cell=shape('seatCell', ()=>mkRaw(densify(rrectPts(-41,-39,82,78,15),7), sid('seatCell'), 1.4, true));
    fillS(ctx, cell, CARD, .8, null); strokeS(ctx, cell, 1, 6, INK, .9, 10);
    strokeS(ctx, mk('seatBack', [[-25,-22],[25,-22]], 1, false), 1, 10, INK, 1);
  }
  function seatCush(ctx){ ctx.save(); clipS(ctx, shape('seatCell', ()=>mkRaw(densify(rrectPts(-41,-39,82,78,15),7), sid('seatCell'), 1.4, true))); fillS(ctx, mk('seatCush', rrectPts(-23,-6,46,30,7), 1, true), SKY, 1, -.5); ctx.restore(); }
  function seat(ctx, x, y, occ, glow){
    if (occ) icon(ctx,'seatO',1,x,y,-46,-44,92,88,(c)=>{ seatBase(c); parcel(c, 2, 10, .42); });
    else {
      icon(ctx,'seatB',1,x,y,-46,-44,92,88,seatBase);
      const a=glow==null?.5:glow; if (a<=0.01) return;
      ctx.save(); ctx.globalAlpha*=a; icon(ctx,'seatC',1,x,y,-36,-19,72,56,seatCush); ctx.restore();
    }
  }
  function miniSeatDraw(occ){ return (ctx)=>{
    const cell=shape('mSeatCell', ()=>mkRaw(densify(rrectPts(-18,-17,36,34,8),7), sid('mSeatCell'), .9, true));
    fillS(ctx, cell, CARD, .9, null);
    if (!occ){ ctx.save(); clipS(ctx,cell); fillS(ctx, mk('mSeatCush', rrectPts(-10,-2,20,14,4), .6, true), SKY, .55, -.5); ctx.restore(); }
    strokeS(ctx, cell, 1, 4.5, INK, .95, 6);
    strokeS(ctx, mk('mSeatBack', [[-11,-9],[11,-9]], .6, false), 1, 6, INK, 1);
    if (occ) parcel(ctx, 1, 4, .19);
  }; }
  function miniSeat(ctx, x, y, occ){ icon(ctx, occ?'mSeatO':'mSeatE', 1, x, y, -22, -21, 44, 42, miniSeatDraw(occ)); }

  /* ---------- 页面底 ---------- */
  let texCv=null, frameT=null, lastKey=null;
  function paperTex(){
    if (texCv) return texCv; texCv=document.createElement('canvas'); texCv.width=L.W; texCv.height=L.H; const c=texCv.getContext('2d');
    c.fillStyle=PAPER; c.fillRect(0,0,L.W,L.H);
    c.fillStyle='rgba(90,80,70,.15)';
    for (let y=18;y<L.H;y+=36) for (let x=18;x<L.W;x+=36){ c.beginPath(); c.arc(x,y,1.7,0,7); c.fill(); }
    c.strokeStyle='rgba(120,90,60,.07)'; c.lineWidth=1.2; c.lineCap='round';
    for (let i=0;i<420;i++){ const x=(i*0.6180339)%1*L.W, y=(i*0.4142135)%1*L.H, a=(i*2.399)%6.28, l=6+(i*0.37)%16; c.beginPath(); c.moveTo(x,y); c.lineTo(x+Math.cos(a)*l, y+Math.sin(a)*l); c.stroke(); }
    c.lineCap='round'; c.lineJoin='round';
    fillS(c, mk('tape', [[-8,-30],[27,-30],[33,1950],[-3,1950]], 2.5, true), PINK, 0.5, Math.PI/2);
    return texCv;
  }
  /* 标题区：kicker（荧光笔小标签，y 98–140）+ 标题（y 152–216），两者间隔 ≥ 12px */
  function header(ctx, data, t){
    const T=L.title;
    if (data.kicker){
      const ks=fit(ctx, data.kicker, 46, T.w-60, FY, 46), w=measure(ctx,data.kicker,ks), bx=T.x+6, cy=T.y+23;
      hl(ctx, bx+w/2+16, cy, w+32, 42, YEL, eo3(seg(t,0.05,0.42)), 'kick');
      txt(ctx, data.kicker, bx+16, cy, ks, {baseline:'middle', rev:seg(t,0.1,0.45)});
    }
    if (data.title){
      const ts=fit(ctx, data.title, 64, T.w-10, FY, 60);
      txt(ctx, data.title, T.x+4, T.y+110, ts, {rev:seg(t,0.15,0.7), fat:2.4, rot:-0.006});
    }
  }
  function frame(ctx, data){
    data=data||{};
    ctx.save(); ctx.setTransform(1,0,0,1,0,0);
    ctx.drawImage(paperTex(),0,0);
    header(ctx, data, frameT==null?99:frameT);
    ctx.restore();
  }

  /* ---------- 图解 1：新闻里说了啥 ---------- */
  function dNews(ctx, t, o, d){
    t=clock(t,o,2.9);
    const open=(d.stage===1)?1:eo3(seg(t,0.3,0.8));
    if (open<=0) return;
    ctx.save(); ctx.translate(444,410); ctx.rotate(-0.012); ctx.translate(-444,-410);
    ctx.beginPath(); ctx.rect(0,0,888,830*open); ctx.clip();
    const sheet=mk('nwSheet', rrectPts(52,34,784,752,6), 2.2, true);
    fillS(ctx,sheet,CARD,.97,null); strokeS(ctx,sheet,1,9,INK,1,14);
    bar(ctx,'nwHl',92,74,280,44,INK,.85,-.3); bar(ctx,'nwDt',700,78,96,36,CORAL,.6,-.3);
    const hid=sid('nwBar');
    for (let i=0;i<12;i++){
      const y=156+i*50, lo=i>=7;
      if (i===3){ bar(ctx,'nwB3a',92,y-7,58,14,SOFT,.3); bar(ctx,'nwB3b',300,y-7,470+(hash(hid,i)-.5)*80,14,SOFT,.3); }
      else { const w=lo? 170+(hash(hid,i)-.5)*120 : 600+(hash(hid,i)-.5)*160; bar(ctx,'nwB'+i,92,y-7,w,14,SOFT,.3); }
    }
    txt(ctx, d.word||'', 172, 324, 52, {rev:(d.stage===1)?1:seg(t,0.9,1.15)});
    const ring=mk('nwRing', ellipsePts(224,304,112,46,-2.2,3.7), 2.2, false);
    strokeS(ctx, ring, (d.stage===1)?1:seg(t,1.4,2.0), 8, RED, .95);
    /* 右下角数字块 */
    const B=[462,592,344,136], turn=(d.stage===1)?eo3(seg(t,0.6,0.95)):0;
    bar(ctx,'nwNumG',B[0],B[1],B[2],B[3],SOFT,.26);
    if (turn<=0){ num(ctx, d.big||'', 634, 686, 76, {align:'center', col:SOFT, alpha:.28, id:'nwg'}); }
    else {
      bar(ctx,'nwNumK',B[0],B[1],B[2],B[3],INK,.92*turn,-.5);
      if (t>0.75) withPop(ctx,t,0.75,0.35,634,660,()=>num(ctx, d.big||'', 634, 686, 76, {align:'center', col:PAPER, rev:seg(t,0.75,1.3), id:'nwk'}));
    }
    if (d.stage===1){
      /* 黄色便利贴从上方飘下，贴在数字正上方 */
      const p=seg(t,1.1,1.7); if (p>0){
        const yo=-560*(1-eo3(p)), rot=0.035+(1-p)*0.07*Math.sin(p*9);
        ctx.save(); ctx.translate(635,500); ctx.translate(0,yo); ctx.rotate(rot);
        const note=mk('nwNote', rrectPts(-186,-66,372,132,4), 1.6, true);
        fillS(ctx,note,MUST,.8,-.5); fillS(ctx, mk('nwNoteT', rrectPts(-186,-66,372,24,4), 1.2, true), MUST,.4,null);
        strokeS(ctx,note,1,4,INK,.35,8);
        const term=String(d.term||''), one=measure(ctx,term,46,FY)<=344;
        if (one){ const s=fit(ctx,term,52,344,FY,46); txt(ctx, term, 0, 6, s, {align:'center', baseline:'middle', alpha:seg(t,1.35,1.7)}); }
        else { const n=term.length, a=term.slice(0,Math.ceil(n/2)), b=term.slice(Math.ceil(n/2)), s=Math.min(52, fit(ctx,a,52,300,FY,46), fit(ctx,b,52,300,FY,46));
          txt(ctx, a, 0, -18, s, {align:'center', baseline:'middle', alpha:seg(t,1.3,1.6)}); txt(ctx, b, 0, 44, s, {align:'center', baseline:'middle', alpha:seg(t,1.45,1.75)}); }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  /* ---------- 图解 2：指数怎么来的 ---------- */
  const IX0=[[24,26],[464,30],[28,296],[460,292]], IXCOL=[CORAL,MUST,SKY,SAGE], IXROT=[-0.008,0.006,0.007,-0.006];
  function dIndex(ctx, t, o, d){
    t=clock(t,o,3.1);
    const st=d.stage||0, parts=Array.isArray(d.parts)?d.parts:[];
    const part=i=>String(parts[i]==null?'':parts[i]);
    if (st===0){
      for (let i=0;i<4;i++){ const p=IX0[i];
        withPop(ctx,t,0.3+i*0.25,0.38,p[0]+200,p[1]+107,()=>{
          ctx.save(); ctx.translate(p[0],p[1]); ctx.rotate(IXROT[i]);
          ticketCard(ctx,'ix'+i,400,214,108,IXCOL[i],.40);
          txt(ctx,part(i),130,92,fit(ctx,part(i),54,240,FY,46),{}); txt(ctx,'船票',130,172,46,{fam:FK}); ctx.restore(); }); }
      const lp=eo3(seg(t,2.0,2.45));
      if (lp>0){ strokeS(ctx, mk('ix0a',[[100,556],[788,556]],1.5,false), lp, 10, INK);
        strokeS(ctx, mk('ix0b',[[224,520],[224,556]],1.5,false), seg(t,2.0,2.2), 9, INK);
        strokeS(ctx, mk('ix0c',[[664,518],[664,556]],1.5,false), seg(t,2.05,2.25), 9, INK);
        strokeS(ctx, mk('ix0d',[[444,556],[444,598]],1.5,false), seg(t,2.3,2.5), 10, INK); }
      label(ctx,'平均',444,692,96,{fam:FK,align:'center',rev:seg(t,2.35,2.75),hl:PINK,hp:seg(t,2.6,3.0),id:'ix0avg'});
      txt(ctx,'一堆船票，算个平均',444,782,48,{fam:FK,align:'center',rev:seg(t,2.7,3.05),col:SOFT});
    } else if (st===1){
      /* 汇成一摞 → 盖「平均」章 → 出现 ¥ → 红笔划掉（这一阶段不出现数字） */
      const F=[[40,26],[462,30],[46,254],[458,250]], R=[-0.10,-0.035,0.05,0.12];
      for (let i=0;i<4;i++){
        const m=eio3(seg(t,0.4+i*0.12,1.0+i*0.12)), tx=224+(i-1.5)*10, ty=146-(i-1.5)*8;
        const x=F[i][0]+(tx-F[i][0])*m, y=F[i][1]+(ty-F[i][1])*m, a=seg(t,0,0.3), s=1.06-0.06*eo3(a);
        ctx.save(); ctx.globalAlpha*=a; ctx.translate(x+220,y+125); ctx.rotate(R[i]*m); ctx.scale(s,s); ctx.translate(-220,-125);
        ticketCard(ctx,'ix1'+i,440,250,120,IXCOL[i],.46);
        txt(ctx,part(i),150,104,fit(ctx,part(i),58,270,FY,46),{}); txt(ctx,'船票',150,196,46,{fam:FK}); ctx.restore();
      }
      stampC(ctx, 724, 404, 76, '平均', t, 1.5);
      withPop(ctx,t,2.0,0.25,604,348,()=>txt(ctx,'¥',604,378,84,{align:'center',col:RED}));
      const xp=seg(t,2.1,2.4), xs=mk('ix1x',[[562,404],[630,336]],1.2,false);
      if (xp>0) strokeS(ctx, xs, eo3(xp), 10, RED, .95);
      label(ctx,'它是一堆船票的平均分',444,548,60,{align:'center',baseline:'middle',fam:FK,rev:seg(t,2.5,3.0),hl:YEL,hp:seg(t,2.8,3.15),id:'ix1cap'});
      withPop(ctx,t,2.5,0.45,444,704,()=>ship(ctx,444,704,1.3));
    } else if (st===2){
      /* 一张大船票：数字滚到结果，单位放大强调 */
      withPop(ctx,t,0.05,0.4,444,280,()=>{
        ctx.save(); ctx.translate(44,60); ticketCard(ctx,'ix2',800,440,190,CORAL,.72);
        const l1=part(0)+' · '+part(1), l2=part(2)+' · '+part(3);
        txt(ctx,l1,495,172,fit(ctx,l1,46,560,FK,46),{fam:FK,align:'center',col:SOFT,rev:seg(t,0.3,0.8)});
        txt(ctx,l2,495,236,fit(ctx,l2,46,560,FK,46),{fam:FK,align:'center',col:SOFT,rev:seg(t,0.5,1.0)});
        const res=String(d.result==null?'':d.result), dec=(res.split('.')[1]||'').length, e=eo3(seg(t,0.3,1.2));
        const str=(t<1.2 && e<1)? (parseFloat(res)||0).toFixed(dec) : res, NS=120, tw=numW(ctx,str,NS), uw=measure(ctx,d.unit,64,FK), nx=495-(tw+16+uw)/2;
        num(ctx, str, nx, 416, NS, {rev:seg(t,0.3,0.9), id:'ix2'});
        const bp=seg(t,1.0,1.45), us=1+0.42*Math.sin(bp*Math.PI);
        ctx.save(); ctx.translate(nx+tw+16+uw/2, 392); ctx.scale(us,us); txt(ctx, d.unit, 0, 24, 64, {fam:FK, align:'center'}); ctx.restore();
        ctx.restore();
      });
      if (d.deltaAt!=null && d.delta!='null' && d.delta!==''){
        const t0=Math.max(0.9,+d.deltaAt||1.6);
        withPop(ctx,t,t0,0.3,400,590,()=>{ const a=mk('ix2arr',arrowDownPts(400,548,44,88,30),1.3,true); fillS(ctx,a,GREEN,.68,null); strokeS(ctx,a,1,8,INK,1,10); });
        label(ctx,'−'+d.delta,470,622,84,{col:GREEN,rev:seg(t,t0+0.1,t0+0.4)});
      }
      withPop(ctx,t,1.0,0.45,444,720,()=>ship(ctx,444,720,1.1));
    } else {
      /* 四张票各盖一支绿箭头 → 缩进「平均」圈（只留最上面一张票的航线名可读，其余只剩色块）→ 盖「↓1.9%」章 */
      const m=eio3(seg(t,1.4,2.1)), AH=[70,110,86,124], RX=444, RY=352;
      const order=[0,1,2,3].sort((a,b)=>((a===3)-(b===3))||(IX0[a][1]-IX0[b][1]));
      const OFF=[[-34,26],[-16,38],[2,50]]; let bi=0;
      for (const i of order){ const P=IX0[i], cx0=P[0]+200, cy0=P[1]+107, top=(i===3);
        const s1=top?0.8:0.5, ox=top?12:OFF[bi][0], oy=top?-26:OFF[bi++][1];
        const cx1=RX+ox, cy1=RY+oy, s=1+(s1-1)*m, cx=cx0+(cx1-cx0)*m, cy=cy0+(cy1-cy0)*m, rot=IXROT[i]*(1-m)+m*(top?-0.03:(ox<0?0.05:-0.04));
        ctx.save(); ctx.translate(cx,cy); ctx.rotate(rot); ctx.scale(s,s); ctx.translate(-200,-107);
        ticketCard(ctx,'ix'+i,400,214,108,IXCOL[i],.40);
        if (top){ txt(ctx,part(i),130,104,fit(ctx,part(i),58,228,FY,46),{alpha:seg(m,0.5,1)}); }
        else if (m<0.98){ ctx.save(); ctx.globalAlpha*=1-m; txt(ctx,part(i),130,92,fit(ctx,part(i),54,180,FY,46),{}); txt(ctx,'船票',130,172,46,{fam:FK}); ctx.restore(); }
        const pp=pop(t,0.4+i*0.2,0.28), fa=top?1:1-m, ax=top?(326+(366-326)*m):326;
        if (pp.p>0 && fa>0.01){ ctx.save(); ctx.globalAlpha*=pp.a*fa; ctx.translate(ax,150); ctx.scale(1+(1-eo3(pp.p))*.5, 1+(1-eo3(pp.p))*.5); ctx.translate(-ax,-150);
          const a=mk('ix3a'+i, arrowDownPts(326,150-AH[i],34,AH[i],24), 1.2, true); fillS(ctx,a,GREEN,.68,null); strokeS(ctx,a,1,6,INK,1,8); ctx.restore(); }
        ctx.restore();
      }
      strokeS(ctx, mk('ix3ring', ellipsePts(RX,RY,232,186,-2.0,4.4), 2.4, false), seg(t,1.5,2.0), 9, INK, 1);
      label(ctx,'平均',RX,524,64,{fam:FK,align:'center',rev:seg(t,1.9,2.2),id:'ix3avg'});
      stampR(ctx, 444, 652, 300, 108, '↓'+d.delta, 64, t, 2.3, GREEN);
    }
  }

  /* ---------- 图解 3：一张船票的价格 ---------- */
  function dTicket(ctx, t, o, d){
    t=clock(t,o,2.9);
    if (d.mode!=='drop'){
      /* 票在上，红箭头从票的正下方升起，票跟着上浮；票面价格上移给箭头留位置 */
      const fl=eo3(seg(t,1.1,1.9))*40, ap=eo3(seg(t,0.9,1.7));
      if (ap>0){ ctx.save(); ctx.beginPath(); ctx.rect(400, 702-244*ap, 260, 250); ctx.clip();
        const a=mk('tkArrUp',[[497,700],[497,560],[429,560],[529,462],[629,560],[561,560],[561,700]],2,true); fillS(ctx,a,RED,.62,-1.2); strokeS(ctx,a,1,9,INK,1,14); ctx.restore(); }
      withPop(ctx,t,0.3,0.4,444,240,()=>{
        ctx.save(); ctx.translate(0,-fl); ctx.translate(134,70); ticketCard(ctx,'tkR',620,330,170,CORAL,.58);
        txt(ctx,'船票',190,96,46,{fam:FK}); num(ctx,d.price,190,262,150,{id:'tkR'}); txt(ctx,d.unit,190+numW(ctx,d.price,150)+16,262,80,{fam:FK}); ctx.restore();
      });
      label(ctx,'出货越贵',444,764,68,{align:'center',baseline:'middle',col:RED,rev:seg(t,1.9,2.3),hl:YEL,hp:seg(t,2.1,2.5),id:'tkRhl'});
    } else {
      withPop(ctx,t,0.3,0.4,444,300,()=>{
        ctx.save(); ctx.translate(94,80); ticketCard(ctx,'tkD',700,460,170,SAGE,.62);
        txt(ctx,'船票',190,146,46,{fam:FK});
        const p0=parseFloat(d.price)||0, p1=parseFloat(d.after)||0, dec=(String(d.after).split('.')[1]||'').length;
        const str=(t<1.0)? d.price : (t>=1.8? d.after : (p0+(p1-p0)*eo3(seg(t,1.0,1.8))).toFixed(dec));
        const NS=140; num(ctx,str,190,410,NS,{id:'tkD'}); txt(ctx,d.unit,190+numW(ctx,str,NS)+16,410,70,{fam:FK});
        withPop(ctx,t,1.8,0.3,700,268,()=>{ const a=mk('tkDArr',arrowDownPts(700,236,46,66,22),1.2,true); fillS(ctx,a,GREEN,.7,null); strokeS(ctx,a,1,7,INK,1,9); });
        stampR(ctx, 546, 172, 216, 88, '−'+d.delta, 56, t, 1.9, GREEN);
        ctx.restore();
      });
      label(ctx,'每百块省不到两块',444,640,64,{align:'center',baseline:'middle',col:GREEN,rev:seg(t,2.1,2.5),hl:SAGE,hp:seg(t,2.3,2.7),id:'tkDhl'});
      withPop(ctx,t,0.9,0.4,444,745,()=>parcel(ctx,444,745,0.9));
    }
  }

  /* ---------- 图解 4：座位与乘客 ---------- */
  const S_X0=10, S_YT=208, S_YB=594, S_SX=104, S_CW=92, S_SY=284, S_RH=114, S_PAX=[[3,0],[1,1],[2,2],[0,1]];
  function hullShape(x1){ return shape('hull'+x1, ()=>mkRaw(densify([[S_X0+12,S_YT],[x1,S_YT],[x1+44,S_YT+120],[x1-4,S_YB],[S_X0+40,S_YB],[S_X0,S_YT+24]],7), sid('hull'), 2, true)); }
  function seatGeom(d){
    const rows=Math.max(1,Math.min(3,d.rows||3)), cols=Math.max(2,Math.min(4,d.cols||4)), add=Math.max(0,Math.min(6,d.seatsAdd==null?5:d.seatsAdd));
    const extc=Math.ceil(add/rows)||0, x1a=S_SX+S_CW*(cols-1)+44, x1b=x1a+S_CW*extc, N=Math.min(24,Math.max(2,Math.round((x1b-x1a)/6)));
    return {x1a,x1b,N};
  }
  function dSeats(ctx, t, o, d){
    t=clock(t,o,2.9);
    const ph=(d.phase==null?0:d.phase), rows=Math.max(1,Math.min(3,d.rows||3)), cols=Math.max(2,Math.min(4,d.cols||4));
    const add=Math.max(0,Math.min(6,d.seatsAdd==null?5:d.seatsAdd)), npax=Math.max(0,Math.min(rows*cols, d.passengers==null?4:d.passengers));
    const extc=Math.ceil(add/rows)||0, full=ph!==-1;
    const G=seatGeom(d), x1a=G.x1a, x1b=G.x1b;
    const ext=(ph===0)? eio3(seg(t,0.5,1.8)) : (full?1:0);
    const x1=(ph===0)? x1a+Math.round(ext*G.N)*(x1b-x1a)/G.N : (full?x1b:x1a), ea=seg(t,0,0.35), TNEW=[0.95,1.1,1.25,1.42,1.57,1.7];
    const isNew=(c)=> full && c>=cols && (c-cols)*rows < add;
    const occ=(c,r)=> S_PAX.some((q,k)=>k<npax && q[0]===c && q[1]===r) || (ph>=1 && c===cols && r===rows-1 && add>0);
    ctx.save(); ctx.globalAlpha*=ea; ctx.translate(0,(1-eo3(ea))*24);
    const hull=hullShape(x1);
    fillS(ctx,hull,SKY,.5,.3); strokeS(ctx,hull,1,10,INK,1,16);
    for (let j=0;j<2;j++) strokeS(ctx, mk('hW'+j, wavePts(20,614+j*14,700,5,96,j), 1.2, false), Math.min(1,(x1+40)/700), 7, INK, .5);
    const total=cols+extc;
    for (let r=0;r<rows;r++) for (let c=0;c<total;c++){
      if (c>=cols && !isNew(c)) continue;
      const x=S_SX+S_CW*c, y=S_SY+S_RH*r, k=(c-cols)*rows+r, oc=occ(c,r);
      if (ph===-1){ withPop(ctx,t,0.3+(r*cols+c)*0.08,0.3,x,y,()=>seat(ctx,x,y,false)); continue; }
      if (ph===0 && c>=cols){ withPop(ctx,t,TNEW[k]||1.5,0.3,x,y,()=>seat(ctx,x,y,false)); continue; }
      const gl=(ph===2 && !oc)? .25+.3*(0.5+0.5*Math.sin(t*4.6+(c*7+r*3))) : null;
      seat(ctx,x,y,oc,gl);
    }
    if (ph===-1){
      /* 开场：乘客逐个坐下，其中一个举着一张小船票 */
      for (let k=0;k<npax;k++){ const q=S_PAX[k], x=S_SX+S_CW*q[0], y=S_SY+S_RH*q[1], pp=pop(t,1.5+k*0.14,0.4);
        if (pp.p>0){ const dy=-(1-eBounce(pp.p))*70; ctx.save(); ctx.globalAlpha*=pp.a; parcel(ctx,x+2,y+10+dy,.42); ctx.restore();
          if (k===0){
            /* 举着的小船票：一条短线从包裹连到票 */
            const hp=seg(t,1.74,1.95); if (hp>0) strokeS(ctx, mk('sHand',[[x-8,y-16],[x-14,y-52],[x-26,y-104]],1.2,false), eo3(hp), 7, INK, 1);
            withPop(ctx,t,1.78,0.3,x-34,y-134,()=>{ ctx.save(); ctx.translate(x-34,y-134); ctx.rotate(-0.14); smallTicket(ctx,'sHold',122,60,36,MUST,4.5);
            strokeS(ctx, mk('sHoldL1',[[58,25],[106,24]],.5,false),1,3.5,INK,.7); strokeS(ctx, mk('sHoldL2',[[58,43],[88,42]],.5,false),1,3.5,INK,.7); ctx.restore(); }); } }
      }
    } else if (ph===1){
      /* 只有一个新乘客慢吞吞挪进来 */
      const u=seg(t,0.6,2.4), B=(a,b,c,dd,v)=>((1-v)*(1-v)*(1-v)*a+3*(1-v)*(1-v)*v*b+3*(1-v)*v*v*c+v*v*v*dd);
      const P=[[850,160],[700,110],[560,330],[S_SX+S_CW*cols+2,S_SY+S_RH*(rows-1)+9]];
      if (u>0){ ctx.save(); ctx.setLineDash([6,14]); ctx.lineCap='round'; ctx.lineWidth=4; ctx.strokeStyle=INK; ctx.globalAlpha*=.4*(1-seg(t,2.3,2.6)); ctx.beginPath();
        const n=Math.max(2,Math.round(40*u)); for (let i=0;i<=n;i++){ const v=i/40, qx=B(P[0][0],P[1][0],P[2][0],P[3][0],v), qy=B(P[0][1],P[1][1],P[2][1],P[3][1],v); i?ctx.lineTo(qx,qy):ctx.moveTo(qx,qy); } ctx.stroke(); ctx.restore();
        const px=B(P[0][0],P[1][0],P[2][0],P[3][0],u), py=B(P[0][1],P[1][1],P[2][1],P[3][1],u)+Math.sin(u*22)*7*(1-Math.abs(2*u-1));
        parcel(ctx,px,py,.44);
      }
    }
    ctx.restore();
    const ptr=(key,t0,pts)=>{ const a=seg(t,t0,t0+0.35); if (a<=0) return; const s=mk(key,pts,1.2,false); strokeS(ctx,s,eo3(a),8,INK); if (a>=1) head(ctx,s,1,14); };
    if (ph===-1){
      const a=seg(t,2.0,2.3), b=seg(t,2.2,2.5);
      ptr('sPtrA',2.0,[[640,282],[520,286],[424,288]]);
      label(ctx,'乘客',716,272,56,{align:'center',baseline:'middle',alpha:a,hl:PINK,hp:seg(t,2.1,2.45),id:'sPax'});
      ptr('sPtrB',2.2,[[640,424],[520,412],[424,402]]);
      label(ctx,'座位',716,418,56,{align:'center',baseline:'middle',alpha:b,hl:YEL,hp:seg(t,2.3,2.65),id:'sSeat'});
    } else if (ph===0){
      const a=seg(t,1.9,2.3);
      ptr('sPtrC',1.9,[[724,184],[670,214],[608,248]]);
      label(ctx,'船位',772,152,56,{align:'center',baseline:'middle',alpha:a,hl:YEL,hp:seg(t,2.0,2.35),id:'seathl'});
      label(ctx,'船位一下子多出来',444,726,64,{fam:FK,align:'center',baseline:'middle',rev:seg(t,2.2,2.6),hl:YEL,hp:seg(t,2.4,2.8),id:'s0cap'});
    } else if (ph===1){
      label(ctx,'货，慢了半拍',444,726,64,{fam:FK,align:'center',baseline:'middle',rev:seg(t,2.4,2.8),hl:PINK,hp:seg(t,2.55,2.9),id:'s1cap'});
    } else {
      strokeS(ctx, mk('sTrack',[[872,190],[872,560]],1.4,false), eo3(seg(t,0.4,0.8)), 8, INK);
      strokeS(ctx, mk('sT0',[[858,190],[884,190]],1,false), seg(t,0.6,0.75), 7, INK); strokeS(ctx, mk('sT1',[[858,560],[884,560]],1,false), seg(t,0.65,0.8), 7, INK);
      const y=214+(492-214)*eBounce(seg(t,0.8,2.2)), ta=seg(t,0.5,0.8);
      ctx.save(); ctx.globalAlpha*=ta; ctx.translate(764,y);
      const tg=mk('sTag', rrectPts(-96,-36,192,72,14), 1.8, true); fillS(ctx,tg,CARD,.95,null); ctx.save(); clipS(ctx,tg); fillS(ctx, mk('sTag2', rrectPts(-96,-36,66,72,14), 1.8, true), SAGE, .6, -.4); ctx.restore(); strokeS(ctx,tg,1,8,INK,1,12);
      const ar=mk('sTagArr',arrowDownPts(-63,-27,20,54,16),1,true); fillS(ctx,ar,GREEN,.8,null); strokeS(ctx,ar,1,4,INK,1,6);
      txt(ctx,'票价',26,2,56,{align:'center',baseline:'middle'}); ctx.restore();
      strokeS(ctx, mk('sSlide',[[872,y],[862,y]],1,false), 1, 6, INK, .9);
      label(ctx,'票价往下走',444,726,64,{fam:FK,align:'center',baseline:'middle',col:GREEN,rev:seg(t,2.2,2.6),hl:SAGE,hp:seg(t,2.4,2.8),id:'s2cap'});
    }
  }

  /* ---------- 图解 5：倒着推一遍 ---------- */
  const CH_C=[[150,110],[400,40],[650,100],[830,150],[850,340],[680,400],[520,486],[330,540],[230,620]], CH_S=[[150,110],[650,100],[680,400],[230,620]];
  function dChain(ctx, t, o, d){
    t=clock(t,o,(d.stage===1)?1.8:2.7);
    const st=d.stage||0, nodes=Array.isArray(d.nodes)?d.nodes:[];
    const path=mk('chPath', splineP(CH_C,12), 1.6, false), T=path.total;
    const fr=CH_S.map(q=>{ let bi=0,bd=1e9; for (let i=0;i<path.p.length;i++){ const dd=(path.p[i][0]-q[0])**2+(path.p[i][1]-q[1])**2; if (dd<bd){bd=dd;bi=i;} } return path.cum[bi]/T; });
    const prog = st===0 ? eo3(seg(t,0.3,2.3)) : eo3(seg(t,0,0.45));
    ctx.save(); ctx.lineCap='round'; ctx.setLineDash([16,14]); strokeS(ctx,path,prog,9,INK,.9); ctx.restore();
    if (st===0) for (let i=0;i<3;i++){ const f=(fr[i]+fr[i+1])/2; if (prog>=f) head(ctx,path,f,17,seg(t,0.3+2*f,0.4+2*f)); }
    const ICON=[()=>icon(ctx,'bag',.72,0,-10,-82,-56,164,140,bagDraw),
                ()=>icon(ctx,'carton',.66,-12,-5,-82,-66,204,148,cartonDraw),
                ()=>ship(ctx,0,10,.66),
                ()=>icon(ctx,'chT',1,-75,-40,-88,-52,176,104,(c)=>{ smallTicket(c,'ch',150,80,46,PINK,5);
                  strokeS(c, mk('chTl1',[[66,33],[128,31]],.5,false),1,4,INK,.65); strokeS(c, mk('chTl2',[[66,53],[108,51]],.5,false),1,4,INK,.65); })];
    const cols=[MUST,CORAL,SKY,PINK];
    for (let i=0;i<4;i++){
      const lt = st===0 ? 0.3+2.0*fr[i] : 0.05+i*0.08, pp=pop(t,lt,0.35), base=seg(t,0,0.3), P=at(path,fr[i]*T), x=P[0], y=P[1]+8;
      ctx.save(); ctx.globalAlpha*=base;
      ctx.save(); ctx.globalAlpha*=0.3; ctx.translate(x,y); ICON[i](); ctx.restore();
      if (pp.p>0){ ctx.save(); ctx.globalAlpha*=pp.a; ctx.translate(x,y); const s=1.12-0.12*eo3(pp.p); ctx.scale(s,s); ctx.translate(-x,-y);
        const halo=mk('chHalo', circlePts(84), 2.2, true); ctx.save(); ctx.translate(x,y); fillS(ctx,halo,CARD,.97,null); fillS(ctx,halo,cols[i],.42,-.4+i*.5); strokeS(ctx,halo,1,7,INK,1,14);
        ctx.save(); ICON[i](); ctx.restore(); ctx.restore(); ctx.restore(); }
      ctx.restore();
      txt(ctx, String(nodes[i]==null?'':nodes[i]), x, y+126, fit(ctx,String(nodes[i]||''),54,300,FY,46), {align:'center', rev:seg(t,lt+0.1,lt+0.4)});
    }
    if (st===1){
      withPop(ctx,t,1.0,0.4,300,350,()=>office(ctx,300,350,.72));
      txt(ctx, d.extra||'', 300, 480, fit(ctx,String(d.extra||''),52,240,FY,46), {align:'center', rev:seg(t,1.3,1.6)});
      const ap=seg(t,1.4,1.8), ar=mk('chOffArr',splineP([[374,346],[470,356],[560,386]],10),1.4,false);
      if (ap>0){ strokeS(ctx,ar,eo3(ap),9,RED); if (ap>=0.98) redHead(ctx,ar,1,18); }
    }
  }

  /* ---------- 图解 6：两回事 ---------- */
  function dExpress(ctx, t, o, d){
    t=clock(t,o,3.3);
    const lf=d.left||{}, rt=d.right||{}, cp=eo3(seg(t,0.1,0.45));
    /* 中间一道手绘的「断开」 */
    strokeS(ctx, mk('exCutA', splineP([[444,86],[436,170],[452,254],[436,346]],8), 1.4, false), cp, 6, INK, .8);
    strokeS(ctx, mk('exCutB', splineP([[452,422],[436,496],[452,578],[444,680]],8), 1.4, false), cp, 6, INK, .8);
    if (cp>=1){ const b=seg(t,0.45,0.65);
      strokeS(ctx, mk('exBrk1',[[428,398],[460,376]],.8,false), b, 6, INK, .85); strokeS(ctx, mk('exBrk2',[[428,420],[460,398]],.8,false), seg(t,0.5,0.7), 6, INK, .85); }
    const lp=seg(t,0.5,0.9), rp=seg(t,1.0,1.4);
    ctx.save(); ctx.globalAlpha*=lp;
    label(ctx, lf.label, 212, 150, 84, {align:'center', baseline:'middle', rev:lp, hl:CORAL, hp:seg(t,0.6,1.0), id:'exL'});
    txt(ctx, lf.sub, 212, 230, fit(ctx,String(lf.sub||''),46,400,FY,46), {align:'center', col:SOFT, rev:seg(t,0.6,1.0)});
    ctx.restore();
    withPop(ctx,t,0.7,0.45,212,392,()=>ship(ctx,212,392,1.45));
    withPop(ctx,t,0.9,0.4,212,617,()=>{ ctx.save(); ctx.translate(57,552); ticketCard(ctx,'exT',310,130,92,CORAL,.35); txt(ctx,'船票',116,84,50,{fam:FK}); ctx.restore(); });
    ctx.save(); ctx.globalAlpha*=rp;
    label(ctx, rt.label, 676, 150, 84, {align:'center', baseline:'middle', rev:rp, hl:SKY, hp:seg(t,1.1,1.5), id:'exR'});
    txt(ctx, rt.sub, 676, 230, fit(ctx,String(rt.sub||''),46,400,FY,46), {align:'center', col:SOFT, rev:seg(t,1.1,1.5)});
    ctx.restore();
    ctx.save(); ctx.setLineDash([18,14]); strokeS(ctx, mk('exRoad',[[520,500],[832,500]],1.4,false), seg(t,1.1,1.4), 7, INK, .55); ctx.restore();
    withPop(ctx,t,1.15,0.45,676,398,()=>van(ctx,676,398,1.35));
    withPop(ctx,t,1.25,0.4,676,630,()=>parcel(ctx,676,630,1.2));
    /* 只有 trickle 为 true 时，中间才有一支很细、走得很慢的虚线小箭头 */
    if (d.trickle===true){
      const tp=seg(t,1.6,3.3), tr=mk('exTrk',[[322,742],[566,742]],1,false);
      if (tp>0){ ctx.save(); ctx.setLineDash([3,12]); ctx.lineCap='round'; strokeS(ctx,tr,tp,3,INK,.85); ctx.restore(); if (tp>=0.999) head(ctx,tr,1,13); }
      txt(ctx, d.trickleLabel||'', 444, 802, fit(ctx,String(d.trickleLabel||''),56,520,FK,46), {fam:FK, align:'center', alpha:seg(tp,0.55,0.85), col:SOFT});
    }
  }

  /* ---------- 图解 7：带走一句 ---------- */
  function dEnd(ctx, t, o, d){
    t=clock(t,o,2.5);
    withPop(ctx,t,0.05,0.4,444,264,()=>{
      ctx.save(); ctx.translate(24,14); ticketCard(ctx,'end',840,500,150,CORAL,.5);
      const a=seg(t,0.25,0.6);
      strokeS(ctx, mk('endLegL',[[495,330],[425,404]],1.2,false), eo3(a), 9, INK); strokeS(ctx, mk('endLegR',[[495,330],[565,404]],1.2,false), eo3(seg(t,0.3,0.65)), 9, INK);
      strokeS(ctx, mk('endBase',[[395,408],[595,408]],1.3,false), eo3(seg(t,0.4,0.7)), 9, INK);
      ctx.restore();
    });
    const ang=-0.11*eob(seg(t,0.9,1.6)), bp=eo3(seg(t,0.4,0.8));
    ctx.save(); ctx.translate(24,14); ctx.translate(495,330); ctx.rotate(ang); ctx.translate(-495,-330);
    strokeS(ctx, mk('endBeam',[[-290+495,330],[290+495,330]],1.4,false), bp, 10, INK);
    for (let k=0;k<6;k++){ const x=234+46*k; withPop(ctx,t,0.45+k*0.05,0.28,x,313,()=>miniSeat(ctx,x,313,k===1)); }
    [-255,-169,-83].forEach((ox,i)=>withPop(ctx,t,0.5+i*0.12,0.3,495+ox,236,()=>ship(ctx,495+ox,236,.38)));
    [95,217].forEach((ox,i)=>{ const p=eo3(seg(t,0.9+i*0.2,1.5+i*0.2)); if (p>0){ ctx.save(); ctx.globalAlpha*=Math.min(1,p*2.5); parcel(ctx,495+ox+50*(1-p),300,.62); ctx.restore(); } });
    ctx.restore();
    withPop(ctx,t,0.38,0.3,519,344,()=>{ ctx.save(); ctx.translate(519,344); fillS(ctx, mk('endPiv', circlePts(11), 1, true), INK, .9, null); ctx.restore(); });
    const ts=fit(ctx,String(d.takeaway||''),96,820,FY,84), ss=fit(ctx,String(d.sub||''),56,820,FK,52);
    label(ctx, d.takeaway, 444, 650, ts, {align:'center', baseline:'middle', rev:seg(t,1.3,1.9), hl:YEL, hp:seg(t,1.7,2.25), id:'endTk'});
    txt(ctx, d.sub, 444, 762, ss, {fam:FK, align:'center', rev:seg(t,2.0,2.5), col:SOFT});
  }

  const DRAW={news:dNews, index:dIndex, ticket:dTicket, seats:dSeats, chain:dChain, express:dExpress, end:dEnd};

  function draw(ctx, name, t, o){
    o=o||{}; SEED=o.seed||7; const d=o.data||{}; t=Math.max(0,+t||0);
    const key=(d.kicker||'')+'|'+(d.title||'');
    /* 页头入场跟本镜时间走：换页时在这里补画一次，其余由外层的 frame() 调用完成 */
    if (key!==lastKey || t < (frameT==null?0:frameT) - 0.01){ lastKey=key; frameT=t; frame(ctx,d); } else frameT=t;
    const fn=DRAW[name]; if (!fn) return;
    const c=L.content;
    /* 定格缓存：本镜所有动作做完后画面不再变化，整块图解只光栅化一次，之后每帧一次 drawImage。
       首次进入一镜时先按定格时刻预渲染一遍，把形状、贴图、文字度量都建好（预热）。 */
    const hs=holdStart(name,o,d), hk=name+'|'+key+'|'+d.stage+','+d.mode+','+d.phase+','+Math.round((o.dur||0)*20)+','+(d.deltaAt==null?'':d.deltaAt)+','+SEED;
    if (hk!==holdKey){
      holdKey=hk;
      if (!holdCv){ holdCv=document.createElement('canvas'); holdCv.width=c.w; holdCv.height=c.h; }
      const hc=holdCv.getContext('2d');
      const pt=(isFinite(hs)?hs:TEND[name])+0.6;
      if (name==='seats' && d.phase===0){ const G=seatGeom(d); for (let i=1;i<=G.N;i++) fillS(hc, hullShape(G.x1a+i*(G.x1b-G.x1a)/G.N), SKY, .5, .3); }
      hc.setTransform(1,0,0,1,0,0); hc.clearRect(0,0,c.w,c.h);
      try { fn(hc, pt, o, d); } finally { hc.setTransform(1,0,0,1,0,0); if (!isFinite(hs)) hc.clearRect(0,0,c.w,c.h); }
      holdAt=hs;
    }
    if (isFinite(hs) && t>=hs){ ctx.drawImage(holdCv, c.x, c.y); return; }
    ctx.save(); ctx.beginPath(); ctx.rect(c.x,c.y,c.w,c.h); ctx.clip(); ctx.translate(c.x,c.y);
    try { fn(ctx, t, o, d); } finally { ctx.restore(); }
  }

  /* 各图解「全部动作做完」的时刻（设计时间，秒） */
  const TEND={news:2.9, index:3.1, ticket:2.9, seats:2.9, chain:2.7, express:3.3, end:2.5};
  let holdCv=null, holdKey=null, holdAt=0;
  function holdStart(name, o, d){
    let h=TEND[name]; if (h==null) return Infinity;
    if (name==='chain' && d.stage===1) h=1.8;
    if (name==='index' && (d.stage||0)===2 && d.deltaAt!=null) h=Math.max(h, (+d.deltaAt||1.6)+1.5);
    if (name==='seats' && d.phase===2) return Infinity;
    const dur=(o&&o.dur)||0;
    return (dur && dur-0.45<h) ? Math.max(0.2,dur-0.45) : h;
  }

  window.Diagrams = { style:'marker', L, frame, draw, names:['news','index','ticket','seats','chain','express','end'] };
})();
