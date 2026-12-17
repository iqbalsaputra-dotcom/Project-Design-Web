"use strict";

/* ---------- Data ---------- */
const TOOLS = [
  { nama: "Mikroskop binokuler", kategori: "Biologi", stok: 12, status: "tersedia" },
  { nama: "Osiloskop digital", kategori: "Elektronika", stok: 6, status: "tersedia" },
  { nama: "Multimeter", kategori: "Elektronika", stok: 20, status: "tersedia" },
  { nama: "Neraca analitik", kategori: "Kimia", stok: 3, status: "dipinjam" },
  { nama: "Spektrofotometer UV-Vis", kategori: "Kimia", stok: 1, status: "perawatan" },
  { nama: "Centrifuge", kategori: "Biologi", stok: 2, status: "tersedia" },
  { nama: "Power supply DC", kategori: "Elektronika", stok: 8, status: "dipinjam" },
  { nama: "Hot plate stirrer", kategori: "Kimia", stok: 5, status: "tersedia" },
  { nama: "Mikrokontroler Arduino", kategori: "Elektronika", stok: 15, status: "tersedia" },
  { nama: "pH meter", kategori: "Kimia", stok: 4, status: "perawatan" }
];

const SCHEDULE = [
  { hari: "Senin", buka: 8, tutup: 16 },
  { hari: "Selasa", buka: 8, tutup: 16 },
  { hari: "Rabu", buka: 8, tutup: 16 },
  { hari: "Kamis", buka: 8, tutup: 16 },
  { hari: "Jumat", buka: 8, tutup: 15 },
  { hari: "Sabtu", buka: 8, tutup: 12 },
  { hari: "Minggu", buka: null, tutup: null }
];

const CATEGORIES = [
  { nama: "Biologi", deskripsi: "Alat pengamatan dan pemisahan sampel hayati." },
  { nama: "Kimia", deskripsi: "Alat penimbangan, pemanasan, dan analisis larutan." },
  { nama: "Elektronika", deskripsi: "Alat ukur dan perangkat rangkaian listrik." }
];

// GANTI "wa" dengan nomor asli: diawali 62, tanpa +, spasi, atau 0 di depan
const LABORAN = [
  { nama: "Rina Wulandari", peran: "Kepala laboran", jadwal: "Senin sampai Jumat", hariPiket: [1, 2, 3, 4, 5], wa: "628xxxxxxxxxx" },
  { nama: "Agus Prasetyo", peran: "Laboran Elektronika", jadwal: "Senin, Rabu, Jumat", hariPiket: [1, 3, 5], wa: "628xxxxxxxxxx" },
  { nama: "Dewi Lestari", peran: "Laboran Kimia", jadwal: "Selasa, Kamis, Sabtu", hariPiket: [2, 4, 6], wa: "628xxxxxxxxxx" },
  { nama: "Fajar Nugroho", peran: "Laboran Biologi", jadwal: "Senin, Selasa, Kamis", hariPiket: [1, 2, 4], wa: "628xxxxxxxxxx" }
];

const LABEL = { tersedia: "Tersedia", dipinjam: "Dipinjam", perawatan: "Perawatan" };

/* ---------- Elemen ---------- */
const $ = (sel) => document.querySelector(sel);
const toolList = $("#tools");
const searchInput = $("#search");
const filterBtns = document.querySelectorAll(".chip");
const resultCount = $("#result-count");
const emptyMsg = $("#empty");
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Kurva pegas (spring) ---------- */
const SPRING_MS = 750;
const SPRING = (() => {
  const points = Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    return i === 40 ? 1 : +(1 - Math.exp(-7 * t) * (Math.cos(9 * t) + (7 / 9) * Math.sin(9 * t))).toFixed(4);
  });
  const curve = `linear(${points.join(",")})`;
  return CSS.supports("animation-timing-function", curve) ? curve : "cubic-bezier(.22, 1.2, .36, 1)";
})();

let activeFilter = "semua";
let activeCategory = "semua";

