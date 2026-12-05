const $ = (id) => document.getElementById(id);
const som = (n) =>
  `${Number(n).toLocaleString("ru-RU").replace(/,/g, " ")} so‘m`;
const svg = (d, s = "currentColor") =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="${s}" stroke-width="1.9">${d}</svg>`;
const KEY = "davra_platform_v1";

const DEF_EVENTS = [
  {
    id: "ev1",
    cat: "Konferensiya",
    title: "Markaziy Osiyo Texnologiya Sammiti",
    date: "18 Dekabr, 10:00",
    venue: "Toshkent City Congress Hall",
    speaker: "Sardorbek Alimov va 12 spiker",
    price: 240000,
    cap: 500,
    sold: 368,
    active: true,
    img: "images/event_cover_tech_summit_1796398462627.jpg",
  },
  {
    id: "ev2",
    cat: "Musiqa",
    title: "Akustik Simfonik Kechasi",
    date: "21 Dekabr, 19:30",
    venue: "Davlat Konservatoriyasi",
    speaker: "Milliy Kamer Orkestri",
    price: 180000,
    cap: 420,
    sold: 245,
    active: true,
    img: "images/event_cover_concert_hall_1796398463311.jpg",
  },
  {
    id: "ev3",
    cat: "Seminar",
    title: "Mahsulot Dizayni va Arxitektura",
    date: "24 Dekabr, 14:00",
    venue: "Impact Hub Tashkent",
    speaker: "Nilufar Tursunova",
    price: 140000,
    cap: 120,
    sold: 84,
    active: true,
    img: "images/event_cover_workshop_studio_1796398463886.jpg",
  },
  {
    id: "ev4",
    cat: "Forum",
    title: "Yangi Yil Biznes va Investitsiya Forumi",
    date: "27 Dekabr, 17:00",
    venue: "Hilton Pavilon Zali",
    speaker: "Otabek Qosimov",
    price: 320000,
    cap: 300,
    sold: 95,
    active: true,
    img: "images/event_cover_gala_forum_1796398464036.jpg",
  },
];
const DEF_GUESTS = [
  {
    id: "g1",
    name: "Jasurbek Karimov",
    event: "Markaziy Osiyo Texnologiya Sammiti",
    tier: "VIP",
    checked: true,
  },
  {
    id: "g2",
    name: "Dilnoza Rahimova",
    event: "Akustik Simfonik Kechasi",
    tier: "Standart",
    checked: false,
  },
  {
    id: "g3",
    name: "Azizbek Qodirov",
    event: "Mahsulot Dizayni va Arxitektura",
    tier: "Spiker",
    checked: true,
  },
];
const TAKEN = new Set(["A3", "A4", "A5", "B2", "B6", "C4"]);
const SEATS = ["A", "B", "C"].map((r, i) => ({
  row: r,
  label: i === 0 ? "VIP" : i === 1 ? "Asosiy" : "Balkon",
  price: i === 0 ? 280000 : i === 1 ? 160000 : 110000,
  codes: Array.from({ length: 8 }, (_, k) => `${r}${k + 1}`),
}));

const saved = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "null");
  } catch {
    return null;
  }
})();
const state = {
  events: saved?.events || DEF_EVENTS,
  guests: saved?.guests || DEF_GUESTS,
  cart: saved?.cart || [
    {
      id: "ev1",
      title: "Markaziy Osiyo Texnologiya Sammiti",
      price: 240000,
      qty: 1,
      meta: "Standart chipta",
    },
  ],
  cat: "Barchasi",
  search: "",
  sort: "date",
  promo: "",
  pickedSeats: [],
};
const save = () => {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        events: state.events,
        guests: state.guests,
        cart: state.cart,
      }),
    );
  } catch {
    return;
  }
};
const toast = (m) => {
  const el = $("toastMsg");
  el.textContent = m;
  el.classList.remove("hidden");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.add("hidden"), 2400);
};

function runLoader() {
  const el = $("loader");
  el.classList.remove("is-done");
  document.body.style.overflow = "hidden";
  let p = 0,
    done = false;
  const end = () => {
    if (done) return;
    done = true;
    $("loaderBar").style.width = "100%";
    $("loaderPct").textContent = "100%";
    setTimeout(() => {
      el.classList.add("is-done");
      document.body.style.overflow = "";
    }, 160);
  };
  $("skipLoaderBtn").onclick = end;
  const t = setInterval(() => {
    if (done) return clearInterval(t);
    p = Math.min(100, p + Math.floor(Math.random() * 20 + 14));
    $("loaderBar").style.width = `${p}%`;
    $("loaderPct").textContent = `${p}%`;
    if (p > 50)
      $("loaderStage").textContent =
        "Chipta tizimi va zal o‘rinlari yuklandi...";
    if (p >= 100) {
      clearInterval(t);
      end();
    }
  }, 75);
}

function renderCatalog() {
  const cats = ["Barchasi", "Konferensiya", "Musiqa", "Seminar", "Forum"];
  $("catFilterTabs").innerHTML = cats
    .map(
      (c) =>
        `<button type="button" class="seg-btn ${state.cat === c ? "active" : ""}" data-c="${c}">${c}</button>`,
    )
    .join("");
  $("catFilterTabs")
    .querySelectorAll("[data-c]")
    .forEach((b) => {
      b.onclick = () => {
        state.cat = b.dataset.c;
        renderCatalog();
      };
    });
  let list = state.events.filter(
    (e) =>
      (state.cat === "Barchasi" || e.cat === state.cat) &&
      `${e.title} ${e.venue}`
        .toLowerCase()
        .includes(state.search.trim().toLowerCase()),
  );
  if (state.sort === "price-asc")
    list = [...list].sort((a, b) => a.price - b.price);
  if (state.sort === "seats-desc")
    list = [...list].sort((a, b) => b.cap - b.sold - (a.cap - a.sold));
  $("eventsGrid").innerHTML = list.length
    ? list
        .map((e) => {
          const pct = Math.min(100, Math.round((e.sold / e.cap) * 100)),
            inCart = state.cart.find((x) => x.id === e.id);
          return `<article class="ev-card"><div class="ev-thumb"><img src="${e.img}" referrerpolicy="no-referrer" alt="${e.title}" /></div><div class="ev-body"><div><div class="ev-meta"><span>${e.cat}</span><span>·</span><span class="font-mono">${e.date}</span></div><h3 class="font-display ev-title">${e.title}</h3><p class="ev-info">${e.venue} · ${e.speaker}</p><div class="ev-cap-bar"><div class="ev-cap-fill" style="width:${pct}%"></div></div><p class="ev-info font-mono">${e.cap - e.sold} ta bo‘sh o‘rin (${e.cap} dan)</p></div><div class="ev-foot"><strong class="font-mono ev-price">${som(e.price)}</strong>${inCart ? `<div class="qty-box"><button type="button" data-d="${e.id}">-</button><span class="font-mono">${inCart.qty}</span><button type="button" data-i="${e.id}">+</button></div>` : `<button type="button" class="btn-cobalt" data-add="${e.id}" style="min-height:38px;padding:6px 14px;font-size:12px;">Chipta olish</button>`}</div></div></article>`;
        })
        .join("")
    : '<div class="panel-card">Qidiruv bo‘yicha tadbir topilmadi.</div>';
  $("eventsGrid")
    .querySelectorAll("[data-add]")
    .forEach((b) => {
      b.onclick = () => addTicket(b.dataset.add, 1);
    });
  $("eventsGrid")
    .querySelectorAll("[data-i]")
    .forEach((b) => {
      b.onclick = () => addTicket(b.dataset.i, 1);
    });
  $("eventsGrid")
    .querySelectorAll("[data-d]")
    .forEach((b) => {
      b.onclick = () => addTicket(b.dataset.d, -1);
    });
}

function addTicket(id, delta) {
  const ev = state.events.find((x) => x.id === id);
  if (!ev || !ev.active) return toast("Bu tadbir faol emas");
  const idx = state.cart.findIndex((x) => x.id === id);
  if (idx === -1 && delta > 0)
    state.cart.push({
      id: ev.id,
      title: ev.title,
      price: ev.price,
      qty: 1,
      meta: `${ev.date} · Standart`,
    });
  else if (idx > -1) {
    state.cart[idx].qty += delta;
    if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
  }
  save();
  renderCatalog();
  syncCart();
  if (delta > 0) toast(`${ev.title} savatga qo‘shildi`);
}

function renderStudio() {
  const totCap = state.events.reduce((s, e) => s + e.cap, 0),
    totSold = state.events.reduce((s, e) => s + e.sold, 0);
  const rev = state.events.reduce((s, e) => s + e.sold * e.price, 0);
  $("heroEventsCount").textContent =
    `${state.events.filter((e) => e.active).length} ta tadbir`;
  $("heroTicketsCount").textContent = `${totSold} dona`;
  $("orgKpiGrid").innerHTML = [
    ["Faol tadbirlar", state.events.filter((e) => e.active).length],
    ["Umumiy sig‘im", `${totCap} joy`],
    ["Sotilgan chipta", `${totSold} dona`],
    ["Kutilayotgan tushum", som(rev)],
  ]
    .map(
      ([k, v]) =>
        `<div class="kpi-tile"><span>${k}</span><strong class="font-mono">${v}</strong></div>`,
    )
    .join("");
  $("orgEventsTable").innerHTML =
    `<table class="data-table"><thead><tr><th>Tadbir</th><th>Sana</th><th>Bandlik</th><th>Holat</th><th></th></tr></thead><tbody>${state.events.map((e) => `<tr><td><strong>${e.title}</strong><br><span style="font-size:11px;color:var(--muted);">${e.venue}</span></td><td class="font-mono">${e.date}</td><td class="font-mono">${e.sold}/${e.cap}</td><td><button type="button" class="status-btn ${e.active ? "is-ok" : "is-wait"}" data-tog="${e.id}">${e.active ? svg('<path d="M5 13l4 4L19 7"/>') : svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}<span>${e.active ? "Faol" : "Yopiq"}</span></button></td><td><button type="button" class="del-btn" data-del="${e.id}" aria-label="O‘chirish">${svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>')}</button></td></tr>`).join("")}</tbody></table>`;
  $("orgEventsTable")
    .querySelectorAll("[data-tog]")
    .forEach((b) => {
      b.onclick = () => {
        const e = state.events.find((x) => x.id === b.dataset.tog);
        e.active = !e.active;
        save();
        renderStudio();
        renderCatalog();
      };
    });
  $("orgEventsTable")
    .querySelectorAll("[data-del]")
    .forEach((b) => {
      b.onclick = () => {
        state.events = state.events.filter((x) => x.id !== b.dataset.del);
        save();
        renderAll();
        toast("Tadbir o‘chirildi");
      };
    });
  const opts = state.events
    .map((e) => `<option value="${e.title}">${e.title}</option>`)
    .join("");
  $("seatEventSelect").innerHTML = opts;
  $("gEvent").innerHTML = opts;
}

function renderSeats() {
  $("seatMapGrid").innerHTML = SEATS.map(
    (r) =>
      `<div class="seat-row"><span class="seat-row-lbl font-mono">${r.label}</span>${r.codes
        .map((c) => {
          const taken = TAKEN.has(c),
            picked = state.pickedSeats.some((x) => x.code === c);
          return `<button type="button" class="seat-btn font-mono ${r.row === "A" ? "is-vip" : ""} ${picked ? "is-picked" : ""}" ${taken ? "disabled" : ""} data-seat="${c}" data-p="${r.price}">${c}</button>`;
        })
        .join("")}</div>`,
  ).join("");
  $("seatMapGrid")
    .querySelectorAll("[data-seat]")
    .forEach((b) => {
      b.onclick = () => {
        const code = b.dataset.seat,
          price = Number(b.dataset.p),
          idx = state.pickedSeats.findIndex((x) => x.code === code);
        if (idx > -1) state.pickedSeats.splice(idx, 1);
        else state.pickedSeats.push({ code, price });
        renderSeats();
      };
    });
  const tot = state.pickedSeats.reduce((s, x) => s + x.price, 0);
  $("selectedSeatsBox").textContent = state.pickedSeats.length
    ? state.pickedSeats.map((x) => `${x.code} (${som(x.price)})`).join(", ")
    : "Hozircha o‘rin tanlanmadi";
  $("seatTotalVal").textContent = som(tot);
}

function renderGuests() {
  const ok = state.guests.filter((g) => g.checked).length;
  $("guestStatsSummary").textContent =
    `Tasdiqlangan: ${ok} / ${state.guests.length}`;
  $("guestsTableWrap").innerHTML =
    `<table class="data-table"><thead><tr><th>Ishtirokchi</th><th>Tadbir</th><th>Toifa</th><th>Holat</th><th></th></tr></thead><tbody>${state.guests.map((g) => `<tr><td><strong>${g.name}</strong></td><td>${g.event}</td><td class="font-mono">${g.tier}</td><td><button type="button" class="status-btn ${g.checked ? "is-ok" : "is-wait"}" data-gc="${g.id}">${g.checked ? svg('<path d="M5 13l4 4L19 7"/>') : svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}<span>${g.checked ? "Kirdi" : "Kutilmoqda"}</span></button></td><td><button type="button" class="del-btn" data-gd="${g.id}" aria-label="O‘chirish">${svg('<path d="M6 6l12 12M18 6L6 18"/>')}</button></td></tr>`).join("")}</tbody></table>`;
  $("guestsTableWrap")
    .querySelectorAll("[data-gc]")
    .forEach((b) => {
      b.onclick = () => {
        const g = state.guests.find((x) => x.id === b.dataset.gc);
        g.checked = !g.checked;
        save();
        renderGuests();
      };
    });
  $("guestsTableWrap")
    .querySelectorAll("[data-gd]")
    .forEach((b) => {
      b.onclick = () => {
        state.guests = state.guests.filter((x) => x.id !== b.dataset.gd);
        save();
        renderGuests();
      };
    });
}

function syncCart() {
  $("cartBadge").textContent = String(
    state.cart.reduce((s, i) => s + i.qty, 0),
  );
  if (!state.cart.length) {
    $("cartItemsWrap").innerHTML =
      '<div style="text-align:center;padding:38px 14px;color:var(--muted);">Savat bo‘sh. Tadbir chiptasi yoki zal o‘rnini tanlang.</div>';
    $("checkoutForm").classList.add("hidden");
    return;
  }
  $("checkoutForm").classList.remove("hidden");
  $("cartItemsWrap").innerHTML = state.cart
    .map(
      (it, i) =>
        `<div class="cart-item-row"><div><strong style="font-size:14px;display:block;">${it.title}</strong><span style="font-size:12px;color:var(--muted);display:block;">${it.meta}</span><span class="font-mono" style="font-size:13px;color:var(--cobalt);">${som(it.price * it.qty)}</span></div><div class="qty-box" style="height:34px;"><button type="button" data-cd="${i}">-</button><span class="font-mono">${it.qty}</span><button type="button" data-ci="${i}">+</button></div></div>`,
    )
    .join("");
  $("cartItemsWrap")
    .querySelectorAll("[data-ci]")
    .forEach((b) => {
      b.onclick = () => {
        state.cart[b.dataset.ci].qty += 1;
        save();
        syncCart();
        renderCatalog();
      };
    });
  $("cartItemsWrap")
    .querySelectorAll("[data-cd]")
    .forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.cd);
        if (--state.cart[i].qty <= 0) state.cart.splice(i, 1);
        save();
        syncCart();
        renderCatalog();
      };
    });
  const sub = state.cart.reduce((s, i) => s + i.price * i.qty, 0),
    disc = state.promo === "DAVRA15" ? Math.round(sub * 0.15) : 0;
  $("cartTotalsBox").innerHTML =
    `<div class="tot-line"><span>Asosiy:</span><span class="font-mono">${som(sub)}</span></div>${disc ? `<div class="tot-line" style="color:var(--cobalt);"><span>DAVRA15 (-15%):</span><span class="font-mono">-${som(disc)}</span></div>` : ""}<div class="tot-line tot-main"><span>Jami to‘lov:</span><span class="font-mono">${som(sub - disc)}</span></div>`;
}

function renderAll() {
  renderCatalog();
  renderStudio();
  renderSeats();
  renderGuests();
  syncCart();
}

document.addEventListener("DOMContentLoaded", () => {
  runLoader();
  renderAll();
  window.addEventListener("scroll", () => {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    $("scrollTrack").style.width =
      h > 0 ? `${(window.scrollY / h) * 100}%` : "0%";
  });
  $("heroQuickBookBtn").onclick = () => {
    addTicket("ev1", 1);
    $("cartDrawer").classList.remove("hidden");
  };
  $("eventSearchInput").oninput = (e) => {
    state.search = e.target.value;
    renderCatalog();
  };
  $("eventSortSelect").onchange = (e) => {
    state.sort = e.target.value;
    renderCatalog();
  };
  $("createEventForm").onsubmit = (e) => {
    e.preventDefault();
    state.events.unshift({
      id: `ev${Date.now()}`,
      cat: $("evCat").value,
      title: $("evTitle").value.trim(),
      date: $("evDate").value.trim(),
      venue: $("evVenue").value.trim(),
      speaker: $("evSpeaker").value.trim(),
      price: Number($("evPrice").value),
      cap: Number($("evCap").value),
      sold: 0,
      active: true,
      img: DEF_EVENTS[0].img,
    });
    save();
    renderAll();
    $("createEventForm").reset();
    toast("Yangi tadbir muvaffaqiyatli qo‘shildi");
  };
  $("addSeatsToCartBtn").onclick = () => {
    if (!state.pickedSeats.length)
      return toast("Avval xaritadan o‘rin tanlang");
    const evName = $("seatEventSelect").value,
      tot = state.pickedSeats.reduce((s, x) => s + x.price, 0);
    state.cart.push({
      id: `seat-${Date.now()}`,
      title: `${evName} · Zal o‘rinlari`,
      price: tot,
      qty: 1,
      meta: `O‘rinlar: ${state.pickedSeats.map((x) => x.code).join(", ")}`,
    });
    state.pickedSeats = [];
    save();
    renderSeats();
    syncCart();
    $("cartDrawer").classList.remove("hidden");
    toast("Zal o‘rinlari savatga qo‘shildi");
  };
  $("addGuestForm").onsubmit = (e) => {
    e.preventDefault();
    state.guests.unshift({
      id: `g${Date.now()}`,
      name: $("gName").value.trim(),
      event: $("gEvent").value,
      tier: $("gTier").value,
      checked: false,
    });
    save();
    renderGuests();
    $("addGuestForm").reset();
    toast("Mehmon ro‘yxatga qo‘shildi");
  };
  $("openCartBtn").onclick = () => {
    syncCart();
    $("cartDrawer").classList.remove("hidden");
  };
  $("closeCartBtn").onclick = () => $("cartDrawer").classList.add("hidden");
  $("cartDrawer").onclick = (e) => {
    if (e.target.id === "cartDrawer") $("cartDrawer").classList.add("hidden");
  };
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") $("cartDrawer").classList.add("hidden");
  });
  $("applyPromoBtn").onclick = () => {
    state.promo = $("promoInput").value.trim().toUpperCase();
    syncCart();
    toast(
      state.promo === "DAVRA15"
        ? "DAVRA15 (-15%) qo‘llandi"
        : "Promo-kod topilmadi",
    );
  };
  $("checkoutForm").onsubmit = (e) => {
    e.preventDefault();
    const nm = $("buyerName").value.trim(),
      code = `DVR-${Math.floor(10000 + Math.random() * 89999)}`;
    state.cart = [];
    save();
    syncCart();
    renderCatalog();
    $("cartItemsWrap").innerHTML =
      `<div style="padding:24px;border:1px solid var(--cobalt);border-radius:12px;background:#EFF6FF;text-align:center;"><svg viewBox="0 0 64 64" fill="none" stroke="#1D4ED8" stroke-width="2" style="width:58px;height:58px;margin:0 auto 10px;"><rect x="8" y="8" width="18" height="18"/><rect x="38" y="8" width="18" height="18"/><rect x="8" y="38" width="18" height="18"/><path d="M38 38h8v8h-8zM50 38h6v18H38v-6"/></svg><strong class="font-mono" style="color:var(--cobalt);display:block;">Chipta #${code}</strong><p style="margin-top:6px;font-size:13px;">Rahmat, ${nm}! Elektron QR chiptangiz faollashtirildi.</p></div>`;
  };
  $("replayLoaderBtn").onclick = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    runLoader();
  };
  $("scrollTopBtn").onclick = () =>
    window.scrollTo({ top: 0, behavior: "smooth" });
});