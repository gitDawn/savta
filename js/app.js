(function () {
  const $ = (id) => document.getElementById(id);
  const KEY = "savta_auth";
  const store = {
    get: () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
    set: (v) => { try { localStorage.setItem(KEY, v); } catch (e) {} },
    del: () => { try { localStorage.removeItem(KEY); } catch (e) {} }
  };

  async function sha256(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function show(id) {
    ["login", "boxes", "game"].forEach((s) => ($(s).hidden = s !== id));
    window.scrollTo(0, 0);
  }

  // ---------- התחברות ----------
  $("loginForm").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const h = await sha256(window.AUTH_SALT + $("user").value.trim().toLowerCase() + ":" + $("pass").value);
    if (window.USERS.includes(h)) {
      store.set(h);
      $("loginErr").hidden = true;
      $("pass").value = "";
      openBoxes();
    } else {
      $("loginErr").hidden = false;
    }
  });
  $("logout").addEventListener("click", () => { store.del(); show("login"); });

  // ---------- קופסאות ----------
  const ICON = { ru: "🪆", yi: "🕯️", iq: "🌴", he: "📜", en: "🎩" };
  const LEVELS = { 1: "קל", 2: "בינוני", 3: "קשה" };
  let level = 0; // 0 = כל הרמות
  document.querySelectorAll("#levels .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      level = +chip.dataset.level;
      document.querySelectorAll("#levels .chip").forEach((c) => c.classList.toggle("on", c === chip));
      openBoxes();
    });
  });
  const pool = (d) => d.cards.map((c, i) => i).filter((i) => !level || d.cards[i][5] === level);
  function openBoxes() {
    const list = $("boxList");
    list.innerHTML = "";
    Object.entries(window.DECKS).forEach(([code, d]) => {
      const b = document.createElement("button");
      b.className = "box pat-" + d.pattern;
      b.style.setProperty("--bc", d.color);
      b.style.setProperty("--ba", d.accent);
      b.innerHTML =
        '<div class="lid"></div><div class="body"><div class="emo">' + ICON[code] +
        '</div><div class="txt"><div class="t1">' + d.name +
        (d.native ? '<span class="native">' + d.native + "</span>" : "") + '</div><div class="t2">' +
        pool(d).length + " פתגמים" + (level ? " ברמה " + LEVELS[level] : " של סבתא") + "</div></div></div>";
      b.addEventListener("click", () => startGame(code));
      list.appendChild(b);
    });
    show("boxes");
  }

  // ---------- משחק ----------
  let deck = null, code = null, order = [], pos = -1;
  const shuffled = () => shuffle(pool(deck).length).map((i) => pool(deck)[i]);

  function shuffle(n) {
    const a = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function startGame(c) {
    code = c;
    deck = window.DECKS[c];
    const root = document.documentElement.style;
    root.setProperty("--c", deck.color);
    root.setProperty("--a", deck.accent);
    $("card").className = "card pat-" + deck.pattern;
    order = shuffled();
    pos = -1;
    if (!order.length) return;
    show("game");
    nextCard();
  }

  function render(idx) {
    const [orig, translit, literal, meaning, emo, lvl] = deck.cards[idx];
    const emojis = [...new Intl.Segmenter("he", { granularity: "grapheme" }).segment(emo)].map((s) => s.segment);
    const num = "קלף " + (pos + 1) + " / " + order.length;
    $("fLang").textContent = deck.native ? deck.name + " · " + deck.native : deck.name;
    $("literalTitle").textContent = deck.literalTitle || "תרגום מילולי";
    $("fNum").textContent = num;
    $("bNum").textContent = num;
    $("counter").textContent = num;
    $("orig").textContent = orig;
    $("orig").className = "orig " + code;
    $("orig").dir = deck.dir;
    $("translit").textContent = translit;
    $("translit").hidden = !translit;
    $("literal").textContent = literal;
    $("meaning").textContent = meaning;
    $("backEmoji").textContent = emojis.join(" ");
    $("illus").innerHTML = '<div class="sun"></div><div class="ground"></div>' +
      emojis.slice(0, 3).map((e, i) => '<span class="e e' + i + '">' + e + "</span>").join("") +
      '<span class="lvl">' + LEVELS[lvl] + "<b>" + "●".repeat(lvl) + "</b></span>";
    fit();
  }

  // ---------- התאמת גודל: הפתגם תמיד גלוי במלואו ----------
  // אם הטקסט לא נכנס, קודם מקטינים את האיור, ורק אחר כך את הגופן.
  function fit() {
    if ($("game").hidden) return;
    const wrap = document.querySelector(".proverb-wrap");
    const illus = $("illus"), o = $("orig"), t = $("translit");
    const fits = (el) => el.scrollHeight <= el.clientHeight + 1;
    o.style.fontSize = t.style.fontSize = illus.style.height = illus.style.minHeight = "";
    if (!fits(wrap)) {
      illus.style.minHeight = "56px";
      for (const h of [30, 24, 18, 12]) { illus.style.height = h + "%"; if (fits(wrap)) break; }
      let fo = parseFloat(getComputedStyle(o).fontSize), ft = parseFloat(getComputedStyle(t).fontSize);
      while (!fits(wrap) && fo > 16) {
        fo -= 1; ft = Math.max(14, ft - 1);
        o.style.fontSize = fo + "px"; t.style.fontSize = ft + "px";
      }
    }
    // גב הקלף
    const back = document.querySelector(".back-body");
    back.querySelectorAll("p,h3").forEach((el) => (el.style.fontSize = ""));
    let fb = 27;
    while (!fits(back) && fb > 17) {
      fb -= 1;
      back.querySelectorAll("p").forEach((el) => (el.style.fontSize = fb + "px"));
      back.querySelectorAll("h3").forEach((el) => (el.style.fontSize = fb + "px"));
    }
  }

  window.addEventListener("resize", fit);
  if (document.fonts) document.fonts.ready.then(fit);

  function nextCard() {
    const card = $("card");
    const go = () => {
      pos++;
      if (pos >= order.length) { order = shuffled(); pos = 0; }
      render(order[pos]);
      card.classList.remove("deal"); void card.offsetWidth; card.classList.add("deal");
      $("reveal").textContent = "גילוי";
    };
    if (card.classList.contains("flipped")) {
      card.classList.remove("flipped");
      setTimeout(go, 350);
    } else go();
  }

  function toggleFlip() {
    const card = $("card");
    card.classList.remove("deal");
    card.classList.toggle("flipped");
    $("reveal").textContent = card.classList.contains("flipped") ? "חזרה לפתגם" : "גילוי";
  }

  $("reveal").addEventListener("click", toggleFlip);
  $("card").addEventListener("click", toggleFlip);
  $("next").addEventListener("click", nextCard);
  $("back").addEventListener("click", openBoxes);

  // ---------- פתיחה ----------
  const saved = store.get();
  if (saved && window.USERS.includes(saved)) openBoxes(); else show("login");
})();