/* ---------- 3. Daftar Alat dengan FLIP & Staggered Entrance ---------- */
function renderTools() {
  const q = searchInput.value.trim().toLowerCase();
  const list = TOOLS.filter((t) =>
    (activeFilter === "semua" || t.status === activeFilter) &&
    (activeCategory === "semua" || t.kategori === activeCategory) &&
    t.nama.toLowerCase().includes(q)
  );

  // Simpan posisi lama (First)
  const before = new Map(Array.from(toolList.children, (el) => [el.dataset.key, el.getBoundingClientRect()]));

  // Render DOM baru (Last)
  toolList.innerHTML = list.map((t) => `
    <li class="tool" data-key="${t.nama}" data-status="${t.status}">
      <h3>${t.nama}</h3>
      <span class="kategori">${t.kategori}</span>
      <span class="stok">Stok: ${t.stok} unit</span>
      <span class="badge ${t.status}">${LABEL[t.status]}</span>
      ${t.status === "tersedia"
      ? `<button type="button" class="pinjam-btn" data-alat="${t.nama}" data-label="Pinjam →" aria-label="Pinjam ${t.nama}"><span>Pinjam →</span></button>`
      : `<button type="button" class="pinjam-btn" disabled>Belum bisa dipinjam</button>`}
    </li>`).join("");

  animateLayout(before);

  emptyMsg.hidden = list.length > 0;
  resultCount.textContent = `${list.length} dari ${TOOLS.length} alat ditampilkan`;
}

function animateLayout(before) {
  if (calm) return;
  let newCardIndex = 0;

  Array.from(toolList.children).forEach((el) => {
    const old = before.get(el.dataset.key);
    if (!old) {
      // Kartu baru muncul dengan staggered scale & fade yang mulus
      const delay = Math.min(newCardIndex * 45, 300);
      newCardIndex++;
      el.animate(
        [
          { opacity: 0, transform: "translateY(16px) scale(0.94)" },
          { opacity: 1, transform: "translateY(0) scale(1)" }
        ],
        { duration: 480, delay, easing: "cubic-bezier(.16, 1, .3, 1)", fill: "backwards" }
      );
      return;
    }
    // Kartu lama meluncur mulus (Invert & Play)
    const now = el.getBoundingClientRect();
    const dx = old.left - now.left;
    const dy = old.top - now.top;
    if (dx !== 0 || dy !== 0) {
      el.animate(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }],
        { duration: SPRING_MS, easing: SPRING }
      );
    }
  });
}

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (activeFilter === btn.dataset.filter) return;
    activeFilter = btn.dataset.filter;
    filterBtns.forEach((b) => {
      const on = b === btn;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    movePill();
    renderTools();
  });
});
searchInput.addEventListener("input", renderTools);

/* ---------- Statistik hero ---------- */
function renderStats() {
  const count = (s) => TOOLS.filter((t) => t.status === s).length;
  $("#stat-ready").textContent = count("tersedia");
  $("#stat-out").textContent = count("dipinjam");
  $("#stat-fix").textContent = count("perawatan");
}

/* ---------- Jadwal dan status buka ---------- */
const todayIndex = (d) => (d.getDay() + 6) % 7;
const pad = (n) => String(n).padStart(2, "0");

function renderSchedule() {
  const idx = todayIndex(new Date());
  $("#schedule-body").innerHTML = SCHEDULE.map((s, i) => `
    <tr class="${i === idx ? "today" : ""}">
      <td>${s.hari}</td>
      <td>${s.buka === null ? "Tutup" : `${pad(s.buka)}.00 – ${pad(s.tutup)}.00`}</td>
    </tr>`).join("");
}

function updateStatus() {
  const now = new Date();
  const s = SCHEDULE[todayIndex(now)];
  const hour = now.getHours() + now.getMinutes() / 60;
  const open = s.buka !== null && hour >= s.buka && hour < s.tutup;

  const text = $("#status-text");
  text.textContent = open ? "Buka" : "Tutup";
  text.classList.toggle("is-open", open);
  text.classList.toggle("is-closed", !open);

  let info;
  if (open) {
    info = `Tutup pukul ${pad(s.tutup)}.00 hari ini`;
  } else if (s.buka !== null && hour < s.buka) {
    info = `Buka pukul ${pad(s.buka)}.00 hari ini`;
  } else {
    let next = (todayIndex(now) + 1) % 7;
    while (SCHEDULE[next].buka === null) next = (next + 1) % 7;
    info = `Buka lagi ${SCHEDULE[next].hari} pukul ${pad(SCHEDULE[next].buka)}.00`;
  }
  $("#status-time").textContent = info;
}

