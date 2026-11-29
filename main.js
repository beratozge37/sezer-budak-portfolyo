(() => {
  const S = window.SITE;
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const NS = "http://www.w3.org/2000/svg";
  const art = window.placeholderArt;
  const cover = (p) => p.kapak || art("Oda", p.id);
  const tag = (x) => (x.temsili ? ' <em class="tag">temsili</em>' : "");
  const hasMotion = !!(window.gsap && window.ScrollTrigger);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const animate = hasMotion && !reduced;

  /* ---------- içerik ---------- */
  document.title = `${S.isim} — ${S.unvan}`;
  $$("[data-bind]").forEach((el) => (el.textContent = S[el.dataset.bind]));
  $(".year").textContent = new Date().getFullYear();

  $(".steps").innerHTML = S.surec.map((a, i) =>
    `<li class="${i ? "" : "active"}"><span class="mono">0${i + 1}</span><h3>${esc(a.baslik)}</h3><p>${esc(a.metin)}</p></li>`).join("");

  $(".works-track").insertAdjacentHTML("beforeend", S.projeler.map((p) =>
    `<button type="button" class="card" data-id="${esc(p.id)}">
      <div class="card-media"><img src="${esc(cover(p))}" alt="${esc(p.ad)}"></div>
      <div class="card-info"><strong>${esc(p.ad)}${tag(p)}</strong><span class="mono">${esc(p.tur)} · ${esc(p.yil)}</span></div>
    </button>`).join(""));

  $(".index-list").innerHTML = S.projeler.map((p) =>
    `<li><button type="button" data-id="${esc(p.id)}"><span class="mono">${esc(p.yil)}</span><img class="thumb" src="${esc(cover(p))}" alt=""><strong>${esc(p.ad)}</strong><span class="mono">${esc(p.tur)}</span><span class="mono">${esc(p.yer)}</span></button></li>`).join("");

  const drawings = S.cizimler.map((d, i) => ({ ...d, src: d.gorsel || art(d.kategori, d.baslik + i) }));
  $(".drawing-grid").innerHTML = drawings.map((d, i) =>
    `<button type="button" class="drawing" data-i="${i}" data-cat="${esc(d.kategori)}">
      <div class="drawing-media"><img src="${esc(d.src)}" alt="${esc(d.baslik)}" loading="lazy"></div>
      <div class="drawing-cap mono"><span>${esc(d.baslik)}</span><span>${esc(d.kategori)}</span></div>
    </button>`).join("");
  $(".filters").innerHTML = ["Tümü", ...new Set(drawings.map((d) => d.kategori))].map((c, i) =>
    `<button type="button" class="mono" aria-pressed="${!i}">${esc(c)}</button>`).join("");

  $(".portrait img").src = S.portre || art("Eskiz", "portre");
  $(".about-text").innerHTML = S.hakkimda.map((t) => `<p>${esc(t)}</p>`).join("");
  $(".timeline").innerHTML = S.zamanCizelgesi.map((z) =>
    `<li><span class="mono">${esc(z.yil)}</span><span>${esc(z.baslik)}${tag(z)}</span><span>${esc(z.yer)}</span></li>`).join("");

  const tools = S.araclar.map((a) => `<span${/^[ -~]+$/.test(a) && a !== "Maket" ? ' lang="en"' : ""}>${esc(a)}</span>`).join("");
  $(".marquee-track").innerHTML = tools + tools;

  const c = S.iletisim;
  $(".mail").textContent = c.eposta;
  $(".mail").href = `mailto:${c.eposta}`;
  $(".mail").hidden = !c.eposta;
  $(".links").innerHTML = [["Instagram", c.instagram], ["LinkedIn", c.linkedin], ["Behance", c.behance], ["CV indir", c.cv]]
    .filter(([, u]) => u).map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${n} ↗</a>`).join("");

  /* ---------- tema ---------- */
  const themeBtn = $(".theme");
  const setTheme = (t) => {
    document.documentElement.dataset.theme = t;
    themeBtn.textContent = t === "ozalit" ? "Kâğıt" : "Ozalit";
    if (S.renk && t !== "ozalit") document.documentElement.style.setProperty("--accent", S.renk);
    else document.documentElement.style.removeProperty("--accent");
    try { localStorage.setItem("tema", t); } catch {}
  };
  let saved = "";
  try { saved = localStorage.getItem("tema") || ""; } catch {}
  setTheme(saved || "kagit");
  themeBtn.onclick = () => setTheme(document.documentElement.dataset.theme === "ozalit" ? "kagit" : "ozalit");

  /* ---------- giriş çizimi (perspektif yapı) ---------- */
  const hero = $(".hero-drawing");
  const path = (d, cls = "") => {
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", d);
    p.setAttribute("pathLength", "1");
    if (cls) p.setAttribute("class", cls);
    hero.appendChild(p);
  };
  // arka duvar, köşe çizgileri, zemin
  path("M250 150H640V430H250Z", "hot");
  path("M250 150L40 20M640 150L820 20M250 430L20 590M640 430L820 570");
  for (let i = 0; i <= 8; i++) path(`M${250 + i * 48.75} 430L${40 + i * 97.5} 600`);
  [455, 490, 540].forEach((y) => path(`M${250 - (y - 430) * 1.44} ${y}H${640 + (y - 430) * 1.29}`));
  // pencere, koltuk, lamba, tablo, bitki
  path("M290 185H430V340H290ZM360 185V340M290 262H430");
  path("M360 395q0-25 25-25h170q25 0 25 25v20H360zM335 405q25-5 25 20v20h220v-20q0-25 25-20v60H335zM350 465v22M590 465v22", "hot");
  path("M520 0V190M475 232a45 45 0 0 1 90 0Z", "hot");
  path("M545 245H605V320H545Z");
  path("M268 430h38l-6 45h-26zM287 430q-5-70-45-95M287 430q8-80 40-105M287 430q-20-40-52-42");

  /* ---------- aksonometrik oda diyagramı ---------- */
  const massing = $(".massing");
  const U = 38, COS = Math.cos(Math.PI / 6);
  const pt = (x, y, z) => [(x - y) * COS * U, ((x + y) * .5 - z) * U];
  const iso = (...a) => pt(...a).map((v) => v.toFixed(1)).join(",");
  const poly = (pts, cls, o = 1) => `<polygon class="${cls}" opacity="${o.toFixed(2)}" points="${pts.map((p) => iso(...p)).join(" ")}"/>`;
  const seg = (a, b, cls) => `<polyline class="${cls}" points="${iso(...a)} ${iso(...b)}"/>`;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
  const box = (x, y, z, w, d, h, accent) => {
    const X = x + w, Y = y + d, Z = z + h, a = accent ? " accent" : "";
    return poly([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], "left-face" + a) +
      poly([[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]], "right-face" + a) +
      poly([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], "top-face" + a);
  };
  // [x, y, z, genişlik, derinlik, yükseklik, vurgulu] — arkadan öne sıralı
  const furniture = [
    [-3.9, -3.9, 0, .7, 3, 3.2], [-1.2, -3.9, 0, 3.6, .9, .8], [-3.4, -.4, 0, .5, 2.8, 1.25, true], [-2.9, -.4, 0, 1.1, 2.8, .55, true],
    [2.9, -3.4, 0, .8, .8, .9], [-.9, .2, 0, 1.4, 1.8, .5], [1.9, .9, 0, 1.1, 1.1, .75, true], [-3.6, 3, 0, .8, .8, 1.1]
  ];

  function drawRoom(progress) {
    const stage = clamp(progress) * 3;
    const walls = 1.2 + 2.8 * ease(stage / .8), zone = ease((stage - .35) / .65), light = ease((stage - 2.2) / .8);
    let out = poly([[-4, -4, 0], [4, -4, 0], [4, 4, 0], [-4, 4, 0]], "floor-face");
    for (let g = -3; g <= 3; g++) out += seg([g, -4, 0], [g, 4, 0], "site") + seg([-4, g, 0], [4, g, 0], "site");
    out += poly([[-4, -4, 0], [-4, 4, 0], [-4, 4, walls], [-4, -4, walls]], "left-face");
    out += poly([[-4, -4, 0], [4, -4, 0], [4, -4, walls], [-4, -4, walls]], "right-face");
    const h = walls / 4;
    out += poly([[-.8, -4, 1.4 * h], [2.2, -4, 1.4 * h], [2.2, -4, 3.3 * h], [-.8, -4, 3.3 * h]], "window");
    out += seg([.7, -4, 1.4 * h], [.7, -4, 3.3 * h], "site strong");
    if (light > 0) out += poly([[-.8, -4, 0], [2.2, -4, 0], [3.8, 1.5, 0], [.8, 1.5, 0]], "sun", light * .35);
    if (zone > 0) {
      out += poly([[-3.8, -1, 0], [.9, -1, 0], [.9, 2.9, 0], [-3.8, 2.9, 0]], "zone", zone * (1 - light * .5));
      out += poly([[1.2, .1, 0], [3.8, .1, 0], [3.8, 2.9, 0], [1.2, 2.9, 0]], "zone", zone * (1 - light));
      out += `<polyline class="route" opacity="${(zone * (1 - light)).toFixed(2)}" points="${iso(4, 3.4, 0)} ${iso(1, 3.4, 0)} ${iso(1, -2.4, 0)} ${iso(-2.4, -2.4, 0)}"/>`;
    }
    furniture.forEach(([x, y, z, w, d, hh, accent], i) => {
      const t = ease((stage - 1.15 - i * .07) / .45);
      if (t > 0) out += `<g opacity="${t.toFixed(2)}">${box(x, y, z + (1 - t) * 2.5, w, d, hh, accent && light > .5)}</g>`;
    });
    if (light > 0) {
      const [lx, ly] = pt(-.2, 1.1, 3.1), [tx, ty] = pt(-.2, 1.1, 5);
      out += `<g class="lamp" opacity="${light.toFixed(2)}"><circle cx="${lx}" cy="${ly + 24}" r="${40 * light}"/><path d="M${tx} ${ty}L${lx} ${ly}"/><path class="shade" d="M${lx - 26} ${ly + 20}a26 24 0 0 1 52 0z"/></g>`;
      const [px, py] = pt(-3.2, 3.4, 1.1);
      out += `<g class="plant" opacity="${light.toFixed(2)}"><circle cx="${px}" cy="${py - 20 * light}" r="${20 * light}"/></g>`;
    }
    massing.innerHTML = out;
  }
  const steps = $$(".steps li");
  const setStep = (p) => {
    const active = Math.round(p * 3);
    steps.forEach((li, k) => li.classList.toggle("active", k === active));
    $(".step-bar i").style.transform = `scaleX(${p})`;
  };
  drawRoom(animate ? 0 : 1);

  /* ---------- yumuşak kaydırma ---------- */
  let lenis = null;
  if (animate && window.Lenis) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true }); // telefonda adres çubuğu açılıp kapanınca zıplamasın
    lenis = new Lenis({ lerp: .09 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const target = $(a.getAttribute("href"));
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { duration: 1.6 });
    else target.scrollIntoView();
  }));

  /* ---------- proje detayı ---------- */
  const modal = $(".project");
  const lightbox = $(".lightbox");
  let opener = null;
  /* ---------- daktilo efekti ----------
     Harfler baştan yerleşik ama görünmez durur; böylece yazarken satırlar kaymaz. */
  let cursorAt = null;
  function typer(el) {
    const text = el.textContent.trim();
    el.setAttribute("aria-label", text);
    el.innerHTML = text.split(/\s+/).map((w) =>
      `<span class="tw" aria-hidden="true">${[...w].map((ch) => `<span class="ch">${esc(ch)}</span>`).join("")}</span>`).join(" ");
    const chars = $$(".ch", el);
    let shown = -1;
    const show = (n) => {
      if (n === shown) return;
      shown = n;
      chars.forEach((c, i) => c.classList.toggle("on", i < n));
      cursorAt?.classList.remove("caret", "before");
      cursorAt = chars[Math.max(0, n - 1)];
      cursorAt?.classList.add("caret");
      if (!n) cursorAt?.classList.add("before");
    };
    return {
      // speed: harf başına saniye. Dönen tween zaman çizelgesine eklenebilir.
      play(speed = .05, delay = 0, keepCursor = false) {
        const state = { n: 0 };
        return gsap.to(state, {
          n: chars.length, duration: chars.length * speed, delay, ease: "none",
          onStart: () => show(0),
          onUpdate: () => show(Math.round(state.n)),
          onComplete: () => {
            const last = chars[chars.length - 1];
            if (!keepCursor) gsap.delayedCall(1.4, () => last?.classList.remove("caret"));
          }
        });
      }
    };
  }

  const lock = (on) => {
    document.body.style.overflow = on ? "hidden" : "";
    lenis && (on ? lenis.stop() : lenis.start());
    $("main").inert = on;
    $(".top").inert = on;
    $(".cursor").classList.remove("on");
  };

  function showProject(id) {
    const i = S.projeler.findIndex((p) => p.id === id);
    if (i < 0) return hideProject();
    const p = S.projeler[i], next = S.projeler[(i + 1) % S.projeler.length];
    const kinds = ["Plan", "Görünüş", "Malzeme", "Eskiz"];
    const facts = [["Tür", p.tur], ["Yer", p.yer], ["Yıl", p.yil], ["Alan", p.alan], ["Ders", p.ders]].filter(([, v]) => v);
    $(".project-body").innerHTML = `
      <h2 id="project-title">${esc(p.ad)}</h2>
      ${p.temsili ? '<p class="mono label">Temsili örnek proje</p>' : ""}
      <img class="project-cover" src="${esc(cover(p))}" alt="${esc(p.ad)}">
      <dl class="facts">${facts.map(([k, v]) => `<div><dt class="mono">${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      <div class="project-text"><p><em>${esc(p.ozet)}</em></p>${(p.metin || []).map((t) => `<p>${esc(t)}</p>`).join("")}</div>
      <div class="project-gallery">${(p.gorseller || []).map((g, k) =>
        `<img src="${esc(g || art(kinds[k % 4], p.id + k))}" alt="${esc(p.ad)} görseli ${k + 1}">`).join("")}</div>
      <a class="next-project" href="#proje/${esc(next.id)}">Sıradaki: ${esc(next.ad)} →</a>`;
    modal.hidden = false;
    modal.scrollTop = 0;
    lock(true);
    $(".close", modal).focus();
    if (animate) {
      gsap.fromTo(modal, { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: .8, ease: "expo.inOut" });
      typer($("#project-title")).play(.04, .45);
      gsap.from($(".project-body").children, { y: 60, opacity: 0, stagger: .08, delay: .45, duration: .8, ease: "power3.out" });
    }
  }
  function hideProject() {
    if (modal.hidden) return;
    modal.hidden = true;
    lock(false);
    opener && opener.focus({ preventScroll: true });
  }
  const route = () => {
    const m = location.hash.match(/^#proje\/(.+)$/);
    m ? showProject(decodeURIComponent(m[1])) : hideProject();
  };
  const closeProject = () => {
    history.pushState("", "", location.pathname + location.search);
    hideProject();
  };
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-id]");
    if (t) { opener = t; location.hash = `proje/${t.dataset.id}`; }
  });
  $(".close", modal).onclick = closeProject;
  addEventListener("hashchange", route);
  addEventListener("popstate", route);

  /* ---------- çizim görüntüleyici + filtre ---------- */
  let current = 0;
  const visible = () => $$(".drawing").filter((d) => !d.hidden).map((d) => +d.dataset.i);
  const showDrawing = (i) => {
    current = i;
    const d = drawings[i];
    $("img", lightbox).src = d.src;
    $("img", lightbox).alt = d.baslik;
    $("figcaption", lightbox).textContent = `${d.baslik} — ${d.kategori}`;
  };
  const stepDrawing = (dir) => {
    const v = visible();
    showDrawing(v[(v.indexOf(current) + dir + v.length) % v.length]);
  };
  const closeLightbox = () => { lightbox.hidden = true; lock(false); opener && opener.focus({ preventScroll: true }); };
  $(".drawing-grid").addEventListener("click", (e) => {
    const d = e.target.closest(".drawing");
    if (!d) return;
    opener = d;
    lightbox.hidden = false;
    lock(true);
    showDrawing(+d.dataset.i);
    $(".close", lightbox).focus();
  });
  $(".close", lightbox).onclick = closeLightbox;
  $(".prev", lightbox).onclick = () => stepDrawing(-1);
  $(".next", lightbox).onclick = () => stepDrawing(1);
  addEventListener("keydown", (e) => {
    if (!lightbox.hidden) {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") stepDrawing(-1);
      if (e.key === "ArrowRight") stepDrawing(1);
    } else if (!modal.hidden && e.key === "Escape") closeProject();
  });
  $(".filters").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    $$(".filters button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    $$(".drawing").forEach((d) => (d.hidden = b.textContent !== "Tümü" && d.dataset.cat !== b.textContent));
    if (animate) {
      gsap.fromTo($$(".drawing").filter((d) => !d.hidden), { y: 40, opacity: 0 }, { y: 0, opacity: 1, stagger: .05, overwrite: true });
      ScrollTrigger.refresh();
    }
  });

  if (!animate) {
    route();
    $(".works").style.overflowX = "auto";
    return;
  }

  /* =================== ANİMASYONLAR =================== */
  document.documentElement.classList.add("js");
  route();

  // başlıkları kelime kelime böl
  const split = (el) => {
    el.setAttribute("aria-label", el.textContent);
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="w" aria-hidden="true"><span>${esc(w)}</span></span>`).join(" ");
    return $$(".w > span", el);
  };

  const loaderLine = typer($(".loader-line"));
  const name = typer($(".hero-title"));
  const meta = typer($(".hero-meta"));
  const slogan = typer($(".hero-slogan"));
  const count = { v: 0 };
  gsap.set(".loader-path", { attr: { pathLength: 1 }, strokeDasharray: 1, strokeDashoffset: 1 });
  gsap.set(".hero-drawing path", { strokeDasharray: 1, strokeDashoffset: 1 });
  gsap.timeline()
    .to(".loader-path", { strokeDashoffset: 0, duration: 1.6, ease: "power2.inOut" })
    .add(loaderLine.play(.05), .15)
    .to(count, { v: 100, duration: 1.6, ease: "power2.inOut", onUpdate: () => ($(".loader-count").textContent = Math.round(count.v)) }, 0)
    .to(".loader", { yPercent: -100, duration: .9, ease: "expo.inOut" }, "+=.25")
    .set(".loader", { display: "none" })
    .from(".top", { opacity: 0, y: -20, duration: .6, clearProps: "all" }, "-=.3")
    .to(".hero-drawing path", { strokeDashoffset: 0, duration: 2.4, stagger: .06, ease: "power2.inOut" }, "<")
    .add(meta.play(.03), "<")
    .add(name.play(.13), ">.15")
    .add(slogan.play(.045, 0, true), ">.35")
    .from(".scroll-hint", { opacity: 0, duration: .6 }, ">-.4");

  // bölüm etiketleri ve iletişim başlığı ekrana girince yazılır
  $$("main .label, .contact-title").forEach((el) => {
    const t = typer(el);
    ScrollTrigger.create({ trigger: el, start: "top 90%", once: true, onEnter: () => t.play(el.matches("h2") ? .09 : .045) });
  });

  gsap.to(".progress", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: .3 } });

  // giriş paralaksı
  const heroST = { trigger: ".hero", start: "top top", end: "bottom top", scrub: true };
  gsap.to(".hero-drawing", { yPercent: 28, scale: 1.12, ease: "none", scrollTrigger: heroST });
  gsap.to(".hero-grid", { yPercent: 8, ease: "none", scrollTrigger: heroST });
  gsap.to(".hero-text", { yPercent: -18, opacity: .15, ease: "none", scrollTrigger: heroST });

  // manifesto kelimeleri kaydırdıkça belirir
  gsap.from(split($(".manifesto-text")), {
    opacity: .1, stagger: .1, ease: "none",
    scrollTrigger: { trigger: ".manifesto-text", start: "top 80%", end: "bottom 45%", scrub: true }
  });

  // süreç: sabitlenen bölüm (sayfa sırasına göre oluşturulmalı)
  const state = { p: 0 };
  gsap.to(state, {
    p: 1, ease: "none",
    onUpdate: () => { drawRoom(state.p); setStep(state.p); },
    scrollTrigger: { trigger: ".process", start: "top top", end: "+=300%", pin: true, scrub: .6 }
  });

  // projeler: yansımalı S eğrisi galeri; çalışamazsa düz yatay galeri
  if (!ribbonGallery()) flatGallery();

  function ribbonGallery() {
    const section = $(".works"), stage = $(".ribbon"), canvas = $("canvas", stage);
    const open = $(".ribbon-open"), hint = $(".ribbon-hint"), help = hint.textContent;
    const last = S.projeler.length - 1;
    section.classList.add("gl"); // tuval ölçülebilsin diye önce görünür yapılır
    const ribbon = window.createRibbon?.({
      stage, canvas,
      items: S.projeler.map((p) => ({ src: cover(p) })),
      onChange(i) {
        const p = S.projeler[i];
        $(".ribbon-title").innerHTML = esc(p.ad) + tag(p);
        $(".ribbon-meta").textContent = [`${i + 1} / ${last + 1}`, p.tur, p.yer, p.yil].filter(Boolean).join(" · ");
        open.dataset.id = p.id;
      },
      onFocus(on) {
        stage.classList.toggle("focused", on);
        hint.textContent = on ? "Geri dönmek için dokun veya Esc’ye bas" : help;
      }
    });
    if (!ribbon) {
      section.classList.remove("gl");
      return false;
    }

    let index = 0;
    const pin = ScrollTrigger.create({
      trigger: section, start: "top top", end: () => `+=${Math.max(1, last) * innerHeight * .65}`, pin: true, invalidateOnRefresh: true,
      onUpdate(self) {
        // tam sayılarda hafifçe oyalanan geçiş
        const t = self.progress * last, i = Math.floor(t), f = t - i;
        index = Math.round(t);
        ribbon.go(i + f * f * (3 - 2 * f));
      }
    });
    const scrollToY = (y, immediate) => (lenis ? lenis.scrollTo(y, { immediate }) : scrollTo(0, y));
    const yFor = (t) => pin.start + (last ? Math.max(0, Math.min(last, t)) / last : 0) * (pin.end - pin.start);
    $(".ribbon-prev").onclick = () => scrollToY(yFor(index - 1));
    $(".ribbon-next").onclick = () => scrollToY(yFor(index + 1));

    // yana sürükleme sayfa kaydırmasına çevrilir; dikey kaydırma tarayıcıya kalır
    let drag = null;
    canvas.addEventListener("pointerdown", (e) => {
      drag = { x: e.clientX, y: e.clientY, from: scrollY, moved: false };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) < 6 && Math.abs(e.clientY - drag.y) < 6) return;
      drag.moved = true;
      if (ribbon.focused) return;
      const step = (pin.end - pin.start) / Math.max(1, last);
      scrollToY(Math.max(pin.start, Math.min(pin.end, drag.from - (dx / Math.min(innerWidth, 1000)) * 2.2 * step)), true);
    });
    canvas.addEventListener("pointerup", (e) => {
      if (!drag) return;
      if (!drag.moved) ribbon.click(e);
      else if (!ribbon.focused) scrollToY(yFor(index));
      drag = null;
    });
    canvas.addEventListener("pointercancel", () => (drag = null));
    addEventListener("keydown", (e) => e.key === "Escape" && modal.hidden && ribbon.close());
    // ekran kartı bağlantısı koparsa sayfa yenilenince galeri geri gelir
    canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
    return true;
  }

  function flatGallery() {
  const track = $(".works-track");
  const dist = () => Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
  const horizontal = gsap.to(track, {
    x: () => -dist(), ease: "none",
    scrollTrigger: { trigger: ".works", start: "top top", end: () => `+=${dist()}`, pin: true, scrub: .6, invalidateOnRefresh: true }
  });
  $$(".card").forEach((card) => {
    gsap.fromTo($("img", card), { xPercent: -6 }, {
      xPercent: 6, ease: "none",
      scrollTrigger: { trigger: card, containerAnimation: horizontal, start: "left right", end: "right left", scrub: true }
    });
  });
  // klavyeyle gezerken odaklanan kart görünür olsun
  track.addEventListener("focusin", (e) => {
    const card = e.target.closest(".card");
    if (!card || !card.matches(":focus-visible")) return;
    $(".works").scrollLeft = 0;
    const y = horizontal.scrollTrigger.start + Math.min(dist(), Math.max(0, card.offsetLeft - innerWidth * .1));
    lenis ? lenis.scrollTo(y) : scrollTo(0, y);
  });
  }

  // başlık açılışları
  $$(".split:not(.contact-title)").forEach((el) => gsap.from(split(el), {
    yPercent: 145, duration: 1.1, stagger: .09, ease: "expo.out",
    scrollTrigger: { trigger: el, start: "top 90%" }
  }));

  $$(".index-list li, .timeline li").forEach((li) => gsap.from(li, { y: 40, opacity: 0, duration: .8, ease: "power3.out", scrollTrigger: { trigger: li, start: "top 92%" } }));

  $$(".drawing-media, .portrait").forEach((el) => {
    const st = { trigger: el, start: "top 90%" };
    gsap.from(el, { clipPath: "inset(100% 0 0 0)", duration: 1.2, ease: "expo.out", scrollTrigger: st });
    gsap.from($("img", el), { scale: 1.35, duration: 1.5, ease: "expo.out", clearProps: "all", scrollTrigger: st });
  });

  // araç şeridi: sürekli akar, kaydırınca hızlanır
  const loop = gsap.to(".marquee-track", { xPercent: -50, duration: 28, ease: "none", repeat: -1 });
  ScrollTrigger.create({
    onUpdate: (self) => {
      gsap.to(loop, { timeScale: 1 + Math.min(Math.abs(self.getVelocity()) / 300, 6), duration: .2, overwrite: true, onComplete: () => gsap.to(loop, { timeScale: 1, duration: 1 }) });
    }
  });

  // fare efektleri
  if (matchMedia("(pointer: fine)").matches) {
    const cur = $(".cursor"), prev = $(".index-preview");
    const cx = gsap.quickTo(cur, "x", { duration: .35 }), cy = gsap.quickTo(cur, "y", { duration: .35 });
    const px = gsap.quickTo(prev, "x", { duration: .5 }), py = gsap.quickTo(prev, "y", { duration: .5 });
    addEventListener("pointermove", (e) => {
      cx(e.clientX); cy(e.clientY);
      px(Math.min(e.clientX + 30, innerWidth - 300)); py(e.clientY - 105);
    });
    $$(".card").forEach((el) => {
      el.onpointerenter = () => cur.classList.add("on");
      el.onpointerleave = () => cur.classList.remove("on");
    });
    $$(".index-list button").forEach((b) => {
      b.onpointerenter = () => {
        $("img", prev).src = cover(S.projeler.find((p) => p.id === b.dataset.id));
        gsap.to(prev, { opacity: 1, duration: .25 });
      };
      b.onpointerleave = () => gsap.to(prev, { opacity: 0, duration: .25 });
    });
  }

  ScrollTrigger.refresh();
  addEventListener("load", () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
