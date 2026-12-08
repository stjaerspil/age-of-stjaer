// Stjær Spillet: den fælles top i alle spil. Tilbage-pil øverst til venstre, burgermenu øverst til højre.
// Bruges af spillene her i repoet gennem StjaerUI.start(...) og af spil i egne repoer direkte (de ligger på samme domæne):
//   <link rel="stylesheet" href="../shared/stjaer-top.css" />
//   <script src="../shared/stjaer-top.js"></script>
//   StjaerTop.start(document.getElementById("top"), { punkter: [...] }).then(function (mig) { ... });
//   StjaerTop.start(null, ...)   // uden element: toppen lægges fast oven på spillet (fx et Phaser-lærred i fuld skærm)
// Menuen viser spilleren, Skift spiller eller Log ind, lyd til/fra og spillets egne punkter:
//   var p = StjaerTop.punkt({ ikon: "🐢", tekst: "Langsom", taendt: false, tryk: function (p) { p.opdater({ taendt: !p.taendt }); } });
//   p.opdater({ tekst: "..." });  p.fjern();     // et punkt uden "taendt" er en handling og lukker menuen ved tryk
// Tilbage-pilen går ét skridt tilbage. Som udgangspunkt går den til kortet (/). Et spil med egen menu (bane, sværhedsgrad)
// fortæller toppen, når et barn er inde i en bane, så pilen går til spillets menu i stedet (spillet gemmer selv først):
//   StjaerTop.tilbage(function () { visMenu(); });   // inde i banen
//   StjaerTop.tilbage(null);                          // i spillets menu: pilen går igen til kortet
// Kan kaldes før start(...). Burgermenuen har altid punktet "Til bykortet", så man kan komme helt ud.
// Hændelser på window: "stjaer:lyd" (detail.slukket) og "stjaer:menu" (detail.aaben), fx til at holde pause.
// Lyden deles med forsiden og alle spil i localStorage-nøglen stjaer:lyd-slukket ("1" = slukket).
(function (global) {
  "use strict";
  var KEY = "stjaer:lyd-slukket", SVG = "http://www.w3.org/2000/svg";
  var doc = global.document, menu = null, egne = null;
  var pil = null, tilbageTil = null; // tilbageTil: spillets eget skridt tilbage, eller null = til kortet

  function el(tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function tegning(cls, d) {
    var s = doc.createElementNS(SVG, "svg"), p = doc.createElementNS(SVG, "path");
    s.setAttribute("class", cls); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
    p.setAttribute("d", d); s.appendChild(p);
    return s;
  }
  function send(navn, detail) {
    try { global.dispatchEvent(new global.CustomEvent(navn, { detail: detail })); } catch (e) { /* meget gammel browser */ }
  }

  function lydSlukket() {
    if (global.StjaerLyd) return global.StjaerLyd.erSlukket();
    try { return global.localStorage.getItem(KEY) === "1"; } catch (e) { return false; }
  }
  function slukLyd(slukket) {
    if (global.StjaerLyd) global.StjaerLyd.sluk(slukket);
    else try { global.localStorage.setItem(KEY, slukket ? "1" : "0"); } catch (e) { /* privat vindue */ }
    send("stjaer:lyd", { slukket: slukket });
  }

  /** Én linje i menuen: rund ikon + tekst. tag er "button" eller "a". */
  function linje(tag, ikon, tekst, testid) {
    var b = el(tag, "st-punkt"), i = el("span", "st-ikon", ikon), t = el("span", "st-tekst", tekst);
    if (tag === "button") b.type = "button";
    i.setAttribute("aria-hidden", "true");
    b.setAttribute("aria-label", tekst);
    if (testid) b.setAttribute("data-testid", testid);
    b.appendChild(i); b.appendChild(t);
    return { knap: b, ikon: i, tekst: t };
  }

  function lydLinje() {
    var l = linje("button", "", "", "sound");
    function vis() {
      var slukket = lydSlukket(), tekst = slukket ? "Lyd er slukket" : "Lyd er tændt";
      l.ikon.textContent = slukket ? "🔇" : "🔊";
      l.tekst.textContent = tekst;
      l.knap.setAttribute("aria-label", tekst);
      l.knap.setAttribute("aria-pressed", slukket ? "false" : "true");
    }
    l.knap.addEventListener("click", function () { slukLyd(!lydSlukket()); vis(); });
    global.addEventListener("storage", function (e) { if (e.key === KEY) vis(); });
    vis();
    return l.knap;
  }

  function punkt(def) {
    var l = linje("button", def.ikon, def.tekst, def.id ? "punkt-" + def.id : null);
    var p = {
      taendt: def.taendt,
      opdater: function (nyt) {
        if (nyt.ikon !== undefined) l.ikon.textContent = nyt.ikon;
        if (nyt.tekst !== undefined) { l.tekst.textContent = nyt.tekst; l.knap.setAttribute("aria-label", nyt.tekst); }
        if (nyt.taendt !== undefined) { p.taendt = !!nyt.taendt; l.knap.setAttribute("aria-pressed", p.taendt ? "true" : "false"); }
        return p;
      },
      fjern: function () { if (l.knap.parentNode) l.knap.parentNode.removeChild(l.knap); }
    };
    if (def.taendt !== undefined) p.opdater({ taendt: def.taendt });
    l.knap.addEventListener("click", function () {
      if (def.taendt === undefined) luk();
      if (def.tryk) def.tryk(p);
    });
    if (egne) { egne.appendChild(l.knap); egne.hidden = false; }
    return p;
  }

  function luk() { if (menu) menu.open = false; }

  /** Pilen går til spillets menu (fn) eller til kortet (null). */
  function tilbage(fn) {
    tilbageTil = typeof fn === "function" ? fn : null;
    if (pil) {
      pil.setAttribute("aria-label", tilbageTil ? "Tilbage" : "Tilbage til kortet");
      pil.setAttribute("data-maal", tilbageTil ? "spil" : "kort");
    }
  }
  function pilTryk(e) {
    if (!tilbageTil) return; // almindeligt link til kortet
    e.preventDefault();
    luk();
    try { tilbageTil(); } catch (fejl) { global.location.href = "/"; } // går spillets eget skridt galt, kommer barnet i det mindste ud
  }

  function spillerLinjer(mig, hvem) {
    hvem.textContent = "";
    if (mig.loggedIn && mig.player) {
      var kort = el("div", "st-hvem"), a = el("span", "st-avatar", mig.player.avatarEmoji);
      a.setAttribute("role", "img"); a.setAttribute("aria-label", mig.player.avatarName || "Spiller");
      kort.setAttribute("data-testid", "active-profile");
      kort.appendChild(a);
      if (mig.player.name) kort.appendChild(el("span", "st-navn", mig.player.name));
      hvem.appendChild(kort);
      var skift = linje("button", "🔄", "Skift spiller", "player");
      skift.knap.addEventListener("click", function () { global.Stjaer.skiftSpiller(); });
      hvem.appendChild(skift.knap);
    } else {
      var ind = linje("button", "🔑", "Log ind", "login");
      ind.knap.addEventListener("click", function () {
        if (!global.Stjaer) { global.location.href = "/"; return; }
        if (mig.loggedIn) global.Stjaer.skiftSpiller(); else global.Stjaer.logInd();
      });
      hvem.appendChild(ind.knap);
    }
  }

  function start(top, valg) {
    valg = valg || {};
    if (!top) { top = el("header", "st-fast"); doc.body.appendChild(top); }
    top.classList.add("st-top");
    top.textContent = "";

    pil = el("a", "st-knap");
    pil.href = "/"; // portalen ligger på samme domæne som spillene
    pil.setAttribute("data-testid", "home");
    pil.appendChild(tegning("st-streg", "M20 12H5M12 5l-7 7 7 7"));
    pil.addEventListener("click", pilTryk);
    if (valg.tilbage !== undefined) tilbageTil = valg.tilbage;
    tilbage(tilbageTil);

    menu = el("details", "st-menu");
    var knap = el("summary", "st-knap"), maerke = el("span", "st-maerke");
    knap.setAttribute("aria-label", "Menu");
    knap.setAttribute("data-testid", "menu");
    maerke.setAttribute("aria-hidden", "true"); maerke.hidden = true;
    knap.appendChild(maerke);
    knap.appendChild(tegning("st-streg", "M4 6h16M4 12h16M4 18h16"));
    var bag = el("div", "st-bag"), panel = el("nav", "st-panel"), hvem = el("div", "st-gruppe");
    panel.setAttribute("aria-label", "Menu");
    egne = el("div", "st-gruppe st-egne"); egne.hidden = true;
    var kort = el("div", "st-gruppe st-ud"), hjem = linje("a", "🏠", "Til bykortet", "kort");
    hjem.knap.href = "/";
    kort.appendChild(hjem.knap);
    panel.appendChild(hvem); panel.appendChild(lydLinje()); panel.appendChild(egne); panel.appendChild(kort);
    menu.appendChild(knap); menu.appendChild(bag); menu.appendChild(panel);
    top.appendChild(pil); top.appendChild(menu);

    bag.addEventListener("click", luk);
    // Browseren kan slå hurtige åbn/luk sammen til én toggle-hændelse: send kun, når tilstanden faktisk er en anden end sidst.
    var sidst = false;
    menu.addEventListener("toggle", function () { if (menu.open !== sidst) { sidst = menu.open; send("stjaer:menu", { aaben: sidst }); } });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.open) { luk(); knap.focus(); } });
    global.addEventListener("pageshow", luk); // tilbage-knappen kan vise siden fra cachen med menuen åben
    (valg.punkter || []).forEach(punkt);

    var ingen = { loggedIn: false, player: null, roles: [] };
    var spoerg = global.Stjaer ? global.Stjaer.mig().catch(function () { return ingen; }) : Promise.resolve(ingen);
    return spoerg.then(function (mig) {
      spillerLinjer(mig, hvem);
      if (mig.loggedIn && mig.player) { maerke.textContent = mig.player.avatarEmoji; maerke.hidden = false; }
      top.setAttribute("data-klar", "");
      return mig;
    });
  }

  global.StjaerTop = { start: start, punkt: punkt, luk: luk, tilbage: tilbage };
})(window);