/* ---------- Formulir ---------- */
// Tanggal lokal perangkat (toISOString memakai UTC, di WIB bisa mundur sehari)
const hariIni = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
function fillSelect() {
  const select = $("#alat-select");
  TOOLS.filter((t) => t.status === "tersedia").forEach((t) => {
    const opt = document.createElement("option");
    opt.value = t.nama;
    opt.textContent = t.nama;
    select.appendChild(opt);
  });
}

const form = $("#form");
const result = $("#form-result");
const dateInput = form.elements.tanggal;
dateInput.min = hariIni();

const RULES = {
  nama: (v) => (v.trim().length < 3 ? "Isi nama lengkap, minimal 3 huruf." : ""),
  id: (v) => (!/^\d{6,18}$/.test(v.trim()) ? "Isi NIM atau NIP dengan angka, 6 sampai 18 digit." : ""),
  alat: (v) => (!v ? "Pilih alat yang ingin dipinjam." : ""),
  tanggal: (v) => {
    if (!v) return "Pilih tanggal pengambilan.";
    if (v < hariIni()) return "Tanggal sudah lewat. Pilih hari ini atau sesudahnya.";
    const d = new Date(v + "T00:00:00");
    if (SCHEDULE[todayIndex(d)].buka === null) return "Laboratorium tutup pada hari Minggu. Pilih hari lain.";
    return "";
  }
};

function validateField(name) {
  const field = form.elements[name];
  const msg = RULES[name](field.value);
  form.querySelector(`.error[data-for="${name}"]`).textContent = msg;
  field.setAttribute("aria-invalid", msg ? "true" : "false");
  return !msg;
}

Object.keys(RULES).forEach((name) => {
  const field = form.elements[name];
  field.addEventListener("blur", () => validateField(name));
  // Pesan error hilang begitu isian diperbaiki
  const cek = () => { if (field.getAttribute("aria-invalid") === "true") validateField(name); };
  field.addEventListener("input", cek);
  field.addEventListener("change", cek);
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  result.textContent = "";
  const valid = Object.keys(RULES).map(validateField).every(Boolean);
  if (!valid) {
    const firstBad = form.querySelector('[aria-invalid="true"]');
    if (firstBad) firstBad.focus();
    return;
  }
  const d = new Date(form.elements.tanggal.value + "T00:00:00");
  const tgl = d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  result.textContent = `Pengajuan terkirim. Ambil ${form.elements.alat.value} pada ${tgl}.`;
  form.reset();
});

/* ---------- Menu mobile ---------- */
const toggle = document.querySelector(".nav-toggle");
const nav = $("#menu");
toggle.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  toggle.setAttribute("aria-expanded", String(open));
});
const tutupMenu = () => {
  nav.classList.remove("is-open");
  toggle.setAttribute("aria-expanded", "false");
};
nav.addEventListener("click", (e) => { if (e.target.closest("a")) tutupMenu(); });
document.addEventListener("click", (e) => { if (!e.target.closest(".site-header")) tutupMenu(); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("is-open")) { tutupMenu(); toggle.focus(); }
});

/* ---------- 2 & 4. Kategori & Sinkronisasi Pemilihan ---------- */
const catFilter = $("#cat-filter");

function renderCategories() {
  const catBox = $("#categories");
  catBox.innerHTML = CATEGORIES.map((c) => {
    const total = TOOLS.filter((t) => t.kategori === c.nama).length;
    return `
    <li>
      <button class="category" data-cat="${c.nama}">
        <span class="category-name">${c.nama}</span>
        <span class="category-desc">${c.deskripsi}</span>
        <span class="category-count">${total} jenis alat</span>
      </button>
    </li>`;
  }).join("");

  /* Buat elemen glider hitam yang meluncur halus antar kartu kategori */
  const catGlider = document.createElement("span");
  catGlider.className = "category-glider";
  catGlider.setAttribute("aria-hidden", "true");
  catBox.prepend(catGlider);

  const moveCatGlider = (li) => {
    if (!li) return;
    catGlider.style.width = `${li.offsetWidth}px`;
    catGlider.style.height = `${li.offsetHeight}px`;
    // Ikut terangkat -8px saat hover agar menyatu dengan kartu
    catGlider.style.transform = `translate3d(${li.offsetLeft}px, ${li.offsetTop - 8}px, 0) scale(1)`;
    catGlider.classList.add("is-visible");
  };

  catBox.querySelectorAll("li").forEach((li) => {
    li.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") moveCatGlider(li); });
    li.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) moveCatGlider(li); });
  });

  catBox.addEventListener("pointerleave", () => {
    catGlider.classList.remove("is-visible");
  });

  CATEGORIES.forEach((c) => {
    const opt = document.createElement("option");
    opt.value = c.nama;
    opt.textContent = c.nama;
    catFilter.appendChild(opt);
  });
}

