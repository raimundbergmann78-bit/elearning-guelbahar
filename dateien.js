(function () {
  var M = window.__DATEIEN, schluessel = null;
  function b64(t) { return Uint8Array.from(atob(t), function (c) { return c.charCodeAt(0); }); }
  function holen() {
    if (!schluessel) {
      var zugang = sessionStorage.getItem("elearning_guelbahar") || "";
      schluessel = crypto.subtle.importKey("raw", new TextEncoder().encode(zugang), "PBKDF2", false, ["deriveKey"]).then(function (k) {
        return crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64(M.salz), iterations: M.runden, hash: "SHA-256" }, k, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
      });
    }
    return schluessel;
  }
  async function entschluesseln(id) {
    var d = M.liste[id], antwort = await fetch(d.f);
    if (!antwort.ok) throw new Error("fehlt");
    var daten = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(d.iv) }, await holen(), await antwort.arrayBuffer());
    return URL.createObjectURL(new Blob([daten], { type: d.mime }));
  }
  document.querySelectorAll("[data-datei]").forEach(function (knopf) {
    knopf.addEventListener("click", async function () {
      var id = knopf.getAttribute("data-datei"), d = M.liste[id], text = knopf.textContent;
      knopf.disabled = true; knopf.textContent = "Lädt … (" + d.groesse + ")";
      try {
        var url = await entschluesseln(id);
        if (d.mime === "video/mp4") {
          var v = document.createElement("video"); v.controls = true; v.src = url;
          var box = knopf.closest(".video"); box.innerHTML = ""; box.appendChild(v); v.play(); return;
        }
        var a = document.createElement("a"); a.href = url;
        if (/^(application\/pdf|image\/|text\/plain)/.test(d.mime)) { a.target = "_blank"; a.rel = "noopener"; } else { a.download = d.name; }
        document.body.appendChild(a); a.click(); a.remove();
        knopf.textContent = text;
      } catch (e) { knopf.textContent = "Fehler – Seite neu laden"; }
      finally { knopf.disabled = false; }
    });
  });
  document.getElementById("abmelden").addEventListener("click", function () { sessionStorage.removeItem("elearning_guelbahar"); location.reload(); });
  (async function () {
    for (var bild of document.querySelectorAll("[data-bild]")) {
      try { bild.src = await entschluesseln(bild.getAttribute("data-bild")); bild.onclick = function () { window.open(this.src, "_blank"); }; } catch (e) {}
    }
  })();
})();
