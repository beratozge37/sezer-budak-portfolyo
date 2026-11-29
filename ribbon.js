/* Yansımalı S eğrisi galeri (WebGL 2).
   Kaynak: "Reflective S-Curve WebGL Gallery", &Toc — https://codepen.io/ol-ivier
   Bu siteye uyarlandı: sayfa kaydırmasıyla döner, proje görsellerini kullanır.

   createRibbon(...) galeri çalışamayacaksa null döner; site o zaman düz yatay galeriyi gösterir. */
window.createRibbon = function ({ stage, canvas, items, onChange, onFocus }) {
  // index.html çift tıklanarak açıldığında tarayıcı, klasördeki fotoğrafları WebGL'e vermez.
  if (location.protocol === "file:" && items.some((p) => !p.src.startsWith("data:"))) return null;
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  if (!gl || !items.length) return null;

  const CARD_HEIGHT = 1.95, GAP = .42, AMP = 1.35, FREQ = .68, FOV = Math.PI / 4;

  const cardVS = `#version 300 es
    layout(location = 0) in vec3 aPosition;
    layout(location = 1) in vec2 aTexCoord;
    uniform mat4 uProjection, uView;
    uniform float uArcCenter, uWidth, uHeight, uOffsetY, uAmp, uFreq, uFocusBlend, uFullWidth, uFullHeight;
    out vec2 vTexCoord;
    out vec3 vLocalPos;
    out float vWorldX, vSlope;

    float arcLengthToX(float targetS) {
      float absS = abs(targetS), x = 0.0, s = 0.0;
      const int STEPS = 28;
      float dx = absS / float(STEPS);
      for (int i = 0; i < STEPS; i++) {
        float dzdx = -uAmp * uFreq * cos(uFreq * (x + dx * 0.5));
        float ds = sqrt(1.0 + dzdx * dzdx) * dx;
        if (s + ds >= absS) { x += (absS - s) / sqrt(1.0 + dzdx * dzdx); break; }
        s += ds;
        x += dx;
      }
      return x * sign(targetS);
    }

    void main() {
      vLocalPos = aPosition;
      vTexCoord = aTexCoord;
      float x = arcLengthToX(uArcCenter + aPosition.x * uWidth);
      vec3 ribbonPos = vec3(x, aPosition.y * uHeight + uOffsetY, -uAmp * sin(uFreq * x));
      vec3 fullPos = vec3(aPosition.x * uFullWidth, aPosition.y * uFullHeight + uOffsetY, 0.15);
      vWorldX = mix(x, 0.0, uFocusBlend);
      vSlope = mix(-uAmp * uFreq * cos(uFreq * x), 0.0, uFocusBlend);
      gl_Position = uProjection * uView * vec4(mix(ribbonPos, fullPos, uFocusBlend), 1.0);
    }`;

  const cardFS = `#version 300 es
    precision highp float;
    in vec2 vTexCoord;
    in vec3 vLocalPos;
    in float vWorldX, vSlope;
    uniform sampler2D uTexture;
    uniform float uIsReflection, uOpacity, uAspect, uFocusBlend;
    out vec4 fragColor;

    void main() {
      float edgeFade = 1.0 - smoothstep(4.2, 6.4, abs(vWorldX));
      if (edgeFade <= 0.001 || uOpacity <= 0.001) discard;
      float borderScale = mix(0.012, 0.005, uFocusBlend);
      vec2 borderSize = vec2(borderScale / max(uAspect, 0.5), borderScale);
      vec2 border = smoothstep(vec2(0.0), borderSize, vTexCoord) * smoothstep(vec2(0.0), borderSize, 1.0 - vTexCoord);
      float borderMask = border.x * border.y;
      float normalZ = 1.0 / sqrt(1.0 + vSlope * vSlope);
      float shade = mix(0.84 + 0.16 * clamp(normalZ * 0.9 + vSlope * normalZ * 0.35, 0.0, 1.0), 1.0, uFocusBlend);
      float alpha = uOpacity * edgeFade;

      if (uIsReflection > 0.5) {
        float h = clamp(vLocalPos.y, 0.0, 1.0);
        vec2 uv = vTexCoord;
        uv.x += sin(vLocalPos.y * 45.0) * 0.003 * h;
        vec3 color = mix(vec3(0.75), textureLod(uTexture, uv, h * 3.2).rgb, borderMask) * shade;
        float strength = pow(1.0 - h, 1.75) * mix(0.65, 0.72, uFocusBlend);
        fragColor = vec4(color * strength, strength * alpha);
      } else {
        fragColor = vec4(mix(vec3(0.92), texture(uTexture, vTexCoord).rgb, borderMask) * shade, alpha);
      }
    }`;

  const floorVS = `#version 300 es
    layout(location = 0) in vec3 aPosition;
    uniform mat4 uProjection, uView;
    out vec3 vWorldPos;
    void main() { vWorldPos = aPosition; gl_Position = uProjection * uView * vec4(aPosition, 1.0); }`;

  const floorFS = `#version 300 es
    precision highp float;
    in vec3 vWorldPos;
    uniform vec3 uBase;
    out vec4 fragColor;
    void main() {
      float spot = exp(-length(vWorldPos.xz * vec2(0.35, 0.7)) * 0.22) * 0.12;
      float grain = fract(sin(dot(vWorldPos.xz * 40.0, vec2(12.9898, 78.233))) * 43758.5453) * 0.015;
      fragColor = vec4(uBase + vec3(spot + grain), 0.45);
    }`;

  const program = (vs, fs) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    if (gl.getProgramParameter(p, gl.LINK_STATUS)) return p;
    console.warn("Galeri gölgelendiricisi derlenemedi:", gl.getProgramInfoLog(p));
    return null;
  };
  const card = program(cardVS, cardFS), floor = program(floorVS, floorFS);
  if (!card || !floor) return null;

  const uniforms = (p, names) => Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, "u" + n)]));
  const U = uniforms(card, ["Projection", "View", "ArcCenter", "Width", "Height", "OffsetY", "Amp", "Freq", "IsReflection", "Opacity", "Aspect", "FocusBlend", "FullWidth", "FullHeight"]);
  const F = uniforms(floor, ["Projection", "View", "Base"]);

  const mesh = (data, attributes, stride) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    attributes.forEach(([size, offset], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride, offset);
    });
    return vao;
  };
  const SEGMENTS = 40, strip = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    const u = i / SEGMENTS;
    strip.push(u - .5, 0, 0, u, 1, u - .5, 1, 0, u, 0);
  }
  const cardVAO = mesh(strip, [[3, 0], [2, 12]], 20);
  const floorVAO = mesh([-50, 0, -50, 50, 0, -50, -50, 0, 50, 50, 0, 50], [[3, 0]], 12);

  // Az sayıda proje olduğunda şerit boş kalmasın diye liste tekrarlanır.
  const N = items.length;
  const textures = items.map((item) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([60, 58, 55, 255]));
    return tex;
  });
  const aspects = items.map(() => 4 / 3);
  items.forEach((item, i) => {
    const img = new Image();
    if (/^https?:/.test(item.src)) img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        gl.bindTexture(gl.TEXTURE_2D, textures[i]);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        // çok geniş veya çok uzun görseller şeridi bozmasın
        aspects[i] = Math.min(1.8, Math.max(.65, img.naturalWidth / img.naturalHeight || 4 / 3));
      } catch (e) {
        console.warn("Görsel galeriye yüklenemedi:", item.src.slice(0, 60), e);
      }
    };
    img.src = item.src;
  });
  const cards = Array.from({ length: N * Math.max(1, Math.ceil(8 / N)) }, (_, i) => ({ item: i % N, blend: 0 }));

  function perspective(aspect) {
    const f = 1 / Math.tan(FOV / 2), near = .1, far = 100, nf = 1 / (near - far);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
  }
  function lookAt(eye, center) {
    const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((a) => a / l); };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const z = norm(eye.map((a, i) => a - center[i])), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
  }
  function project(p, view, proj, w, h) {
    const mul = (m, v) => [0, 1, 2, 3].map((r) => m[r] * v[0] + m[r + 4] * v[1] + m[r + 8] * v[2] + m[r + 12] * v[3]);
    const c = mul(proj, mul(view, [...p, 1]));
    return [(c[0] / c[3] * .5 + .5) * w, (.5 - c[1] / c[3] * .5) * h];
  }
  function arcToXZ(arc) {
    const absS = Math.abs(arc), dx = absS / 16;
    let x = 0, s = 0;
    for (let i = 0; i < 16; i++) {
      const slope = -AMP * FREQ * Math.cos(FREQ * (x + dx * .5)), k = Math.sqrt(1 + slope * slope);
      if (s + k * dx >= absS) { x += (absS - s) / k; break; }
      s += k * dx;
      x += dx;
    }
    x *= Math.sign(arc);
    return [x, -AMP * Math.sin(FREQ * x)];
  }

  let target = 0, current = 0, focused = null, globalBlend = 0, active = -1;
  let mouseX = 0, mouseY = 0, bounds = [], frame = 0, base = [.04, .04, .05];

  const setFocus = (slot) => {
    if (slot === focused) return;
    focused = slot;
    onFocus(slot !== null);
  };

  function render() {
    frame = requestAnimationFrame(render);
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);

    current += (target - current) * .1;
    globalBlend += ((focused !== null ? 1 : 0) - globalBlend) * .09;
    cards.forEach((c, i) => (c.blend += ((focused === i ? 1 : 0) - c.blend) * .09));

    const aspect = width / height;
    const farZ = aspect < .75 ? 9.2 : aspect < 1.2 ? 7.7 : 6.8;
    const nearZ = 4.65;
    const mix = (a, b) => a + (b - a) * globalBlend;
    const proj = perspective(aspect);
    const view = lookAt([mix(mouseX * .55, mouseX * .12), mix(2.05 - mouseY * .22, 1.68 - mouseY * .08), mix(farZ, nearZ)], [0, mix(.65, .95), 0]);
    const visibleH = 2 * (nearZ - .15) * Math.tan(FOV / 2), visibleW = visibleH * aspect;

    // kartların şerit üzerindeki yerleri
    let cursor = 0;
    const centers = cards.map((c, i) => {
      const w = CARD_HEIGHT * aspects[c.item];
      const center = i ? cursor + w / 2 : 0;
      cursor = i ? cursor + w + GAP : w / 2 + GAP;
      return center;
    });
    const total = cursor + CARD_HEIGHT * aspects[cards[0].item] / 2;
    const count = cards.length, wrapped = ((current % count) + count) % count, from = Math.floor(wrapped);
    const end = from === count - 1 ? total : centers[from + 1];
    const camera = centers[from] + (end - centers[from]) * (wrapped - from);

    bounds = [];
    const list = cards.map((c, i) => {
      let arc = centers[i] - camera;
      while (arc > total / 2) arc -= total;
      while (arc < -total / 2) arc += total;
      const a = aspects[c.item], w = CARD_HEIGHT * a, z = arcToXZ(arc)[1];
      let fullH = visibleH * .62, fullW = fullH * a;
      if (fullW > visibleW * .86) { fullW = visibleW * .86; fullH = fullW / a; }
      const corners = [-.5, .5].flatMap((side) => {
        const [x, cz] = arcToXZ(arc + w * side);
        return [project([x, 0, cz], view, proj, width, height), project([x, CARD_HEIGHT, cz], view, proj, width, height)];
      });
      const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]);
      if (Math.abs(arc) < 6) bounds.push({ slot: i, depth: z, x1: Math.min(...xs), x2: Math.max(...xs), y1: Math.min(...ys), y2: Math.max(...ys) });
      return { i, item: c.item, arc, w, a, fullW, fullH, blend: c.blend, opacity: Math.max(0, 1 - (globalBlend - c.blend) * 1.45), depth: c.blend > .001 ? 100 + c.blend : z };
    }).sort((a, b) => a.depth - b.depth);

    gl.clearColor(...base.map((v) => v * .75), 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const draw = (reflection) => {
      gl.useProgram(card);
      gl.bindVertexArray(cardVAO);
      gl.uniformMatrix4fv(U.Projection, false, proj);
      gl.uniformMatrix4fv(U.View, false, view);
      gl.uniform1f(U.Amp, AMP);
      gl.uniform1f(U.Freq, FREQ);
      gl.uniform1f(U.IsReflection, reflection ? 1 : 0);
      gl.uniform1f(U.Height, reflection ? -CARD_HEIGHT : CARD_HEIGHT);
      gl.uniform1f(U.OffsetY, reflection ? -.002 : 0);
      for (const c of list) {
        if (c.opacity <= .001) continue;
        gl.uniform1f(U.ArcCenter, c.arc);
        gl.uniform1f(U.Width, c.w);
        gl.uniform1f(U.Opacity, c.opacity);
        gl.uniform1f(U.Aspect, c.a);
        gl.uniform1f(U.FocusBlend, c.blend);
        gl.uniform1f(U.FullWidth, c.fullW);
        gl.uniform1f(U.FullHeight, reflection ? -c.fullH : c.fullH);
        gl.bindTexture(gl.TEXTURE_2D, textures[c.item]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (SEGMENTS + 1) * 2);
      }
    };
    draw(true);
    gl.useProgram(floor);
    gl.bindVertexArray(floorVAO);
    gl.uniformMatrix4fv(F.Projection, false, proj);
    gl.uniformMatrix4fv(F.View, false, view);
    gl.uniform3fv(F.Base, base);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    draw(false);

    const now = focused !== null ? cards[focused].item : ((Math.round(current) % N) + N) % N;
    if (now !== active) onChange((active = now));
  }

  // yalnızca ekrandayken çizer (pil ve işlemci tasarrufu)
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (!entry.isIntersecting) return;
    base = getComputedStyle(stage).getPropertyValue("--stage").trim().match(/\w\w/g).map((h) => parseInt(h, 16) / 255);
    frame = requestAnimationFrame(render);
  }).observe(stage);

  const hit = (e) => {
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    return bounds.filter((b) => x >= b.x1 && x <= b.x2 && y >= b.y1 && y <= b.y2).sort((a, b) => b.depth - a.depth)[0]?.slot ?? null;
  };
  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    mouseX = (e.clientX / innerWidth - .5) * 2;
    mouseY = (e.clientY / innerHeight - .5) * 2;
    canvas.style.cursor = focused !== null ? "zoom-out" : hit(e) !== null ? "zoom-in" : "grab";
  });

  return {
    // t: 0 ile proje sayısı-1 arasında konum
    go(t) {
      if (Math.abs(t - target) > .02) setFocus(null);
      target = t;
    },
    click(e) { setFocus(focused !== null ? null : hit(e)); },
    close() { setFocus(null); },
    get focused() { return focused !== null; }
  };
};