/* Scroll mulus buatan sendiri, agar sama di Windows dan Android
   (tetap berjalan walau efek animasi Windows dimatikan) */
let scrollFrame = 0;
function smoothScrollTo(targetEl, duration = 900) {
  cancelAnimationFrame(scrollFrame);
  const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const startY = window.scrollY;
  const maxY = document.documentElement.scrollHeight - window.innerHeight;
  const targetY = Math.min(targetEl.getBoundingClientRect().top + startY - offset, maxY);
  let startTime = null;

  function step(now) {
    if (startTime === null) startTime = now;
    const p = Math.min((now - startTime) / duration, 1);
    const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    // "instant" mencegah bentrok dengan scroll-behavior: smooth di CSS
    window.scrollTo({ top: startY + (targetY - startY) * ease, behavior: "instant" });
    if (p < 1) scrollFrame = requestAnimationFrame(step);
  }
  scrollFrame = requestAnimationFrame(step);
}
// Pengguna bisa mengambil alih dengan roda mouse atau sentuhan
["wheel", "touchstart"].forEach((ev) =>
  window.addEventListener(ev, () => cancelAnimationFrame(scrollFrame), { passive: true }));

$("#categories").addEventListener("click", (e) => {
  const btn = e.target.closest(".category");
  if (!btn) return;
  activeCategory = btn.dataset.cat;
  catFilter.value = activeCategory;
  renderTools();
  flyToFilter(btn);
  smoothScrollTo($("#alat"));
});

function flyToFilter(card) {
  if (calm) return;
  const from = card.getBoundingClientRect();
  const to = catFilter.getBoundingClientRect();
  const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const delta = Math.min($("#alat").getBoundingClientRect().top - offset, maxScroll - window.scrollY);

  const ghost = document.createElement("div");
  ghost.className = "ghost";
  ghost.textContent = card.dataset.cat;
  ghost.setAttribute("aria-hidden", "true");
  document.body.appendChild(ghost);
  const box = (r, shift) => ({ left: `${r.left}px`, top: `${r.top - shift}px`, width: `${r.width}px`, height: `${r.height}px` });
  ghost.animate(
    [box(from, 0), { ...box(to, delta), offset: .85, opacity: 1 }, { ...box(to, delta), opacity: 0 }],
    { duration: 900, easing: "cubic-bezier(.3, .8, .2, 1)", fill: "forwards" }
  ).onfinish = () => ghost.remove();
}

catFilter.addEventListener("change", () => {
  activeCategory = catFilter.value;
  renderTools();
});

/* ---------- 5. Laboran dengan Indikator Piket Real-time ---------- */
function renderStaff() {
  const todayDay = new Date().getDay(); // 0 = Minggu, 1 = Senin, dst.
  $("#staff").innerHTML = LABORAN.map((p) => {
    const inisial = p.nama.split(" ").map((n) => n[0]).slice(0, 2).join("");
    const onDuty = p.hariPiket.includes(todayDay);
    return `
    <li class="person ${onDuty ? "is-duty" : ""}">
      <span class="avatar" aria-hidden="true">${inisial}</span>
      <div class="person-info">
        <h3>${p.nama}</h3>
        <p class="peran">${p.peran}</p>
        <p class="jadwal">Piket: ${p.jadwal}</p>
        ${onDuty ? `<span class="duty-tag">Bertugas hari ini</span>` : ""}
        ${onDuty
          ? `<a class="wa-btn" href="https://wa.me/${p.wa}?text=${encodeURIComponent(`Halo ${p.nama}, saya ingin bertanya soal Laboratorium Terpadu.`)}" target="_blank" rel="noopener">Chat WhatsApp</a>`
          : `<button type="button" class="wa-btn" disabled>Tidak bertugas hari ini</button>`}
      </div>
    </li>`;
  }).join("");
}

