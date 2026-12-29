/* SITPOL · Sello de la fotografía. Se dibuja debajo de la imagen, sin tapar la escena. Desarrollado por 8G */
(function (root) {
  'use strict';
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const TEAL = '#56d3d8', WHITE = '#ffffff', SOFT = '#b9cfde';

  function wrapText(ctx, text, max) {
    const out = []; let line = '';
    for (const word of String(text).split(/\s+/)) {
      const next = line ? line + ' ' + word : word;
      if (line && ctx.measureText(next).width > max) { out.push(line); line = word; } else line = next;
    }
    if (line) out.push(line);
    return out;
  }
  function box(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  // Centrado por el contorno real de las letras, no por la línea base.
  function centered(ctx, text, cx, cy) {
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const m = ctx.measureText(text), l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent;
    ctx.fillText(text, cx - (r - l) / 2, cy + (a - d) / 2);
  }

  /* data: { date, time, fields: [[etiqueta, valor]], wide: [[etiqueta, valor]], notes: [texto], alert: bool } */
  function draw(photo, data) {
    const w = photo.width, landscape = w > photo.height, u = w / (landscape ? 1500 : 1000), cols = landscape ? 3 : 2;
    const pad = 56 * u, gap = 40 * u, inner = w - 2 * pad, colW = (inner - gap * (cols - 1)) / cols;
    const probe = document.createElement('canvas').getContext('2d');
    const font = (ctx, weight, size) => { ctx.font = `${weight} ${size * u}px ${FONT}`; };
    const L = 25, V = 37, N = 24;

    // 1. Medir
    font(probe, 650, V);
    const cells = data.fields.map(([k, v]) => ({ k, lines: wrapText(probe, v, colW) }));
    const rows = []; for (let i = 0; i < cells.length; i += cols) rows.push(cells.slice(i, i + cols));
    const wide = data.wide.map(([k, v]) => ({ k, lines: wrapText(probe, v, inner) }));
    font(probe, 400, N);
    const notes = data.notes.flatMap(t => wrapText(probe, t, inner));
    const cellH = n => (L * 1.3 + 8 + n * V * 1.22) * u, rowGap = 32 * u, headH = 116 * u;
    let h = 48 * u + headH + 40 * u + 44 * u;
    for (const r of rows) h += cellH(Math.max(...r.map(c => c.lines.length))) + rowGap;
    for (const c of wide) h += cellH(c.lines.length) + rowGap;
    h += 8 * u + 32 * u + notes.length * N * 1.45 * u + 24 * u + N * 1.3 * u + 44 * u;

    // 2. Fondo: la propia fotografía difuminada (reducir y ampliar funciona en todos los navegadores)
    const out = document.createElement('canvas'); out.width = w; out.height = photo.height + Math.ceil(h);
    const ctx = out.getContext('2d'), top = photo.height; ctx.drawImage(photo, 0, 0);
    const tiny = document.createElement('canvas'); tiny.width = 16; tiny.height = 12;
    const cut = Math.min(photo.height, h); tiny.getContext('2d').drawImage(photo, 0, photo.height - cut, w, cut, 0, 0, 16, 12);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(tiny, 0, 0, 16, 12, 0, top, w, h + 1);
    ctx.fillStyle = 'rgba(11,30,48,.88)'; ctx.fillRect(0, top, w, h + 1);
    ctx.fillStyle = TEAL; ctx.fillRect(0, top, w, Math.max(2, 6 * u));

    // 3. Encabezado
    let y = top + 48 * u;
    ctx.fillStyle = 'rgba(86,211,216,.10)'; ctx.strokeStyle = TEAL; ctx.lineWidth = Math.max(1.5, 4 * u);
    box(ctx, pad, y, headH, headH, 26 * u); ctx.fill(); ctx.stroke();
    ctx.fillStyle = TEAL; font(ctx, 800, 54); centered(ctx, '8G', pad + headH / 2, y + headH / 2);
    const tx = pad + headH + 28 * u;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = WHITE; font(ctx, 800, 58); ctx.fillText('SITPOL', tx, y + 54 * u);
    ctx.fillStyle = SOFT; font(ctx, 400, 26); ctx.fillText('Registro fotográfico', tx, y + 90 * u); ctx.fillText('georreferenciado', tx, y + 90 * u + 28 * u);
    ctx.textAlign = 'right'; ctx.fillStyle = WHITE; font(ctx, 750, 58); ctx.fillText(data.time, w - pad, y + 54 * u);
    ctx.fillStyle = SOFT; font(ctx, 400, 30); ctx.fillText(data.date, w - pad, y + 96 * u);
    ctx.textAlign = 'left'; y += headH + 40 * u;
    const rule = () => { ctx.fillStyle = 'rgba(255,255,255,.20)'; ctx.fillRect(pad, y, inner, Math.max(1, 2 * u)); };
    rule(); y += 44 * u;

    // 4. Datos
    const cell = (c, x) => {
      ctx.fillStyle = TEAL; font(ctx, 600, L); ctx.fillText(c.k, x, y + L * u);
      ctx.fillStyle = WHITE; font(ctx, 650, V);
      c.lines.forEach((t, i) => ctx.fillText(t, x, y + (L * 1.3 + 8 + V + i * V * 1.22) * u));
    };
    for (const r of rows) { r.forEach((c, i) => cell(c, pad + i * (colW + gap))); y += cellH(Math.max(...r.map(c => c.lines.length))) + rowGap; }
    for (const c of wide) { cell(c, pad); y += cellH(c.lines.length) + rowGap; }

    // 5. Pie
    y += 8 * u; rule(); y += 32 * u;
    font(ctx, 400, N); ctx.fillStyle = data.alert ? '#ffd58a' : SOFT;
    for (const t of notes) { ctx.fillText(t, pad, y + N * u); y += N * 1.45 * u; }
    y += 24 * u; ctx.fillStyle = WHITE; font(ctx, 650, N); ctx.fillText('Desarrollado por 8G', pad, y + N * u);
    return out;
  }

  function data({ time, lat, lon, accuracy, age, levels, source, street, reference, warnings }) {
    const d = new Date(time), p = n => String(n).padStart(2, '0');
    return {
      date: `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`,
      time: `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`,
      fields: [...levels, ['Precisión del GPS', `±${Math.round(accuracy)} m`]],
      wide: [['Coordenadas (WGS84)', `${lat.toFixed(6)}, ${lon.toFixed(6)}`], ...(street ? [['Dirección referencial', street]] : []), ...(reference ? [['Referencia', reference]] : [])],
      notes: [`Fecha y hora del dispositivo. Ubicación obtenida ${Math.max(0, Math.round(age / 1000))} s antes de la captura. Cartografía: ${source}. Resultado orientativo.`, ...(warnings.length ? ['Verificar: ' + warnings.join('; ') + '.'] : [])],
      alert: warnings.length > 0
    };
  }
  root.SitpolSello = { draw, data };
})(window);
