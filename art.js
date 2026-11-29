/* Gerçek görsel eklenene kadar kullanılan temsili iç mekân çizimleri. */
window.placeholderArt = function (type, seed) {
  let s = 7;
  for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) % 2147483647;
  const rnd = (a, b) => { s = (s * 48271) % 2147483647; return a + (s / 2147483647) * (b - a); };
  const pick = (list) => list[Math.floor(rnd(0, list.length - .001))];
  const [bg, fg, hi] = pick([["#ddd5c6", "#231f1a", "#c9593a"], ["#1f3a4d", "#eaf2f5", "#e6a95b"], ["#b9573b", "#fff3e8", "#2f3a32"], ["#34423a", "#ece6d6", "#d99a6c"], ["#e9e4da", "#37322b", "#7d8f72"]]);
  const W = 1200, H = type === "Eskiz" || type === "Maket" ? 1400 : 900;
  const line = (x1, y1, x2, y2, w = 2, o = 1) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${fg}" stroke-width="${w}" opacity="${o}"/>`;
  const rect = (x, y, w, h, sw = 3, fill = fg, o = 0, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" fill-opacity="${o}" stroke="${fg}" stroke-width="${sw}"/>`;
  const circle = (x, y, r, fill = fg, o = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" fill-opacity="${o}" stroke="${fg}" stroke-width="3"/>`;
  let body = "";
  for (let x = 0; x <= W; x += 60) body += line(x, 0, x, H, 1, .07);
  for (let y = 0; y <= H; y += 60) body += line(0, y, W, y, 1, .07);

  if (type === "Plan") {
    body += rect(150, 120, 900, 660, 14);
    const mid = rnd(520, 700);
    body += line(mid, 120, mid, 380, 8) + line(mid, 500, mid, 780, 8) + line(mid, 470, 1050, 470, 8);
    /* koltuk, sehpa, halı */
    body += rect(200, 300, mid - 290, 330, 2, hi, .25) + rect(200, 640, mid - 300, 100, 3, fg, .15, 18) + circle(200 + (mid - 290) / 2, 465, rnd(50, 75)) + rect(185, 330, 90, 220, 3, fg, .15, 18);
    /* yatak, dolap, yemek masası */
    body += rect(mid + 60, 160, 230, 270, 3, fg, .1, 10) + rect(mid + 75, 175, 90, 55, 2, fg, .2, 8) + rect(mid + 185, 175, 90, 55, 2, fg, .2, 8) + rect(970, 490, 70, 280, 3, hi, .4);
    const tx = mid + 140;
    body += circle(tx, 630, 65);
    for (let a = 0; a < 4; a++) body += circle(tx + Math.cos(a * 1.571) * 100, 630 + Math.sin(a * 1.571) * 100, 24, fg, .2);
    body += rect(330, 108, 220, 24, 2, bg, 1) + `<path d="M${mid} 380a120 120 0 0 1 120 120" fill="none" stroke="${fg}" stroke-width="2"/>`;
  } else if (type === "Malzeme") {
    for (let i = 0; i < 9; i++) {
      const x = rnd(80, 840), y = rnd(80, 560), w = rnd(190, 330), h = rnd(150, 300), a = rnd(-9, 9);
      let tex = "";
      if (i % 3 === 0) for (let k = 14; k < h; k += 18) tex += `<path d="M${x} ${y + k}q${w / 4} ${rnd(-14, 14)} ${w / 2} 0t${w / 2} 0" fill="none" stroke="${fg}" opacity=".45"/>`;
      if (i % 3 === 1) for (let k = 0; k < 90; k++) tex += `<circle cx="${x + rnd(6, w - 6)}" cy="${y + rnd(6, h - 6)}" r="${rnd(1, 5)}" fill="${fg}" opacity=".5"/>`;
      body += `<g transform="rotate(${a} ${x + w / 2} ${y + h / 2})">${rect(x, y, w, h, 0, bg, 1)}${rect(x, y, w, h, 2, i % 2 ? hi : fg, rnd(.2, .85))}${tex}</g>`;
    }
  } else if (type === "Maket") {
    /* sandalye maketi */
    const cx = 600, y = 760, w = rnd(230, 290);
    body += `<ellipse cx="${cx}" cy="1130" rx="${w * 1.7}" ry="70" fill="${fg}" opacity=".12"/>`;
    body += rect(cx - w, y - 460, 34, 800, 3, fg, .35) + rect(cx + w - 34, y - 460, 34, 800, 3, fg, .35);
    for (let k = 0; k < 3; k++) body += rect(cx - w + 20, y - 420 + k * 110, w * 2 - 40, 55, 3, hi, .75, 12);
    body += `<path d="M${cx - w} ${y}h${w * 2}l90 110h-${w * 2 + 180}z" fill="${hi}" stroke="${fg}" stroke-width="3"/>`;
    body += rect(cx - w - 90, y + 110, w * 2 + 180, 36, 3, fg, .45) + rect(cx - w - 75, y + 146, 34, 230, 3, fg, .35) + rect(cx + w + 41, y + 146, 34, 230, 3, fg, .35);
  } else if (type === "Görünüş") {
    const floor = 760;
    body += line(0, floor, W, floor, 8) + line(60, 120, 1140, 120, 4);
    let x = 100;
    while (x < 1050) {
      const w = Math.min(rnd(130, 230), 1100 - x);
      body += rect(x, floor - 260, w, 260, 3, fg, .12) + rect(x, floor - 280, w, 20, 3, hi, .8) + line(x + w / 2, floor - 260, x + w / 2, floor, 2) + circle(x + w / 2 - 14, floor - 130, 5) + circle(x + w / 2 + 14, floor - 130, 5);
      if (rnd(0, 1) > .35) {
        body += rect(x + 8, 270, w - 16, 14, 2, fg, .6);
        for (let b = x + 24; b < x + w - 50; b += rnd(35, 60)) { const h = rnd(40, 100); body += rect(b, 270 - h, rnd(18, 32), h, 2, hi, rnd(.2, .8)); }
      } else body += line(x + w / 2, 120, x + w / 2, 300, 2) + `<path d="M${x + w / 2 - 55} 360a55 60 0 0 1 110 0z" fill="${hi}" stroke="${fg}" stroke-width="3"/>`;
      x += w + 6;
    }
  } else {
    /* tek kaçışlı oda perspektifi (eskiz ve proje görselleri) */
    const top = H * .24, bot = H * .66, l = rnd(300, 380), r = rnd(820, 900), vx = (l + r) / 2, vy = (top + bot) / 2;
    const sketch = type === "Eskiz";
    const stroke = (x1, y1, x2, y2, w = 3) => {
      if (!sketch) return line(x1, y1, x2, y2, w);
      let o = "";
      for (let k = 0; k < 2; k++) o += `<path d="M${x1 + rnd(-5, 5)} ${y1 + rnd(-5, 5)}Q${(x1 + x2) / 2 + rnd(-8, 8)} ${(y1 + y2) / 2 + rnd(-8, 8)} ${x2 + rnd(-5, 5)} ${y2 + rnd(-5, 5)}" fill="none" stroke="${fg}" stroke-width="${rnd(1, 2.5)}" opacity="${rnd(.4, .85)}"/>`;
      return o;
    };
    const path = (pts) => pts.slice(1).reduce((o, p, i) => o + stroke(...pts[i], ...p), "");
    [[l, top], [r, top], [r, bot], [l, bot]].forEach(([x, y]) => { body += stroke(x, y, vx + (x - vx) * 4, vy + (y - vy) * 4); });
    body += path([[l, top], [r, top], [r, bot], [l, bot], [l, top]]);
    for (let i = -6; i <= 6; i++) body += line(vx + i * 45, bot, vx + i * 220, H, 1.2, .35);
    /* pencere */
    const wx = l + rnd(40, 110), ww = rnd(170, 240), wy = top + 50, wh = (bot - top) * .55;
    if (!sketch) body += rect(wx, wy, ww, wh, 0, hi, .35);
    body += path([[wx, wy], [wx + ww, wy], [wx + ww, wy + wh], [wx, wy + wh], [wx, wy]]) + stroke(wx + ww / 2, wy, wx + ww / 2, wy + wh, 2);
    /* koltuk */
    const sy = bot + 40, sx = rnd(300, 440), sw = rnd(380, 470);
    if (!sketch) body += rect(sx, sy - 90, sw, 110, 3, fg, .22, 28) + rect(sx - 35, sy - 10, sw + 70, 100, 3, hi, .9, 24);
    else body += path([[sx, sy], [sx, sy - 90], [sx + sw, sy - 90], [sx + sw, sy]]) + path([[sx - 35, sy], [sx + sw + 35, sy], [sx + sw + 35, sy + 90], [sx - 35, sy + 90], [sx - 35, sy]]);
    body += stroke(sx, sy + 90, sx, sy + 125) + stroke(sx + sw, sy + 90, sx + sw, sy + 125);
    /* sarkıt lamba, tablo, bitki */
    const lx = rnd(620, 740);
    body += stroke(lx, 0, lx, top + 60, 2) + `<path d="M${lx - 70} ${top + 130}a70 70 0 0 1 140 0z" fill="${hi}" fill-opacity="${sketch ? 0 : 1}" stroke="${fg}" stroke-width="3"/>`;
    body += rect(r - 170, top + 90, 110, 150, 3, fg, sketch ? 0 : .3);
    const px = r - 40;
    body += rect(px - 35, bot - 20, 70, 80, 3, fg, sketch ? 0 : .4);
    for (let i = 0; i < 9; i++) body += `<path d="M${px} ${bot - 20}q${rnd(-90, 90)} ${rnd(-120, -40)} ${rnd(-110, 110)} ${rnd(-210, -60)}" fill="none" stroke="${fg}" stroke-width="3"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${bg}"/>${body}</svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
};