/* ---------- Form pengembalian alat ---------- */
const formKembali = $("#form-kembali");
const kembaliResult = $("#kembali-result");
formKembali.elements.tanggal.value = formKembali.elements.tanggal.defaultValue = hariIni();
formKembali.elements.tanggal.max = hariIni();

const RULES_KEMBALI = {
  nama: RULES.nama,
  id: RULES.id,
  alat: (v) => (!v ? "Pilih alat yang dikembalikan." : ""),
  tanggal: (v) => (!v ? "Pilih tanggal pengembalian." : v > hariIni() ? "Tanggal tidak boleh di masa depan." : ""),
  kondisi: (v) => (!v ? "Pilih kondisi alat." : "")
};

function validateKembali(name) {
  const field = formKembali.elements[name];
  const msg = RULES_KEMBALI[name](field.value);
  formKembali.querySelector(`.error[data-for="${name}"]`).textContent = msg;
  field.setAttribute("aria-invalid", msg ? "true" : "false");
  return !msg;
}

Object.keys(RULES_KEMBALI).forEach((name) => {
  const field = formKembali.elements[name];
  field.addEventListener("blur", () => validateKembali(name));
  const cek = () => { if (field.getAttribute("aria-invalid") === "true") validateKembali(name); };
  field.addEventListener("input", cek);
  field.addEventListener("change", cek);
});

formKembali.addEventListener("submit", (e) => {
  e.preventDefault();
  kembaliResult.textContent = "";
  if (!Object.keys(RULES_KEMBALI).map(validateKembali).every(Boolean)) {
    formKembali.querySelector('[aria-invalid="true"]').focus();
    return;
  }
  const { alat, kondisi } = formKembali.elements;
  kembaliResult.textContent = `Pengembalian ${alat.value} tercatat. Serahkan alat ke meja laboran.` +
    (kondisi.value === "Baik" ? "" : " Isi juga formulir Laporan kerusakan di bawah.");
  formKembali.reset();
});

/* ---------- Form laporan kerusakan ---------- */
const formRusak = $("#form-rusak");
const rusakResult = $("#rusak-result");
formRusak.elements.tanggal.max = hariIni();

function fillDamageSelect() {
  ["#rusak-alat", "#kembali-alat"].forEach((sel) =>
    TOOLS.forEach((t) => $(sel).add(new Option(t.nama, t.nama))));
}

const RULES_RUSAK = {
  nama: (v) => (v.trim().length < 3 ? "Isi nama pelapor, minimal 3 huruf." : ""),
  alat: (v) => (!v ? "Pilih alat yang rusak." : ""),
  tingkat: (v) => (!v ? "Pilih tingkat kerusakan." : ""),
  tanggal: (v) => (!v ? "Pilih tanggal alat ditemukan rusak." : v > hariIni() ? "Tanggal tidak boleh di masa depan." : ""),
  deskripsi: (v) => (v.trim().length < 10 ? "Jelaskan kerusakan minimal 10 karakter." : "")
};

function validateRusak(name) {
  const field = formRusak.elements[name];
  const msg = RULES_RUSAK[name](field.value);
  formRusak.querySelector(`.error[data-for="${name}"]`).textContent = msg;
  field.setAttribute("aria-invalid", msg ? "true" : "false");
  return !msg;
}

Object.keys(RULES_RUSAK).forEach((name) => {
  const field = formRusak.elements[name];
  field.addEventListener("blur", () => validateRusak(name));
  // Pesan error hilang begitu isian diperbaiki
  const cek = () => { if (field.getAttribute("aria-invalid") === "true") validateRusak(name); };
  field.addEventListener("input", cek);
  field.addEventListener("change", cek);
});

formRusak.addEventListener("submit", (e) => {
  e.preventDefault();
  rusakResult.textContent = "";
  const valid = Object.keys(RULES_RUSAK).map(validateRusak).every(Boolean);
  if (!valid) {
    const firstBad = formRusak.querySelector('[aria-invalid="true"]');
    if (firstBad) firstBad.focus();
    return;
  }
  const kode = "LR-" + String(Math.floor(1000 + Math.random() * 9000));
  rusakResult.textContent = `Laporan terkirim dengan kode ${kode}. Laboran akan memeriksa ${formRusak.elements.alat.value}.`;
  formRusak.reset();
});

