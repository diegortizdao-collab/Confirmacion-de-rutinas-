// Gráficos 3D en SVG para la vista de Indicadores (sin librerías externas).
(function(){
  const F = 'font-family="Arial, Helvetica, sans-serif"';
  let gidSeq = 0;
  const gid = (p) => `${p}${++gidSeq}`;
  const escX = (s) => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  function rgb(h){ h = h.replace('#',''); return [0,2,4].map(i => parseInt(h.slice(i,i+2),16)); }
  function mix(h, t, f){ const a = rgb(h), b = rgb(t); return '#' + a.map((x,i) => Math.round(x + (b[i]-x)*f).toString(16).padStart(2,'0')).join(''); }
  const light = (h, f=0.35) => mix(h, '#ffffff', f);
  const dark = (h, f=0.32) => mix(h, '#000000', f);
  const n1 = (v) => (Math.round(v*10)/10).toFixed(1);

  function wtxt(x, y, txt, size){
    return `<text x="${(x+1).toFixed(1)}" y="${(y+1.5).toFixed(1)}" ${F} font-size="${size}" font-weight="700" fill="#000" opacity="0.45" text-anchor="middle">${escX(txt)}</text>`
         + `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" ${F} font-size="${size}" font-weight="700" fill="#fff" text-anchor="middle">${escX(txt)}</text>`;
  }
  function wrap(l, max=11){
    l = String(l);
    if(l.length <= max || l.indexOf(' ') < 0) return [l];
    const w = l.split(' '); let best = null;
    for(let i=1;i<w.length;i++){
      const a = w.slice(0,i).join(' '), b = w.slice(i).join(' '), s = Math.max(a.length, b.length);
      if(!best || s < best[0]) best = [s, a, b];
    }
    return [best[1], best[2].length > max+6 ? best[2].slice(0, max+5) + '…' : best[2]];
  }

  // Una columna 3D: cara frontal con degradé, tapa clara y lateral oscuro.
  function col3d(x, yb, w, h, c, opt={}){
    const dx = opt.dx ?? 12, dy = opt.dy ?? 8, yt = yb - h, id = gid('cg');
    let s = `<defs><linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${light(c,0.22)}"/><stop offset="0.55" stop-color="${c}"/><stop offset="1" stop-color="${dark(c,0.12)}"/></linearGradient></defs>`;
    s += `<polygon points="${x+w},${yt} ${x+w+dx},${yt-dy} ${x+w+dx},${yb-dy} ${x+w},${yb}" fill="${dark(c)}"/>`;
    s += `<rect x="${x}" y="${yt}" width="${w}" height="${Math.max(h,0)}" fill="url(#${id})"/>`;
    s += `<polygon points="${x},${yt} ${x+dx},${yt-dy} ${x+w+dx},${yt-dy} ${x+w},${yt}" fill="${light(c,0.38)}"/>`;
    if(opt.inner != null && h >= 26) s += wtxt(x + w/2, yb - 10, opt.inner, 14);
    if(opt.top != null) s += `<text x="${x + w/2 + dx/2}" y="${yt - dy - 7}" ${F} font-size="15" font-weight="700" fill="${opt.labelColor || dark(c,0.1)}" text-anchor="middle">${escX(opt.top)}</text>`;
    return s;
  }
  function floor(x0, x1, yb, dx=12, dy=8){
    return `<polygon points="${x0},${yb} ${x0+dx},${yb-dy} ${x1+dx},${yb-dy} ${x1},${yb}" fill="#E9EEF4"/><line x1="${x0}" y1="${yb}" x2="${x1}" y2="${yb}" stroke="#B9C6D4"/>`;
  }

  // Columnas 3D con valor arriba y etiqueta debajo. data: [{label, value, color, key}]
  function columns(data, opt={}){
    const W = opt.width || 760, H = 250, yb = 190, top = 40, dx = opt.dx ?? 12, dy = opt.dy ?? 8;
    const maxv = Math.max(1, ...data.map(d => d.value));
    const x0 = 20, x1 = W - 30, slot = (x1 - x0) / Math.max(data.length,1), w = Math.min(slot * 0.52, 90);
    let s = `<svg role="img" aria-label="${escX(opt.aria || '')}" width="100%" viewBox="0 0 ${W} ${H}">` + floor(x0, x1, yb, dx, dy);
    data.forEach((d, i) => {
      const x = x0 + slot*i + (slot - w)/2 - dx/2, h = (yb - top) * d.value / maxv;
      s += `<g ${d.key != null ? `data-key="${escX(d.key)}" style="cursor:pointer"` : ''}>`;
      s += col3d(x, yb, w, h, d.color, { dx, dy, top: d.value });
      wrap(d.label).forEach((t, j) => { s += `<text x="${x + w/2}" y="${yb + 20 + j*15}" ${F} font-size="12" fill="#2E3E55" text-anchor="middle">${escX(t)}</text>`; });
      s += `</g>`;
    });
    return s + '</svg>';
  }

  // Combo: columnas 3D (eje izq.) + línea de puntaje 0-20 (eje der.).
  function combo(weeks, opt={}){
    const x0=50, x1=670, y0=30, y1=210, n = weeks.length, bw = (x1-x0)/Math.max(n,1);
    const maxc = Math.max(4, ...weeks.map(w => w.count)); const cmax = Math.ceil(maxc/4)*4;
    let s = `<svg role="img" aria-label="${escX(opt.aria || '')}" width="100%" viewBox="0 0 720 250">`;
    [0,5,10,15,20].forEach(v => { const y = y1-(y1-y0)*v/20; s += `<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="#E6ECF2"/><text x="${x1+16}" y="${y+4}" ${F} font-size="12" fill="#4A5A70">${v}</text>`; });
    [0,0.25,0.5,0.75,1].forEach(f => { const v = cmax*f, y = y1-(y1-y0)*f; s += `<text x="${x0-8}" y="${y+4}" ${F} font-size="12" fill="#4A5A70" text-anchor="end">${v}</text>`; });
    s += floor(x0, x1, y1);
    const pts = [];
    weeks.forEach((w, i) => {
      const cx = x0 + bw*i + bw/2, h = (y1-y0)*w.count/cmax, cw = Math.min(bw*0.6, 70);
      s += col3d(cx - cw/2, y1, cw, h, '#056CB4', { inner: w.count });
      s += `<text x="${cx}" y="${y1+22}" ${F} font-size="12" fill="#4A5A70" text-anchor="middle">${escX(w.label)}</text>`;
      if(w.score != null) pts.push([cx + 6, y1 - (y1-y0)*w.score/20 - 4, w.score]);
    });
    if(pts.length){
      const pl = pts.map(p => `${p[0].toFixed(0)},${p[1].toFixed(0)}`).join(' ');
      if(pts.length > 1){
        s += `<polyline points="${pl}" fill="none" stroke="#7A3A08" stroke-width="6" opacity="0.25" transform="translate(2 3)"/>`;
        s += `<polyline points="${pl}" fill="none" stroke="#E36A12" stroke-width="4"/>`;
      }
      pts.forEach(p => { s += `<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="#fff" stroke="#E36A12" stroke-width="3"/>`; });
      const l = pts[pts.length-1];
      s += `<text x="${l[0]}" y="${l[1]-13}" ${F} font-size="14" font-weight="700" fill="#B8530F" text-anchor="middle">${n1(l[2]).replace('.',',')}</text>`;
    }
    return s + '</svg>';
  }

  // Torta o dona 3D. items: [{label, value, color}]
  function pie(items, o){
    const { cx, cy, rx, ry, dep } = o, ri = o.ri || 0, tot = items.reduce((s,i) => s + i.value, 0);
    if(!tot) return '';
    let ang = -Math.PI/2; const sl = [];
    items.forEach((it, i) => { const a2 = ang + 2*Math.PI*it.value/tot; sl.push({ i, a1: ang, a2, ...it }); ang = a2; });
    const P = (a, r, ox, oy) => [cx + ox + rx*r*Math.cos(a), cy + oy + ry*r*Math.sin(a)];
    const f = (v) => v.toFixed(1);
    function wall(r, lo, hi, ox, oy, fill){
      const [X1,Y1] = P(lo,r,ox,oy), [X2,Y2] = P(hi,r,ox,oy);
      return `<path d="M${f(X1)},${f(Y1)} L${f(X1)},${f(Y1+dep)} A${f(rx*r)},${f(ry*r)} 0 0 1 ${f(X2)},${f(Y2+dep)} L${f(X2)},${f(Y2)} A${f(rx*r)},${f(ry*r)} 0 0 0 ${f(X1)},${f(Y1)} Z" fill="${fill}"/>`;
    }
    const iv = (a1, a2, lo, hi) => { const a = Math.max(a1,lo), b = Math.min(a2,hi); return a < b ? [a,b] : null; };
    let defs = '', out = '';
    const order = sl.slice().sort((p,q) => Math.sin((p.a1+p.a2)/2) - Math.sin((q.a1+q.a2)/2));
    order.forEach(s => {
      const m = (s.a1+s.a2)/2, e = (o.explode && sl.length > 1 ? o.explode(s, tot) : 0);
      const ox = e*Math.cos(m), oy = e*Math.sin(m)*ry/rx, c = s.color, sd2 = dark(c,0.42);
      if(sl.length > 1){
        [s.a1, s.a2].sort((a,b) => Math.sin(a) - Math.sin(b)).forEach(a => {
          const [Xi,Yi] = P(a,ri,ox,oy), [Xo,Yo] = P(a,1,ox,oy);
          out += `<path d="M${f(Xi)},${f(Yi)} L${f(Xo)},${f(Yo)} L${f(Xo)},${f(Yo+dep)} L${f(Xi)},${f(Yi+dep)} Z" fill="${sd2}"/>`;
        });
      }
      if(ri > 0){
        [[-Math.PI/2, 0], [Math.PI, 1.5*Math.PI]].forEach(([lo,hi]) => { const k = iv(s.a1, s.a2, lo, hi); if(k) out += wall(ri, k[0], k[1], ox, oy, sd2); });
      }
      const k = iv(s.a1, s.a2, 0, Math.PI);
      if(k){
        const g = gid('pw');
        defs += `<linearGradient id="${g}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${dark(c,0.40)}"/><stop offset="0.5" stop-color="${dark(c,0.30)}"/><stop offset="1" stop-color="${dark(c,0.45)}"/></linearGradient>`;
        out += wall(1, k[0], k[1], ox, oy, `url(#${g})`);
      }
      const [X1,Y1] = P(s.a1,1,ox,oy), [X2,Y2] = P(s.a2,1,ox,oy), large = (s.a2 - s.a1) > Math.PI ? 1 : 0;
      const g = gid('pt');
      defs += `<radialGradient id="${g}" cx="0.35" cy="0.3" r="0.9"><stop offset="0" stop-color="${light(c,0.30)}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
      let d;
      if(sl.length === 1){
        d = ri > 0
          ? `M${f(cx+ox-rx)},${f(cy+oy)} A${rx},${ry} 0 1 1 ${f(cx+ox+rx)},${f(cy+oy)} A${rx},${ry} 0 1 1 ${f(cx+ox-rx)},${f(cy+oy)} M${f(cx+ox-rx*ri)},${f(cy+oy)} A${f(rx*ri)},${f(ry*ri)} 0 1 0 ${f(cx+ox+rx*ri)},${f(cy+oy)} A${f(rx*ri)},${f(ry*ri)} 0 1 0 ${f(cx+ox-rx*ri)},${f(cy+oy)} Z`
          : `M${f(cx+ox-rx)},${f(cy+oy)} A${rx},${ry} 0 1 1 ${f(cx+ox+rx)},${f(cy+oy)} A${rx},${ry} 0 1 1 ${f(cx+ox-rx)},${f(cy+oy)} Z`;
      }else if(ri > 0){
        const [I1x,I1y] = P(s.a1,ri,ox,oy), [I2x,I2y] = P(s.a2,ri,ox,oy);
        d = `M${f(I1x)},${f(I1y)} L${f(X1)},${f(Y1)} A${rx},${ry} 0 ${large} 1 ${f(X2)},${f(Y2)} L${f(I2x)},${f(I2y)} A${f(rx*ri)},${f(ry*ri)} 0 ${large} 0 ${f(I1x)},${f(I1y)} Z`;
      }else{
        const [Cx,Cy] = P(0,0,ox,oy);
        d = `M${f(Cx)},${f(Cy)} L${f(X1)},${f(Y1)} A${rx},${ry} 0 ${large} 1 ${f(X2)},${f(Y2)} Z`;
      }
      out += `<path d="${d}" fill="url(#${g})" fill-rule="evenodd" stroke="${light(c,0.55)}" stroke-width="1"/>`;
      if(o.label){
        const txt = o.label(s, tot);
        if(txt != null){
          const rr = ri > 0 ? (ri+1)/2 : (sl.length === 1 ? 0 : 0.64), [tx,ty] = P(m, rr, ox, oy);
          out += wtxt(tx, ty + 5, txt, o.labelSize ? o.labelSize(s, tot) : 15);
        }
      }
    });
    return `<defs>${defs}</defs>` + out;
  }

  function pieChart(items, aria){
    const tot = items.reduce((s,i) => s + i.value, 0);
    const maxv = Math.max(...items.map(i => i.value));
    return `<svg role="img" aria-label="${escX(aria)}" width="100%" viewBox="0 0 360 250"><ellipse cx="180" cy="152" rx="160" ry="44" fill="#000" opacity="0.10"/>`
      + pie(items, { cx:180, cy:110, rx:148, ry:76, dep:30,
          explode: (s) => s.value === maxv ? 22 : 9,
          label: (s, t) => (100*s.value/t) >= 3 ? `${Math.round(100*s.value/t)}%` : null,
          labelSize: (s, t) => (100*s.value/t) >= 12 ? 17 : 13 })
      + '</svg>';
  }

  function donutChart(items, centerBig, centerSmall, aria){
    return `<svg role="img" aria-label="${escX(aria)}" width="100%" viewBox="0 0 320 210" style="max-width:340px">`
      + `<ellipse cx="160" cy="132" rx="138" ry="40" fill="#000" opacity="0.10"/>`
      + pie(items, { cx:160, cy:98, rx:128, ry:64, dep:24, ri:0.52, explode: () => 7,
          label: (s) => s.value ? String(s.value) : null, labelSize: () => 16 })
      + `<text x="160" y="110" text-anchor="middle" ${F} font-size="24" font-weight="700" fill="#002060">${escX(centerBig)}</text>`
      + `<text x="160" y="124" text-anchor="middle" ${F} font-size="11" fill="#4A5A70">${escX(centerSmall)}</text></svg>`;
  }

  // Radar: axes [{label}], series [{values:[0..1], color, dashed}]
  function radar(axes, series, aria){
    const cx = 210, cy = 160, R = 105, n = axes.length;
    const p = (i, r) => { const a = -Math.PI/2 + 2*Math.PI*i/n; return [cx + R*r*Math.cos(a), cy + R*r*Math.sin(a)]; };
    let s = `<svg role="img" aria-label="${escX(aria)}" width="100%" viewBox="0 0 420 320">`;
    [0.25,0.5,0.75,1].forEach(r => { s += `<polygon points="${axes.map((_,i) => p(i,r).map(v => v.toFixed(0)).join(',')).join(' ')}" fill="none" stroke="#D9E1EA"/>`; });
    axes.forEach((ax, i) => {
      const [x,y] = p(i,1); s += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(0)}" y2="${y.toFixed(0)}" stroke="#D9E1EA"/>`;
      const [lx,ly] = p(i,1.2), anc = Math.abs(lx-cx) < 20 ? 'middle' : (lx > cx ? 'start' : 'end');
      const parts = wrap(ax.label, 13);
      parts.forEach((t, j) => { s += `<text x="${lx.toFixed(0)}" y="${(ly + 4 + j*14 - (parts.length > 1 ? 7 : 0)).toFixed(0)}" ${F} font-size="12" fill="${ax.color || '#2E3E55'}" font-weight="700" text-anchor="${anc}">${escX(t)}</text>`; });
    });
    series.forEach(se => {
      const pts = se.values.map((v,i) => p(i, Math.max(0, Math.min(1, v || 0))).map(q => q.toFixed(0)).join(',')).join(' ');
      s += se.dashed
        ? `<polygon points="${pts}" fill="none" stroke="${se.color}" stroke-width="2" stroke-dasharray="5 4"/>`
        : `<polygon points="${pts}" fill="${se.color}" fill-opacity="0.22" stroke="${se.color}" stroke-width="3"/>`;
    });
    return s + '</svg>';
  }

  window.Charts3D = { columns, combo, pieChart, donutChart, radar, light, dark };
})();
