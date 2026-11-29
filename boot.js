/* Taslak deposu: yönetici panelindeki kaydedilmemiş değişiklikler tarayıcıda tutulur. */
window.Taslak = (() => {
  const open = () => new Promise((ok, no) => {
    const r = indexedDB.open("portfolyo", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("taslak");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  const run = async (mode, fn) => {
    const db = await open();
    return new Promise((ok, no) => {
      const tx = db.transaction("taslak", mode), req = fn(tx.objectStore("taslak"));
      tx.oncomplete = () => { db.close(); ok(req.result); };
      tx.onerror = tx.onabort = () => { db.close(); no(tx.error); };
    });
  };
  return {
    oku: () => run("readonly", (s) => s.get("son")),
    yaz: (v) => run("readwrite", (s) => s.put(v, "son")),
    sil: () => run("readwrite", (s) => s.delete("son"))
  };
})();

/* Sitede: index.html?onizleme açılırsa taslağı gösterir, sonra siteyi başlatır. */
if (document.body.dataset.site !== undefined) (async () => {
  if (new URLSearchParams(location.search).has("onizleme")) {
    try {
      const d = await window.Taslak.oku();
      if (d) {
        const swap = (v) => typeof v === "string" ? d.dosyalar[v] || v
          : Array.isArray(v) ? v.map(swap)
          : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swap(x)])) : v;
        window.SITE = swap(d.veri);
      }
    } catch (e) { console.warn("Taslak okunamadı", e); }
  }
  const s = document.createElement("script");
  s.src = "main.js";
  document.body.appendChild(s);
})();