/* ---------- 1. Smooth Cinematic Crossfade & Ken Burns Slideshow ---------- */
/* ---------- 1. Cinematic Directional Wipe & Parallax Slideshow ---------- */
const SLIDE_DELAY = 5000;
const hero = document.querySelector(".hero");
const slides = document.querySelectorAll(".slide");
const dotBox = $("#slide-dots");
const pauseBtn = $("#slide-pause");
let slideIndex = 0;
let slideTimer = null;
let paused = calm; // Tidak otomatis bila pengguna mengurangi animasi

hero.style.setProperty("--slide-delay", `${SLIDE_DELAY}ms`);

const dots = Array.from(slides, (_, i) => {
  const dot = document.createElement("button");
  dot.type = "button";
  dot.className = "slide-dot";
  dot.setAttribute("aria-label", `Tampilkan gambar ${i + 1}`);
  dot.addEventListener("click", () => {
    if (i === slideIndex) return;
    const dir = i > slideIndex ? 1 : -1;
    showSlide(i, dir);
    playSlides();
  });
  dotBox.appendChild(dot);
  return dot;
});

function showSlide(i, dir = 1) {
  const prev = slideIndex;
  slideIndex = (i + slides.length) % slides.length;

  slides.forEach((s, n) => {
    const isCurrent = n === slideIndex;
    const isPrev = n === prev && prev !== slideIndex;

    s.classList.remove("is-active", "is-leaving", "anim-next", "anim-prev");
    s.style.setProperty("--dir", dir);

    if (isPrev) {
      s.classList.add("is-leaving");
      s.setAttribute("aria-hidden", "true");
    } else if (isCurrent) {
      void s.offsetWidth; // Memicu ulang animasi dengan bersih
      s.classList.add("is-active");
      if (prev !== slideIndex) {
        s.classList.add(dir >= 0 ? "anim-next" : "anim-prev");
      }
      s.setAttribute("aria-hidden", "false");
    } else {
      s.setAttribute("aria-hidden", "true");
    }
  });

  // Reset ulang animasi progress bar pada titik indikator
  dots.forEach((d, n) => {
    d.classList.remove("is-active");
    void d.offsetWidth;
    const on = n === slideIndex;
    d.classList.toggle("is-active", on);
    d.setAttribute("aria-current", String(on));
  });
}

function playSlides() {
  clearInterval(slideTimer);
  hero.classList.toggle("is-paused", paused);
  if (!paused && !document.hidden) {
    slideTimer = setInterval(() => showSlide(slideIndex + 1, 1), SLIDE_DELAY);
  }
  pauseBtn.textContent = paused ? "Putar" : "Jeda";
}

pauseBtn.addEventListener("click", () => {
  paused = !paused;
  playSlides();
});

document.addEventListener("visibilitychange", playSlides);

function stepSlide(n) {
  showSlide(slideIndex + n, n);
  playSlides();
}
$("#slide-prev").addEventListener("click", () => stepSlide(-1));
$("#slide-next").addEventListener("click", () => stepSlide(1));

let touchX = null;
let touchY = null;
hero.addEventListener("touchstart", (e) => {
  touchX = e.touches[0].clientX;
  touchY = e.touches[0].clientY;
}, { passive: true });
hero.addEventListener("touchend", (e) => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  const dy = e.changedTouches[0].clientY - touchY;
  touchX = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) stepSlide(dx < 0 ? 1 : -1);
}, { passive: true });

/* ---------- Animasi muncul dan angka berjalan ---------- */
function revealOnScroll() {
  if (calm || !("IntersectionObserver" in window)) return;
  const items = document.querySelectorAll(".section h2, .services article, .categories li, .staff li, .schedule, .form");
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      observer.unobserve(el);
      el.classList.add("is-visible");
      el.addEventListener("transitionend", function done(ev) {
        if (ev.target !== el || ev.propertyName !== "opacity") return;
        el.classList.remove("reveal", "is-visible");
        el.removeEventListener("transitionend", done);
      });
    });
  }, { threshold: 0.1 });
  items.forEach((el) => {
    const order = Array.from(el.parentElement.children).indexOf(el);
    if (el.matches("article, li")) el.style.setProperty("--delay", `${order * 0.1}s`);
    el.classList.add("reveal");
    observer.observe(el);
  });
}

