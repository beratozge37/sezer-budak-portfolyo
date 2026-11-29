(async () => {
  const $ = (q) => document.querySelector(q);
  const clone = (v) => JSON.parse(JSON.stringify(v));
  let data = clone(window.SITE);
  let files = {};          // "images/..." -> data URL (henüz kaydedilmemiş yüklemeler)
  let tab = 0;
  let timer = 0;

  const say = (t) => ($("#durum").textContent = t);
  const el = (tag, props = {}, ...kids) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...kids.filter(Boolean));
    return node;
  };

  /* ---------- taslak ---------- */
  const saveDraft = () => window.Taslak.yaz({ veri: data, dosyalar: files });
  const changed = () => {
    say("Kaydedilmemiş değişiklik var");
    clearTimeout(timer);
    timer = setTimeout(() => saveDraft().catch(() => say("Taslak tarayıcıda saklanamadı. Hemen kaydet.")), 400);
  };

  /* ---------- alanlar ----------  [anahtar, etiket, tür] */
  const text = (obj, key, label, type = "text") => {
    const long = type === "long" || type === "lines";
    const input = el(long ? "textarea" : "input");
    if (!long) input.type = type;
    if (type === "checkbox") {
      input.checked = !!obj[key];
      input.onchange = () => { obj[key] = input.checked; changed(); };
    } else {
      input.value = type === "lines" ? (obj[key] || []).join("\n") : obj[key] || (type === "color" ? "#e5562b" : "");
      input.oninput = () => {
        obj[key] = type === "lines" ? input.value.split("\n").map((s) => s.trim()).filter(Boolean) : input.value;
        changed();
      };
    }
    return el("label", {}, label, input);
  };

  const readFile = (file) => new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = () => no(r.error);
    r.readAsDataURL(file);
  });

  // fotoğrafları küçültür: en uzun kenar 2000 px, JPEG
  async function prepare(file) {
    if (file.type === "application/pdf") return { url: await readFile(file), ext: "pdf" };
    const img = new Image();
    img.src = await readFile(file);
    await img.decode();
    const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = el("canvas", { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
    const g = canvas.getContext("2d");
    g.fillStyle = "#fff";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(img, 0, 0, canvas.width, canvas.height);
    return { url: canvas.toDataURL("image/jpeg", .85), ext: "jpg" };
  }

  const slug = (s) => String(s).toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "dosya";

  async function upload(file) {
    const { url, ext } = await prepare(file);
    const path = `images/${slug(file.name.replace(/\.[^.]+$/, ""))}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}.${ext}`;
    files[path] = url;
    return path;
  }

  const filePicker = (label, accept, multiple, done) => {
    const input = el("input", { type: "file", accept, multiple });
    input.onchange = async () => {
      try {
        say("Dosya hazırlanıyor…");
        const paths = [];
        for (const f of input.files) paths.push(await upload(f));
        done(paths);
        changed();
        render();
      } catch {
        say("Bu dosya açılamadı. JPG, PNG veya WEBP dene (HEIC desteklenmiyor).");
      }
    };
    return el("label", { className: "dosya", tabIndex: 0, onkeydown: (e) => e.key === "Enter" && input.click() }, label, input);
  };

  const image = (obj, key, label, accept = "image/*") => {
    const value = obj[key];
    return el("div", { className: "alan" }, label,
      el("div", { className: "gorsel" },
        value && !value.endsWith(".pdf") ? el("img", { src: files[value] || value, alt: "" }) : null,
        el("code", {}, value || "Boş (örnek çizim gösterilir)"),
        filePicker("Dosya seç", accept, false, ([p]) => (obj[key] = p)),
        value ? el("button", { type: "button", className: "sil", onclick: () => { obj[key] = ""; changed(); render(); } }, "Kaldır") : null));
  };

  const mover = (list, i) => {
    const btn = (label, fn, disabled) => el("button", { type: "button", disabled, onclick: () => { fn(); changed(); render(); } }, label);
    const swap = (j) => () => ([list[i], list[j]] = [list[j], list[i]]);
    return el("div", { className: "satir" },
      btn("↑ Yukarı", swap(i - 1), i === 0),
      btn("↓ Aşağı", swap(i + 1), i === list.length - 1),
      el("button", { type: "button", className: "sil", onclick: () => { if (confirm("Bu öğe silinsin mi?")) { list.splice(i, 1); changed(); render(); } } }, "Sil"));
  };

  const openItems = new WeakSet();
  const listEditor = (list, title, fields, blank, addLabel) => [
    ...list.map((item, i) => {
      const d = el("details", { open: openItems.has(item) },
        el("summary", {}, title(item) || "(adsız)"),
        el("div", {}, ...fields(item), mover(list, i)));
      d.ontoggle = () => (d.open ? openItems.add(item) : openItems.delete(item));
      return d;
    }),
    el("button", { type: "button", className: "ana", onclick: () => { const item = blank(); list.push(item); openItems.add(item); changed(); render(); } }, addLabel)
  ];

  const gallery = (p) => {
    p.gorseller ||= [];
    return el("div", { className: "alan" }, "Proje görselleri",
      ...p.gorseller.map((_, i) => el("div", {}, image(p.gorseller, i, `Görsel ${i + 1}`),
        el("button", { type: "button", className: "sil", onclick: () => { p.gorseller.splice(i, 1); changed(); render(); } }, "Bu satırı sil"))),
      filePicker("+ Görsel ekle (birden fazla seçilebilir)", "image/*", true, (paths) => {
        p.gorseller = p.gorseller.filter(Boolean).concat(paths);
      }));
  };

  /* ---------- sekmeler ---------- */
  const tabs = [
    ["Genel", () => [
      text(data, "isim", "Ad soyad"), text(data, "unvan", "Unvan"), text(data, "sehir", "Şehir"), text(data, "okul", "Okul ve bölüm"),
      text(data, "slogan", "Slogan"), text(data, "manifesto", "Yaklaşım yazısı", "long"),
      text(data, "hakkimda", "Hakkımda (her satır bir paragraf)", "lines"),
      image(data, "portre", "Portre fotoğrafı"), text(data, "renk", "Vurgu rengi", "color")]],
    ["Projeler", () => listEditor(data.projeler, (p) => p.ad, (p) => [
      text(p, "ad", "Proje adı"), text(p, "yil", "Yıl"), text(p, "tur", "Tür"), text(p, "yer", "Yer"), text(p, "alan", "Alan"), text(p, "ders", "Ders"),
      text(p, "ozet", "Kısa özet"), text(p, "metin", "Açıklama (her satır bir paragraf)", "lines"),
      image(p, "kapak", "Kapak görseli"), gallery(p), text(p, "temsili", "Temsili örnek (gerçek projede işareti kaldır)", "checkbox")],
      () => ({ id: `proje-${Date.now().toString(36)}`, ad: "Yeni proje", yil: String(new Date().getFullYear()), tur: "", yer: "", alan: "", ders: "", temsili: false, ozet: "", metin: [], kapak: "", gorseller: [] }), "+ Proje ekle")],
    ["Çizimler", () => listEditor(data.cizimler, (d) => d.baslik, (d) => [
      text(d, "baslik", "Başlık"), text(d, "kategori", "Kategori (Eskiz, Plan, Görünüş, Malzeme, Maket…)"), image(d, "gorsel", "Görsel")],
      () => ({ baslik: "Yeni çizim", kategori: "Eskiz", gorsel: "" }), "+ Çizim ekle")],
    ["Deneyim", () => [
      ...listEditor(data.zamanCizelgesi, (z) => `${z.yil} ${z.baslik}`, (z) => [
        text(z, "yil", "Yıl"), text(z, "baslik", "Başlık"), text(z, "yer", "Yer"), text(z, "temsili", "Temsili örnek (gerçek bilgide işareti kaldır)", "checkbox")],
        () => ({ yil: String(new Date().getFullYear()), baslik: "Yeni deneyim", yer: "", temsili: false }), "+ Deneyim ekle"),
      text(data, "araclar", "Programlar ve beceriler (her satıra bir tane)", "lines")]],
    ["Süreç", () => [
      el("p", { className: "not" }, "Kaydırdıkça değişen oda diyagramının dört adımı."),
      ...data.surec.flatMap((a, i) => [text(a, "baslik", `${i + 1}. adım başlığı`), text(a, "metin", `${i + 1}. adım yazısı`, "long")])]],
    ["İletişim", () => [
      el("p", { className: "not" }, "Boş bıraktığın alanlar sitede görünmez."),
      text(data.iletisim, "eposta", "E-posta", "email"), text(data.iletisim, "instagram", "Instagram linki", "url"),
      text(data.iletisim, "linkedin", "LinkedIn linki", "url"), text(data.iletisim, "behance", "Behance linki", "url"),
      image(data.iletisim, "cv", "CV (PDF)", "application/pdf")]],
    ["Kaydet ve yayınla", () => [publishPanel]]
  ];

  function render() {
    $("#sekmeler").replaceChildren(...tabs.map(([name], i) =>
      el("button", { type: "button", ariaCurrent: String(i === tab), onclick: () => { tab = i; render(); scrollTo(0, 0); } }, name)));
    $("#form").replaceChildren(...tabs[tab][1]());
  }

  /* ---------- kaydetme ---------- */
  const contentJs = () => `/* Sitenin bütün içeriği. Elle düzenlemek yerine admin.html panelini kullanabilirsin. */\nwindow.SITE = ${JSON.stringify(data, null, 2)};\n`;
  const usedFiles = () => {
    const all = JSON.stringify(data);
    return Object.entries(files).filter(([path]) => all.includes(`"${path}"`));
  };
  const toBytes = (url) => Uint8Array.from(atob(url.split(",")[1]), (c) => c.charCodeAt(0));

  async function saveToFolder() {
    if (!window.showDirectoryPicker) return say("Bu tarayıcı klasöre yazamıyor. Chrome/Edge kullan ya da content.js indir.");
    try {
      const dir = await window.showDirectoryPicker({ mode: "readwrite" });
      await dir.getFileHandle("index.html");   // doğru klasör mü?
      const images = await dir.getDirectoryHandle("images", { create: true });
      const write = async (folder, name, body) => {
        const w = await (await folder.getFileHandle(name, { create: true })).createWritable();
        await w.write(body);
        await w.close();
      };
      for (const [path, url] of usedFiles()) await write(images, path.slice("images/".length), toBytes(url));
      await write(dir, "content.js", contentJs());
      // görseller klasörde durduğu için taslak artık gerekmiyor, ama GitHub gönderimi için bellekte kalır
      clearTimeout(timer);
      await saveDraft();
      say("Klasöre kaydedildi ✓ Siteyi yenile.");
    } catch (e) {
      if (e.name === "AbortError") return;
      say(e.name === "NotFoundError" ? "Yanlış klasör: içinde index.html olan klasörü seç." : `Kaydedilemedi: ${e.message}`);
    }
  }

  async function publish() {
    const repo = $("#gh-depo").value.trim(), branch = $("#gh-dal").value.trim(), token = $("#gh-anahtar").value.trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !branch || !token) return say("Depo, dal ve anahtar alanlarını doldur.");
    const api = async (path, method = "GET", body) => {
      const r = await fetch(`https://api.github.com/repos/${repo}/${path}`, {
        method, cache: "no-store",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
        body: body && JSON.stringify(body)
      });
      if (!r.ok) throw new Error({ 401: "Anahtar geçersiz.", 403: "Anahtarın yazma izni yok.", 404: "Depo veya dal bulunamadı (ya da anahtarın izni yok).", 422: "Depo bu sırada değişti, tekrar dene." }[r.status] || `GitHub hatası ${r.status}`);
      return r.json();
    };
    const button = $("#gh-gonder");
    button.disabled = true;
    try {
      say("GitHub’a gönderiliyor…");
      const head = (await api(`git/ref/heads/${branch}`)).object.sha;
      const baseTree = (await api(`git/commits/${head}`)).tree.sha;
      const tree = [{ path: "content.js", mode: "100644", type: "blob", content: contentJs() }];
      for (const [path, url] of usedFiles()) {
        const blob = await api("git/blobs", "POST", { content: url.split(",")[1], encoding: "base64" });
        tree.push({ path, mode: "100644", type: "blob", sha: blob.sha });
      }
      const newTree = await api("git/trees", "POST", { base_tree: baseTree, tree });
      const commit = await api("git/commits", "POST", { message: "İçerik güncellendi (yönetici paneli)", tree: newTree.sha, parents: [head] });
      await api(`git/refs/heads/${branch}`, "PATCH", { sha: commit.sha });
      say("GitHub’a gönderildi ✓");
    } catch (e) {
      say(e.message);
    } finally {
      button.disabled = false;
    }
  }

  // yayın paneli bir kez oluşturulur ki yazılanlar sekme değişince kaybolmasın
  const publishPanel = el("div", { style: "display:grid;gap:.9rem" });
  publishPanel.append($("#yayin").content.cloneNode(true));
  const q = (s) => publishPanel.querySelector(s);
  q("#gh-depo").value = "beratozge37/sezer-budak-portfolyo";
  q("#gh-gonder").onclick = publish;
  q("#indir").onclick = () => {
    const a = el("a", { href: URL.createObjectURL(new Blob([contentJs()], { type: "text/javascript" })), download: "content.js" });
    a.click();
    URL.revokeObjectURL(a.href);
    if (usedFiles().length) say("Not: indirilen dosyada yeni görseller yok. Onlar için Klasöre kaydet’i kullan.");
  };
  q("#vazgec").onclick = async () => {
    if (!confirm("Kaydedilmemiş bütün değişiklikler silinsin mi?")) return;
    clearTimeout(timer);
    await window.Taslak.sil();
    location.reload();
  };

  $("#klasor").onclick = saveToFolder;
  $("#onizle").onclick = () => {
    const win = window.open("about:blank", "onizleme");
    clearTimeout(timer);
    saveDraft().then(() => (win.location = `index.html?onizleme&t=${Date.now()}`)).catch(() => say("Önizleme açılamadı."));
  };

  try {
    const draft = await window.Taslak.oku();
    if (draft) {
      data = draft.veri;
      files = draft.dosyalar;
      say("Tarayıcıdaki taslak yüklendi");
    }
  } catch {
    say("Tarayıcı taslak saklamaya izin vermiyor. Çıkmadan önce kaydet.");
  }
  render();
})();
