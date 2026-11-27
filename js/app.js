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
  const ICON = { ru: "🪆", yi: "🕯️", iq: "🌴" };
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
        '<span class="native">' + d.native + '</span></div><div class="t2">' +
        d.cards.length + " פתגמים של סבתא</div></div></div>";
      b.addEventListener("click", () => startGame(code));
      list.appendChild(b);
    });
    show("boxes");
  }

  // ---------- משחק ----------
  let deck = null, code = null, order = [], pos = -1;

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
    order = shuffle(deck.cards.length);
    pos = -1;
    show("game");
    nextCard();
  }

  function render(idx) {
    const [orig, translit, literal, meaning, emo] = deck.cards[idx];
    const emojis = [...new Intl.Segmenter("he", { granularity: "grapheme" }).segment(emo)].map((s) => s.segment);
    const num = "קלף " + (pos + 1) + " / " + deck.cards.length;
    $("fLang").textContent = deck.name + " · " + deck.native;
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
      emojis.slice(0, 3).map((e, i) => '<span class="e e' + i + '">' + e + "</span>").join("");
  }

  function nextCard() {
    const card = $("card");
    const go = () => {
      pos++;
      if (pos >= order.length) { order = shuffle(deck.cards.length); pos = 0; }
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