function countUp() {
  if (calm) return;
  document.querySelectorAll(".board-stats dd").forEach((el) => {
    const target = Number(el.textContent);
    const start = performance.now();
    el.textContent = "0";
    const tick = (now) => {
      const t = Math.min(Math.max((now - start) / 1100, 0), 1);
      // easeOutQuart
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = Math.round(target * eased);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/* ---------- 4. Tombol Pinjam & Feedback Pemilihan ---------- */
toolList.addEventListener("click", (e) => {
  const btn = e.target.closest(".pinjam-btn[data-alat]");
  if (!btn) return;
  const select = $("#alat-select");
  select.value = btn.dataset.alat;
  validateField("alat");
  result.textContent = "";

  // Meluncur pelan-pelan ke formulir peminjaman selama 1,1 detik (1100ms)
  smoothScrollTo($("#pinjam"), 1100);

  // Fokuskan kursor dan nyalakan sorotan kolom setelah scroll hampir selesai
  setTimeout(() => {
    if (matchMedia("(pointer: fine)").matches) form.elements.nama.focus({ preventScroll: true });
    select.classList.remove("flash");
    void select.offsetWidth;
    select.classList.add("flash");
  }, 1050);
});

/* ---------- Magic line navigasi dan pil filter ---------- */
const navLinks = Array.from(nav.querySelectorAll("a"));
const line = document.createElement("span");
line.className = "magic-line";
line.setAttribute("aria-hidden", "true");
nav.appendChild(line);
let currentLink = null;

function moveLine(link) {
  line.style.opacity = link ? "1" : "0";
  if (!link) return;
  line.style.width = `${link.offsetWidth}px`;
  line.style.translate = `${link.offsetLeft}px 0`;
}

function spy() {
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
  currentLink = atBottom ? navLinks[navLinks.length - 1] : navLinks.filter((a) =>
    document.querySelector(a.hash).getBoundingClientRect().top <= window.innerHeight * .4).pop() || null;
  navLinks.forEach((a) => a.classList.toggle("is-current", a === currentLink));
  if (!nav.matches(":hover, :focus-within")) moveLine(currentLink);
}

navLinks.forEach((a) => {
  a.addEventListener("mouseenter", () => moveLine(a));
  a.addEventListener("focus", () => moveLine(a));
});
nav.addEventListener("mouseleave", () => moveLine(currentLink));
nav.addEventListener("focusout", (e) => { if (!nav.contains(e.relatedTarget)) moveLine(currentLink); });

const filterBox = $(".filters");

/* Pil hitam utama (aktif) */
const pill = document.createElement("span");
pill.className = "chip-pill";
pill.setAttribute("aria-hidden", "true");
filterBox.appendChild(pill);

/* Pil bayangan saat hover */
const hoverPill = document.createElement("span");
hoverPill.className = "chip-hover-pill";
hoverPill.setAttribute("aria-hidden", "true");
filterBox.appendChild(hoverPill);

function positionPill(targetPill, chip) {
  if (!chip) return;
  targetPill.style.width = `${chip.offsetWidth}px`;
  targetPill.style.height = `${chip.offsetHeight}px`;
  targetPill.style.transform = `translate3d(${chip.offsetLeft}px, ${chip.offsetTop}px, 0)`;
}

function movePill() {
  const activeChip = filterBox.querySelector(".chip.is-active");
  positionPill(pill, activeChip);
}

/* Gerakkan pil hover mengikuti kursor antar tombol filter */
filterBtns.forEach((chip) => {
  chip.addEventListener("pointerenter", () => {
    if (chip.classList.contains("is-active")) {
      hoverPill.classList.remove("is-visible");
      return;
    }
    positionPill(hoverPill, chip);
    hoverPill.classList.add("is-visible");
  });

  chip.addEventListener("click", () => {
    hoverPill.classList.remove("is-visible");
    movePill();
  });
});

filterBox.addEventListener("pointerleave", () => {
  hoverPill.classList.remove("is-visible");
});

window.addEventListener("scroll", spy, { passive: true });
window.addEventListener("resize", () => { spy(); movePill(); });
document.fonts.ready.then(() => {
  spy();
  movePill();
  requestAnimationFrame(() => document.body.classList.add("indicators-ready"));
});

/* ---------- Gerak kursor: tilt kategori dan magnet chip ---------- */
document.documentElement.style.setProperty("--spring", SPRING);

function followPointer(box, selector, move, reset) {
  let current = null;
  const leave = () => { if (current) reset(current); current = null; };
  box.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || calm) return;
    const el = e.target.closest(selector);
    if (el !== current) leave();
    if (!el) return;
    current = el;
    const host = el.offsetParent || document.body;
    const base = host.getBoundingClientRect();
    const x = Math.min(Math.max((e.clientX - base.left - host.clientLeft - el.offsetLeft) / el.offsetWidth, 0), 1);
    const y = Math.min(Math.max((e.clientY - base.top - host.clientTop - el.offsetTop) / el.offsetHeight, 0), 1);
    move(el, x, y);
  });
  box.addEventListener("pointerleave", leave);
}

const setVars = (el, vars) => Object.entries(vars).forEach(([k, v]) => el.style.setProperty(k, v));

followPointer($("#categories"), ".category",
  (el, x, y) => {
    el.classList.add("is-tilting");
    setVars(el, {
      "--rx": `${(.5 - y) * 12}deg`, "--ry": `${(x - .5) * 12}deg`,
      "--mx": `${x * 100}%`, "--my": `${y * 100}%`, "--sx": `${(.5 - x) * 24}px`
    });
  },
  (el) => {
    el.classList.remove("is-tilting");
    ["--rx", "--ry", "--sx"].forEach((k) => el.style.removeProperty(k));
  });

followPointer(filterBox, ".chip",
  (el, x, y) => setVars(el, { "--tx": `${(x - .5) * 6}px`, "--ty": `${(y - .5) * 4}px` }),
  (el) => ["--tx", "--ty"].forEach((k) => el.style.removeProperty(k)));

/* ---------- Latar gambar kategori ---------- */
function setupCategoryBg() {
  const section = $("#kategori");
  const box = $("#categories");
  const bg = document.createElement("div");
  bg.className = "cat-bg";
  bg.setAttribute("aria-hidden", "true");
  const images = {};
  CATEGORIES.forEach((c) => {
    const img = new Image();
    img.src = `img/kategori-${c.nama.toLowerCase()}.jpg`;
    img.alt = "";
    images[c.nama] = img;
    bg.appendChild(img);
  });
  section.prepend(bg);

  const show = (name) => {
    Object.entries(images).forEach(([key, img]) => img.classList.toggle("is-active", key === name));
    section.classList.toggle("has-bg", Boolean(name));
  };

  const cards = box.querySelectorAll(".category");
  cards.forEach((card) => {
    card.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") show(card.dataset.cat); });
    card.addEventListener("focus", () => show(card.dataset.cat));
  });
  box.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") show(null); });
  box.addEventListener("focusout", (e) => { if (!box.contains(e.relatedTarget)) show(null); });

  // Layar sentuh: gambar mengikuti kartu yang sedang berada di tengah layar
  if (matchMedia("(hover: none)").matches && "IntersectionObserver" in window) {
    const visible = new Set();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((en) => visible[en.isIntersecting ? "add" : "delete"](en.target));
      const last = Array.from(visible).pop();
      show(last ? last.dataset.cat : null);
    }, { rootMargin: "-45% 0px -45% 0px" });
    cards.forEach((card) => observer.observe(card));
  }
}

/* ---------- Mulai ---------- */
renderCategories();
setupCategoryBg();
renderTools();
renderStats();
renderSchedule();
renderStaff();
updateStatus();
fillSelect();
fillDamageSelect();
showSlide(0);
playSlides();
revealOnScroll();
countUp();
let hariTampil = new Date().getDay();
setInterval(() => {
  updateStatus();
  // Lewat tengah malam: perbarui tombol chat dan jadwal
  if (new Date().getDay() !== hariTampil) {
    hariTampil = new Date().getDay();
    renderStaff();
    renderSchedule();
  }
}, 60000);