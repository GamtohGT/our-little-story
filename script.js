// วันที่เริ่มคบ: 9 พฤศจิกายน 2569 (ค.ศ. 2026) — เดือนใน JS เริ่มที่ 0 จึงใช้ 10 = พฤศจิกายน
const START = new Date(2026, 10, 9, 0, 0, 0);
const DAY = 24 * 60 * 60 * 1000;
const STORE_KEY = "ourMemories";
const PHOTOS_KEY = "ourPhotos";

const $ = (id) => document.getElementById(id);

const thaiDate = (d) =>
  d.toLocaleDateString("th-TH", { day: "numeric", month: "long", year: "numeric" });

const addMonths = (date, n) => new Date(date.getFullYear(), date.getMonth() + n, date.getDate());

/* ---------------- counter ---------------- */
function diffParts(start, now) {
  if (now < start) return { y: 0, mo: 0, d: 0, h: 0, mi: 0, s: 0 };

  let y = now.getFullYear() - start.getFullYear();
  let mo = now.getMonth() - start.getMonth();
  let d = now.getDate() - start.getDate();

  if (d < 0) {
    mo--;
    d += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); // จำนวนวันของเดือนก่อนหน้า
  }
  if (mo < 0) {
    y--;
    mo += 12;
  }
  return { y, mo, d, h: now.getHours(), mi: now.getMinutes(), s: now.getSeconds() };
}

function updateCounter() {
  const now = new Date();
  const p = diffParts(START, now);
  const totalDays = Math.max(0, Math.floor((now - START) / DAY));

  $("totalDays").textContent = totalDays.toLocaleString();
  $("cYears").textContent = p.y;
  $("cMonths").textContent = p.mo;
  $("cDays").textContent = p.d;
  $("cHours").textContent = p.h;
  $("cMinutes").textContent = String(p.mi).padStart(2, "0");
  $("cSeconds").textContent = String(p.s).padStart(2, "0");

  // เด้งตัวเลขวินาทีทุกครั้งที่เปลี่ยน
  const bubble = $("cSeconds").parentElement;
  bubble.classList.remove("tick");
  void bubble.offsetWidth;
  bubble.classList.add("tick");
}

/* ---------------- milestones ---------------- */
function nextMonthsary(now) {
  let n = 1;
  while (addMonths(START, n) <= now) n++;
  return { n, date: addMonths(START, n), prev: addMonths(START, n - 1) };
}

function renderMilestones() {
  const now = new Date();
  const days = Math.floor((now - START) / DAY);
  const items = [];

  // ครบรอบรายเดือน
  const m = nextMonthsary(now);
  items.push({
    icon: "sunflower",
    label: m.n % 12 === 0 ? `ครบรอบ ${m.n / 12} ปี` : `ครบรอบ ${m.n} เดือน`,
    date: m.date,
    prev: m.prev,
  });

  // ทุก ๆ 100 วัน
  const next100 = (Math.floor(Math.max(days, 0) / 100) + 1) * 100;
  items.push({
    icon: "star",
    label: `ครบ ${next100.toLocaleString()} วัน`,
    date: new Date(START.getTime() + next100 * DAY),
    prev: new Date(START.getTime() + (next100 - 100) * DAY),
  });

  // ครบรอบรายปี (ถ้ายังไม่ซ้ำกับรายเดือน)
  let yrs = 1;
  while (addMonths(START, yrs * 12) <= now) yrs++;
  if (m.n !== yrs * 12) {
    items.push({
      icon: "cloud",
      label: `ครบรอบ ${yrs} ปี`,
      date: addMonths(START, yrs * 12),
      prev: addMonths(START, (yrs - 1) * 12),
    });
  }

  items.sort((a, b) => a.date - b.date);

  $("milestones").innerHTML = items
    .map((it) => {
      const left = Math.ceil((it.date - now) / DAY);
      const pct = Math.min(100, Math.max(0, ((now - it.prev) / (it.date - it.prev)) * 100));
      return `
        <li class="milestone">
          <div class="icon">${ICONS[it.icon]()}</div>
          <div class="info">
            <div class="label">${it.label}</div>
            <div class="when">${thaiDate(it.date)}</div>
            <div class="bar"><i style="width:${pct}%"></i></div>
          </div>
          <div class="left">${left === 0 ? "วันนี้!" : left}<small>${left === 0 ? svgIcon("sparkle") : "วันอีก"}</small></div>
        </li>`;
    })
    .join("");
}

/* ---------------- storage: Firebase (ออนไลน์) หรือ localStorage (ในเครื่อง) ---------------- */
const FB_CONFIG = window.FIREBASE_CONFIG;
const CLOUD = !!(FB_CONFIG && FB_CONFIG.apiKey && window.firebase);
let db = null;
let auth = null;
if (CLOUD) {
  firebase.initializeApp(FB_CONFIG);
  db = firebase.firestore();
  auth = firebase.auth();
}

function readLocal() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
  } catch {
    return [];
  }
}

let localPhotos = null;
function localPhotoMap() {
  if (!localPhotos) {
    try {
      localPhotos = JSON.parse(localStorage.getItem(PHOTOS_KEY) || "{}");
    } catch {
      localPhotos = {};
    }
  }
  return localPhotos;
}

function writeLocal(list) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(list));
  } catch {
    throw new Error("quota");
  }
}

const LocalStore = {
  subscribe(cb) {
    this.cb = cb;
    cb(readLocal());
  },
  async add(data) {
    const list = readLocal();
    list.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...data, createdAt: Date.now() });
    writeLocal(list);
    this.cb(list);
  },
  async update(id, data) {
    const list = readLocal();
    Object.assign(list.find((m) => m.id === id), data);
    writeLocal(list);
    this.cb(list);
  },
  async remove(id) {
    const list = readLocal().filter((m) => m.id !== id);
    writeLocal(list);
    this.cb(list);
  },
  getPhoto: async (id) => localPhotoMap()[id] || null,
  async putPhoto(id, data) {
    const map = localPhotoMap();
    map[id] = data;
    try {
      localStorage.setItem(PHOTOS_KEY, JSON.stringify(map));
    } catch {
      delete map[id];
      throw new Error("quota");
    }
  },
  async deletePhoto(id) {
    const map = localPhotoMap();
    delete map[id];
    try {
      localStorage.setItem(PHOTOS_KEY, JSON.stringify(map));
    } catch {}
  },
};

const CloudStore = {
  subscribe(cb) {
    db.collection("memories").onSnapshot(
      (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => {
        console.error(err);
        alert(
          err.code === "permission-denied"
            ? "บัญชีนี้ยังไม่ได้รับสิทธิ์ดูความทรงจำ (ตรวจอีเมลใน Firestore Rules นะ)"
            : "โหลดความทรงจำไม่สำเร็จ ลองรีเฟรชอีกครั้งนะ"
        );
      }
    );
  },
  add: (data) =>
    db.collection("memories").add({
      ...data,
      by: auth.currentUser.email,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    }),
  update: (id, data) => db.collection("memories").doc(id).update(data),
  remove: (id) => db.collection("memories").doc(id).delete(),
  // รูปแยกเก็บทีละรูปใน collection "photos" (Firestore จำกัด ~1MB ต่อรายการ)
  getPhoto: (id) =>
    db.collection("photos").doc(id).get().then((d) => (d.exists ? d.data().data : null)),
  putPhoto: (id, data) => db.collection("photos").doc(id).set({ data }),
  deletePhoto: (id) => db.collection("photos").doc(id).delete(),
};

const store = CLOUD ? CloudStore : LocalStore;

/* ---------------- memories ---------------- */
const MAX_PHOTOS = 10;
let memories = [];
let editingId = null;
let editingOriginalIds = [];
let viewingId = null;
let formPhotos = []; // [{ id|null, src, x, y, z }]
let selectedPhoto = 0;

const escapeHtml = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ----- photos: แยกเก็บทีละรูป + cache ----- */
const photoCache = new Map();

// รองรับความทรงจำแบบเก่า (photo เดียวเก็บในตัว) และแบบใหม่ (photos หลายรูป)
function photoEntries(m) {
  if (Array.isArray(m.photos)) return m.photos;
  if (m.photo) return [{ src: m.photo, x: 50, y: 50, z: 1 }];
  return [];
}

async function getPhotoSrc(entry, from = store) {
  if (entry.src) return entry.src;
  if (photoCache.has(entry.id)) return photoCache.get(entry.id);
  const src = await from.getPhoto(entry.id);
  if (src) photoCache.set(entry.id, src);
  return src;
}

const cropStyle = (p) => {
  const x = p.x ?? 50;
  const y = p.y ?? 50;
  return `object-position:${x}% ${y}%;transform:scale(${p.z ?? 1});transform-origin:${x}% ${y}%`;
};

function photoImg(entry, cls, cropped = true) {
  const style = cropped ? cropStyle(entry) : "";
  return entry.src
    ? `<img class="${cls}" src="${entry.src}" style="${style}" alt="" draggable="false">`
    : `<img class="${cls}" data-pid="${entry.id}" style="${style}" alt="" draggable="false">`;
}

// เติม src ให้รูปที่ต้องโหลดจากที่เก็บ
function hydratePhotos(root) {
  root.querySelectorAll("img[data-pid]:not([src])").forEach((img) => {
    getPhotoSrc({ id: img.dataset.pid })
      .then((src) => { if (src) img.src = src; })
      .catch(console.error);
  });
}

// บันทึกรูปใหม่ลงที่เก็บ แล้วคืนรายการ { id, x, y, z }
async function persistPhotos(list, target = store) {
  const out = [];
  for (const p of list) {
    let id = p.id;
    if (!id) {
      id = newId();
      await target.putPhoto(id, p.src);
      if (target === store) photoCache.set(id, p.src);
    }
    out.push({ id, x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, z: Math.round(p.z * 100) / 100 });
  }
  return out;
}

// คัดลอกความทรงจำ (รวมรูป) จากแหล่งหนึ่งไปอีกแหล่ง — ใช้ตอนนำเข้า/ย้ายขึ้นออนไลน์
async function copyMemory(m, from, to) {
  const list = [];
  const raw = Array.isArray(m.photos) ? m.photos : photoEntries(m);
  for (const p of raw) {
    const src = p.data || p.src || (p.id && (await from.getPhoto(p.id)));
    if (src) list.push({ id: null, src, x: p.x ?? 50, y: p.y ?? 50, z: p.z ?? 1 });
  }
  const photos = await persistPhotos(list, to);
  await to.add({ title: m.title || "", date: m.date, note: m.note || "", photos });
}

/* ----- sort + render ----- */
const SORT_KEY = "ourMemoriesSort";
let sortNewestFirst = true;
try {
  sortNewestFirst = localStorage.getItem(SORT_KEY) !== "oldest";
} catch {}

// เวลาที่กดบันทึก (ใช้เรียงความทรงจำที่วันที่ตรงกัน) — ยังไม่มีค่า = เพิ่งเพิ่ม ให้อยู่หลังสุด
function addedAt(m) {
  const t = m.createdAt;
  if (t && typeof t.toMillis === "function") return t.toMillis();
  if (typeof t === "number") return t;
  return Infinity;
}

const monthLabel = (ym) => {
  const [y, mo] = ym.split("-").map(Number);
  return new Date(y, mo - 1, 1).toLocaleDateString("th-TH", { month: "long", year: "numeric" });
};

function updateSortButton() {
  $("sortBtn").innerHTML = sortNewestFirst
    ? '<span class="sort-arrow">↓</span> ใหม่ → เก่า'
    : '<span class="sort-arrow">↑</span> เก่า → ใหม่';
}

function cardPhotos(m) {
  const entries = photoEntries(m);
  if (!entries.length) return `<div class="ph">${sunflowerSVG(64, true)}</div>`;
  const slides = entries.map((p, i) => photoImg(p, "slide" + (i === 0 ? " active" : ""))).join("");
  const dots =
    entries.length > 1
      ? `<span class="ph-dots">${entries.map((_, i) => `<i class="${i === 0 ? "on" : ""}"></i>`).join("")}</span>
         <span class="ph-count">${entries.length} รูป</span>`
      : "";
  return `<div class="ph has-photo" data-count="${entries.length}" data-index="0">${slides}${dots}</div>`;
}

function renderMemories() {
  const dir = sortNewestFirst ? -1 : 1;
  const sorted = [...memories].sort(
    (a, b) => dir * a.date.localeCompare(b.date) || addedAt(a) - addedAt(b)
  );

  $("emptyState").hidden = sorted.length > 0;
  $("sortBtn").hidden = sorted.length < 2;
  updateSortButton();

  // จัดกลุ่มตามเดือน
  const groups = [];
  for (const m of sorted) {
    const ym = m.date.slice(0, 7);
    if (!groups.length || groups[groups.length - 1].ym !== ym) groups.push({ ym, items: [] });
    groups[groups.length - 1].items.push(m);
  }

  $("memories").innerHTML = groups
    .map(
      (g) => `
      <section class="month-group">
        <h3 class="month-head">${monthLabel(g.ym)}<small>${g.items.length} ความทรงจำ</small></h3>
        <div class="memory-grid">
          ${g.items
            .map(
              (m) => `
          <button class="polaroid" data-id="${m.id}">
            ${cardPhotos(m)}
            <h4>${escapeHtml(m.title)}</h4>
            <p>${thaiDate(new Date(m.date + "T00:00:00"))}</p>
          </button>`
            )
            .join("")}
        </div>
      </section>`
    )
    .join("");
  hydratePhotos($("memories"));
}

function showSlide(ph, index) {
  const slides = ph.querySelectorAll(".slide");
  const dots = ph.querySelectorAll(".ph-dots i");
  slides.forEach((s, i) => s.classList.toggle("active", i === index));
  dots.forEach((d, i) => d.classList.toggle("on", i === index));
  ph.dataset.index = index;
}

// สไลด์รูปบนการ์ดอัตโนมัติ (แต่ละการ์ดเหลื่อมจังหวะกัน)
let slideTick = 0;
function advanceCardSlides() {
  slideTick++;
  document.querySelectorAll(".ph[data-count]").forEach((ph, i) => {
    const count = Number(ph.dataset.count);
    if (count < 2 || (slideTick + i) % 3 !== 0) return;
    showSlide(ph, (Number(ph.dataset.index) + 1) % count);
  });
}

/* ----- image compression ----- */
function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = reject;
    img.src = url;
  });
}

// ย่อรูปจนเล็กพอ (Firestore เก็บได้ไม่เกิน ~1MB ต่อรูป)
async function compressImage(file) {
  const img = await loadImage(file);
  const steps = [[1200, 0.8], [1000, 0.75], [850, 0.7], [700, 0.65], [560, 0.6]];
  let out = "";
  for (const [maxSize, quality] of steps) {
    const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    out = canvas.toDataURL("image/jpeg", quality);
    if (out.length < 700000) break;
  }
  return out;
}

/* ----- form: หลายรูป + ปรับส่วนที่โชว์ ----- */
function renderPhotoEditor() {
  const has = formPhotos.length > 0;
  $("photoPick").hidden = has;
  $("cropFrame").hidden = !has;
  $("cropTools").hidden = !has;
  $("photoStrip").hidden = !has;

  if (has) {
    selectedPhoto = Math.min(selectedPhoto, formPhotos.length - 1);
    const p = formPhotos[selectedPhoto];
    $("cropImg").src = p.src;
    $("cropImg").style.cssText = cropStyle(p);
    $("cropZoom").value = p.z;
    $("coverBtn").disabled = selectedPhoto === 0;
  }

  $("photoStrip").innerHTML =
    formPhotos
      .map(
        (p, i) => `<button type="button" class="thumb${i === selectedPhoto ? " selected" : ""}" data-index="${i}">
          <img src="${p.src}" style="${cropStyle(p)}" alt="" draggable="false">${i === 0 ? '<span class="cover-tag">รูปแรก</span>' : ""}
        </button>`
      )
      .join("") +
    (formPhotos.length < MAX_PHOTOS ? '<label class="thumb add-tile" for="photoInput">+</label>' : "");
}

function updateCropPreview() {
  const p = formPhotos[selectedPhoto];
  $("cropImg").style.cssText = cropStyle(p);
  const thumb = $("photoStrip").querySelector(`.thumb[data-index="${selectedPhoto}"] img`);
  if (thumb) thumb.style.cssText = cropStyle(p);
}

async function openForm(memory = null) {
  editingId = memory ? memory.id : null;
  $("formTitle").textContent = memory ? "แก้ไขความทรงจำ" : "เพิ่มความทรงจำใหม่";
  $("fTitle").value = memory ? memory.title : "";
  $("fDate").value = memory ? memory.date : new Date().toLocaleDateString("en-CA");
  $("fNote").value = memory ? memory.note : "";
  $("photoInput").value = "";

  const entries = memory ? photoEntries(memory) : [];
  editingOriginalIds = entries.filter((e) => e.id).map((e) => e.id);
  formPhotos = [];
  for (const e of entries) {
    const src = await getPhotoSrc(e).catch(() => null);
    if (src) formPhotos.push({ id: e.id || null, src, x: e.x ?? 50, y: e.y ?? 50, z: e.z ?? 1 });
  }
  selectedPhoto = 0;
  renderPhotoEditor();
  $("formModal").hidden = false;
  $("fTitle").focus();
}

function initPhotoEditor() {
  $("photoInput").addEventListener("change", async (e) => {
    const files = [...e.target.files].slice(0, MAX_PHOTOS - formPhotos.length);
    if (e.target.files.length > files.length) alert(`ใส่ได้สูงสุด ${MAX_PHOTOS} รูปต่อความทรงจำนะ`);
    const firstNew = formPhotos.length;
    for (const file of files) {
      try {
        formPhotos.push({ id: null, src: await compressImage(file), x: 50, y: 50, z: 1 });
      } catch {
        alert(`โหลดรูป ${file.name} ไม่ได้ ข้ามไปก่อนนะ`);
      }
    }
    if (formPhotos.length > firstNew) selectedPhoto = firstNew;
    e.target.value = "";
    renderPhotoEditor();
  });

  $("photoStrip").addEventListener("click", (e) => {
    const t = e.target.closest(".thumb[data-index]");
    if (!t) return;
    selectedPhoto = Number(t.dataset.index);
    renderPhotoEditor();
  });

  $("cropZoom").addEventListener("input", (e) => {
    formPhotos[selectedPhoto].z = Number(e.target.value);
    updateCropPreview();
  });

  $("coverBtn").addEventListener("click", () => {
    const [p] = formPhotos.splice(selectedPhoto, 1);
    formPhotos.unshift(p);
    selectedPhoto = 0;
    renderPhotoEditor();
  });

  $("removePhotoBtn").addEventListener("click", () => {
    formPhotos.splice(selectedPhoto, 1);
    selectedPhoto = Math.max(0, selectedPhoto - 1);
    renderPhotoEditor();
  });

  // ลากในกรอบเพื่อเลือกส่วนของรูปที่จะโชว์
  const frame = $("cropFrame");
  let drag = null;
  frame.addEventListener("pointerdown", (e) => {
    const p = formPhotos[selectedPhoto];
    drag = { x: e.clientX, y: e.clientY, px: p.x, py: p.y };
    frame.setPointerCapture(e.pointerId);
    frame.classList.add("dragging");
  });
  frame.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const p = formPhotos[selectedPhoto];
    const rect = frame.getBoundingClientRect();
    const k = 160 / p.z;
    p.x = Math.min(100, Math.max(0, drag.px - ((e.clientX - drag.x) / rect.width) * k));
    p.y = Math.min(100, Math.max(0, drag.py - ((e.clientY - drag.y) / rect.height) * k));
    updateCropPreview();
  });
  const endDrag = () => { drag = null; frame.classList.remove("dragging"); };
  frame.addEventListener("pointerup", endDrag);
  frame.addEventListener("pointercancel", endDrag);
}

/* ----- view: ดูทีละรูป ----- */
let viewerIndex = 0;
let viewerCount = 0;

function showViewer(index) {
  if (!viewerCount) return;
  viewerIndex = (index + viewerCount) % viewerCount;
  $("viewerTrack").querySelectorAll("img").forEach((img, i) => img.classList.toggle("active", i === viewerIndex));
  $("vDots").querySelectorAll("i").forEach((d, i) => d.classList.toggle("on", i === viewerIndex));
  $("vCount").textContent = `${viewerIndex + 1} / ${viewerCount}`;
}

function openView(id) {
  const m = memories.find((x) => x.id === id);
  if (!m) return;
  viewingId = id;

  const entries = photoEntries(m);
  viewerCount = entries.length;
  $("viewer").hidden = !viewerCount;
  $("viewer").classList.toggle("single", viewerCount < 2);
  $("viewerTrack").innerHTML = entries.map((p) => photoImg(p, "", false)).join("");
  $("vDots").innerHTML = entries.map(() => "<i></i>").join("");
  hydratePhotos($("viewerTrack"));
  showViewer(0);

  $("vDate").textContent = thaiDate(new Date(m.date + "T00:00:00"));
  $("vTitle").textContent = m.title;
  $("vNote").textContent = m.note;
  $("viewModal").hidden = false;
}

function initViewer() {
  $("vPrev").addEventListener("click", () => showViewer(viewerIndex - 1));
  $("vNext").addEventListener("click", () => showViewer(viewerIndex + 1));
  $("vDots").addEventListener("click", (e) => {
    const dots = [...$("vDots").children];
    const i = dots.indexOf(e.target);
    if (i >= 0) showViewer(i);
  });

  // ปัดซ้าย/ขวาบนมือถือ
  let startX = null;
  $("viewerTrack").addEventListener("pointerdown", (e) => { startX = e.clientX; });
  $("viewerTrack").addEventListener("pointerup", (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 40) showViewer(viewerIndex + (dx < 0 ? 1 : -1));
  });

  document.addEventListener("keydown", (e) => {
    if ($("viewModal").hidden) return;
    if (e.key === "ArrowLeft") showViewer(viewerIndex - 1);
    if (e.key === "ArrowRight") showViewer(viewerIndex + 1);
  });
}

function closeModals() {
  $("formModal").hidden = true;
  $("viewModal").hidden = true;
}

function saveErrorMessage(err) {
  console.error(err);
  if (err && err.message === "quota") return "พื้นที่เก็บข้อมูลในเครื่องเต็มแล้ว ลองลบรูปเก่าบางรูป หรือสำรองข้อมูลไว้ก่อนนะ";
  if (err && err.code === "permission-denied") return "บัญชีนี้ไม่มีสิทธิ์แก้ไขความทรงจำนะ";
  return "บันทึกไม่สำเร็จ ลองใหม่อีกครั้งนะ";
}

const deletePhotos = (ids) => Promise.all(ids.map((id) => store.deletePhoto(id).catch(console.error)));

function initMemoryUI() {
  initPhotoEditor();
  initViewer();
  setInterval(advanceCardSlides, 1300);

  $("addBtn").addEventListener("click", () => openForm());

  $("sortBtn").addEventListener("click", () => {
    sortNewestFirst = !sortNewestFirst;
    try {
      localStorage.setItem(SORT_KEY, sortNewestFirst ? "newest" : "oldest");
    } catch {}
    renderMemories();
  });

  $("memoryForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = e.submitter || $("memoryForm").querySelector("[type=submit]");
    btn.disabled = true;
    try {
      const photos = await persistPhotos(formPhotos);
      const data = {
        title: $("fTitle").value.trim(),
        date: $("fDate").value,
        note: $("fNote").value.trim(),
        photos,
      };
      if (editingId) {
        await store.update(editingId, { ...data, photo: null });
        const kept = new Set(photos.map((p) => p.id));
        deletePhotos(editingOriginalIds.filter((id) => !kept.has(id)));
      } else {
        await store.add(data);
      }
      closeModals();
      burstHearts();
    } catch (err) {
      alert(saveErrorMessage(err));
    } finally {
      btn.disabled = false;
    }
  });

  $("memories").addEventListener("click", (e) => {
    const card = e.target.closest(".polaroid");
    if (card) openView(card.dataset.id);
  });

  $("editBtn").addEventListener("click", () => {
    const m = memories.find((x) => x.id === viewingId);
    $("viewModal").hidden = true;
    openForm(m);
  });

  $("deleteBtn").addEventListener("click", async () => {
    if (!confirm("ลบความทรงจำนี้จริง ๆ เหรอ?")) return;
    const m = memories.find((x) => x.id === viewingId);
    try {
      await store.remove(viewingId);
      if (m) deletePhotos(photoEntries(m).filter((p) => p.id).map((p) => p.id));
      closeModals();
    } catch (err) {
      alert(saveErrorMessage(err));
    }
  });

  document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", closeModals));
  document.querySelectorAll(".modal:not(.login-gate)").forEach((m) =>
    m.addEventListener("click", (e) => { if (e.target === m) closeModals(); })
  );
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModals(); });

  // สำรอง / นำเข้า (ไฟล์รวมรูปทั้งหมด)
  $("exportBtn").addEventListener("click", async () => {
    const btn = $("exportBtn");
    btn.disabled = true;
    try {
      const out = [];
      for (const m of memories) {
        const photos = [];
        for (const p of photoEntries(m)) {
          const data = await getPhotoSrc(p);
          if (data) photos.push({ data, x: p.x ?? 50, y: p.y ?? 50, z: p.z ?? 1 });
        }
        out.push({ title: m.title, date: m.date, note: m.note || "", photos });
      }
      const blob = new Blob([JSON.stringify({ memories: out }, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `our-memories-${new Date().toLocaleDateString("en-CA")}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (err) {
      alert("สำรองข้อมูลไม่สำเร็จ ลองใหม่อีกครั้งนะ");
      console.error(err);
    } finally {
      btn.disabled = false;
    }
  });

  $("importInput").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.memories)) throw new Error("format");
      if (!confirm(`เพิ่ม ${data.memories.length} ความทรงจำจากไฟล์นี้?`)) return;
      for (const m of data.memories) await copyMemory(m, store, store);
    } catch (err) {
      alert(err.message === "format" || err instanceof SyntaxError ? "ไฟล์ไม่ถูกต้องนะ" : saveErrorMessage(err));
    } finally {
      e.target.value = "";
    }
  });
}

// ย้ายความทรงจำที่เคยเก็บในเครื่องนี้ขึ้นออนไลน์ (ถามครั้งเดียว)
async function migrateLocalToCloud() {
  const local = readLocal();
  if (!local.length || localStorage.getItem("ourMemoriesMigrated")) return;
  if (!confirm(`เจอความทรงจำ ${local.length} อันที่เคยบันทึกไว้ในเครื่องนี้ อัปโหลดขึ้นออนไลน์เลยไหม?`)) return;
  try {
    for (const m of local) await copyMemory(m, LocalStore, CloudStore);
    localStorage.setItem("ourMemoriesMigrated", "1");
  } catch (err) {
    alert(saveErrorMessage(err));
  }
}

/* ---------------- login + start ---------------- */
function startApp() {
  store.subscribe((list) => {
    memories = list;
    renderMemories();
  });
}

function initAuth() {
  initMemoryUI();

  if (!CLOUD) {
    $("syncStatus").textContent = "ตอนนี้เก็บความทรงจำไว้ในเครื่องนี้เท่านั้น";
    startApp();
    return;
  }

  $("loginFlower").innerHTML = sunflowerSVG(90, true);

  $("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("loginBtn").disabled = true;
    $("loginError").hidden = true;
    try {
      await auth.signInWithEmailAndPassword($("loginEmail").value.trim(), $("loginPassword").value);
    } catch (err) {
      console.error(err);
      $("loginError").textContent =
        err.code === "auth/too-many-requests"
          ? "ลองหลายครั้งเกินไป รอสักครู่แล้วลองใหม่นะ"
          : "อีเมลหรือรหัสผ่านไม่ถูกต้องนะ";
      $("loginError").hidden = false;
    } finally {
      $("loginBtn").disabled = false;
    }
  });

  let started = false;
  auth.onAuthStateChanged((user) => {
    $("loginGate").hidden = !!user;
    if (!user) return;
    $("syncStatus").innerHTML = `ออนไลน์ · ${escapeHtml(user.email)} · <button type="button" class="link-btn" id="logoutBtn">ออกจากระบบ</button>`;
    $("logoutBtn").addEventListener("click", () => auth.signOut().then(() => location.reload()));
    if (started) return;
    started = true;
    startApp();
    migrateLocalToCloud();
  });
}

/* ---------------- sky: stars + clouds ---------------- */
function buildSky() {
  const sky = $("sky");
  const rand = (min, max) => min + Math.random() * (max - min);

  for (let i = 0; i < 28; i++) {
    const s = document.createElement("span");
    s.className = "star";
    s.innerHTML = Math.random() < 0.6 ? ICONS.sparkle("#fff") : ICONS.star("#fff", "#fff3b8", false);
    s.style.left = rand(0, 100) + "vw";
    s.style.top = rand(0, 100) + "vh";
    s.style.fontSize = rand(8, 20) + "px";
    s.style.animationDuration = rand(2, 5) + "s";
    s.style.animationDelay = -rand(0, 5) + "s";
    sky.appendChild(s);
  }

  for (let i = 0; i < 6; i++) {
    const c = document.createElement("div");
    const duration = rand(45, 90);
    c.className = "cloud";
    c.style.top = rand(4, 85) + "vh";
    c.style.setProperty("--s", rand(0.45, 1.1).toFixed(2));
    c.style.animationDuration = duration + "s";
    c.style.animationDelay = -rand(0, duration) + "s"; // เริ่มกระจายทั่วจอทันที
    sky.appendChild(c);
  }
}

/* ---------------- floating sunflowers & white hearts ---------------- */
const FLOATERS = ["sunflower", "heart", "clover", "sunflower", "heart", "clover", "star", "sparkle"];

function spawnHeart(x = Math.random() * 100, size = 14 + Math.random() * 22, duration = 8 + Math.random() * 8) {
  const h = document.createElement("span");
  const name = FLOATERS[Math.floor(Math.random() * FLOATERS.length)];
  h.className = "float-item";
  h.innerHTML = ICONS[name]();
  h.style.left = x + "vw";
  h.style.fontSize = size + "px";
  h.style.animationDuration = duration + "s";
  $("floaters").appendChild(h);
  setTimeout(() => h.remove(), duration * 1000);
}

function burstHearts() {
  for (let i = 0; i < 18; i++) {
    setTimeout(() => spawnHeart(Math.random() * 100, 18 + Math.random() * 20, 4 + Math.random() * 3), i * 60);
  }
}

/* ---------------- SVG sunflower ---------------- */
function sunflowerSVG(size, face = false) {
  let petals = "";
  for (let i = 0; i < 16; i++) {
    petals += `<ellipse cx="0" cy="-31" rx="9" ry="19" fill="#f5b400" transform="rotate(${i * 22.5 + 11.25})"/>`;
  }
  for (let i = 0; i < 16; i++) {
    petals += `<ellipse cx="0" cy="-30" rx="8.5" ry="19" fill="#ffd23f" transform="rotate(${i * 22.5})"/>`;
  }
  let seeds = "";
  if (!face) {
    for (let i = 0; i < 18; i++) {
      const a = i * 137.5 * (Math.PI / 180);
      const r = 2.6 * Math.sqrt(i + 1);
      seeds += `<circle cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r).toFixed(1)}" r="1.4" fill="#4a2c14"/>`;
    }
  }
  const faceSvg = face
    ? `<ellipse cx="-6" cy="-3" rx="2.4" ry="3.2" fill="#2d1a0b"/>
       <ellipse cx="6" cy="-3" rx="2.4" ry="3.2" fill="#2d1a0b"/>
       <circle cx="-5.2" cy="-4.2" r="0.9" fill="#fff"/><circle cx="6.8" cy="-4.2" r="0.9" fill="#fff"/>
       <path d="M-4 4 Q0 8 4 4" stroke="#2d1a0b" stroke-width="1.8" fill="none" stroke-linecap="round"/>
       <ellipse cx="-11" cy="3" rx="3.2" ry="2" fill="#ff8f8f" opacity=".7"/>
       <ellipse cx="11" cy="3" rx="3.2" ry="2" fill="#ff8f8f" opacity=".7"/>`
    : "";
  return `<svg width="${size}" height="${size}" viewBox="-52 -52 104 104">
    ${petals}
    <circle r="19" fill="#8b5a2b"/><circle r="15" fill="#6b4220"/>
    ${seeds}${faceSvg}
  </svg>`;
}

function buildField() {
  const field = $("flowerField");
  const mobile = innerWidth < 640;
  const count = Math.max(6, Math.round(innerWidth / (mobile ? 55 : 80)));
  field.innerHTML = "";
  for (let i = 0; i < count; i++) {
    const head = (mobile ? 34 : 44) + Math.random() * (mobile ? 16 : 24);
    const stem = (mobile ? 30 : 50) + Math.random() * (mobile ? 40 : 70);
    const f = document.createElement("div");
    f.className = "flower";
    f.style.animationDuration = 2.5 + Math.random() * 2 + "s";
    f.style.animationDelay = -Math.random() * 3 + "s";
    f.innerHTML = sunflowerSVG(head, Math.random() < 0.3) + `<div class="stem" style="height:${stem}px"></div>`;
    field.appendChild(f);
  }

  // ใบโคลเวอร์ 4 แฉกซ่อนอยู่ในหญ้า
  const clovers = Math.round(count * 0.8);
  for (let i = 0; i < clovers; i++) {
    const size = (mobile ? 22 : 26) + Math.random() * 14;
    const c = document.createElement("div");
    c.className = "clover";
    c.style.left = Math.random() * 96 + "%";
    c.style.bottom = Math.random() * (mobile ? 22 : 34) + "px";
    c.style.animationDuration = 2 + Math.random() * 2 + "s";
    c.style.animationDelay = -Math.random() * 3 + "s";
    c.innerHTML = cloverSVG(size);
    field.appendChild(c);
  }
}

/* ---------------- four-leaf clover SVG ---------------- */
function cloverSVG(size, stem = true) {
  const leaf = "M0 0 C-2 -6 -12 -8 -12 -16 C-12 -22 -4 -24 0 -18 C4 -24 12 -22 12 -16 C12 -8 2 -6 0 0Z";
  const leaves = [45, 135, 225, 315]
    .map((r) => `<g transform="rotate(${r})"><path d="${leaf}" fill="#5cbf5c"/>
      <path d="M0 -2 L0 -15" stroke="#8fdc84" stroke-width="1.4" stroke-linecap="round"/></g>`)
    .join("");
  if (!stem) {
    return `<svg width="${size}" height="${size}" viewBox="-26 -26 52 52">${leaves}<circle r="2.5" fill="#4fa64f"/></svg>`;
  }
  return `<svg width="${size}" height="${size * 1.4}" viewBox="-26 -26 52 72">
    <path d="M0 0 Q4 20 -3 44" stroke="#4fa64f" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${leaves}<circle r="2.5" fill="#4fa64f"/>
  </svg>`;
}

/* ---------------- sea: glints + dolphin ---------------- */
function buildSea() {
  const sea = $("sea");
  for (let i = 0; i < 14; i++) {
    const g = document.createElement("span");
    g.className = "glint";
    g.innerHTML = ICONS.sparkle("#fff");
    g.style.left = Math.random() * 100 + "%";
    g.style.top = 30 + Math.random() * 60 + "px";
    g.style.animationDuration = 1.5 + Math.random() * 2.5 + "s";
    g.style.animationDelay = -Math.random() * 3 + "s";
    sea.appendChild(g);
  }
}

function dolphinJump() {
  const d = document.createElement("div");
  d.className = "dolphin";
  d.innerHTML = ICONS.dolphin();
  d.style.left = 5 + Math.random() * 75 + "%";
  $("sea").appendChild(d);
  setTimeout(() => d.remove(), 1900);
  setTimeout(dolphinJump, 7000 + Math.random() * 8000);
}

/* ---------------- shooting stars ---------------- */
function shootingStar() {
  const s = document.createElement("div");
  s.className = "shooting-star";
  s.style.left = 40 + Math.random() * 60 + "vw";
  s.style.top = Math.random() * 40 + "vh";
  $("sky").appendChild(s);
  setTimeout(() => s.remove(), 1500);
  setTimeout(shootingStar, 3500 + Math.random() * 5000);
}

/* ---------------- click burst + sparkle trail ---------------- */
const BURST = ["sunflower", "heart", "clover", "star", "sparkle", "cloud"];

function burstAt(x, y, n = 10) {
  for (let i = 0; i < n; i++) {
    const b = document.createElement("span");
    const angle = (Math.PI * 2 * i) / n + Math.random() * 0.5;
    const dist = 50 + Math.random() * 60;
    b.className = "burst";
    b.innerHTML = ICONS[BURST[Math.floor(Math.random() * BURST.length)]]();
    b.style.left = x + "px";
    b.style.top = y + "px";
    b.style.fontSize = 16 + Math.random() * 14 + "px";
    b.style.setProperty("--dx", Math.cos(angle) * dist + "px");
    b.style.setProperty("--dy", Math.sin(angle) * dist + "px");
    b.style.setProperty("--r", (Math.random() * 360 - 180).toFixed(0) + "deg");
    $("fx").appendChild(b);
    setTimeout(() => b.remove(), 950);
  }
}

function initFx() {
  document.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, a, input, textarea, label, .modal, [contenteditable]")) return;
    burstAt(e.clientX, e.clientY);
  });

  let last = 0;
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const now = performance.now();
    if (now - last < 45) return;
    last = now;
    const t = document.createElement("span");
    t.className = "trail";
    t.innerHTML = Math.random() < 0.7 ? ICONS.sparkle("#fff") : ICONS.heart();
    t.style.left = e.clientX + "px";
    t.style.top = e.clientY + "px";
    t.style.fontSize = 8 + Math.random() * 8 + "px";
    $("fx").appendChild(t);
    setTimeout(() => t.remove(), 900);
  });
}

/* ---------------- love notes (แก้ข้อความได้ตามใจเลย) ---------------- */
// icon ที่ใช้ได้: heart, sunflower, star, sparkle, cloud, clover, boat, dolphin
const LOVE_NOTES = [
  { text: "ขอบคุณที่เข้ามาเป็นแสงแดดในทุก ๆ วันของเรานะ", icon: "sunflower" },
  { text: "อยู่กับเธอแล้วรู้สึกเหมือนนอนดูเมฆบนท้องฟ้าใส ๆ", icon: "cloud" },
  { text: "เธอคือดาวดวงที่สว่างที่สุดในคืนของเรา", icon: "star" },
  { text: "หัวใจดวงนี้ขาวสะอาด และเป็นของเธอคนเดียว", icon: "heart" },
  { text: "อยากหันไปทางเธอทุกวัน เหมือนดอกทานตะวันหันหาดวงอาทิตย์", icon: "sunflower" },
  { text: "เจอเธอเหมือนเจอใบโคลเวอร์สี่แฉก โชคดีที่สุดเลย", icon: "clover" },
  { text: "รักเธอมากกว่าน้ำในทะเลทั้งหมดรวมกันอีก", icon: "dolphin" },
  { text: "มาเก็บความทรงจำดี ๆ ด้วยกันไปอีกนาน ๆ นะ", icon: "sparkle" },
];

async function typeLoveNotes() {
  const el = $("loveNote");
  const iconEl = $("loveIcon");
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let i = Math.floor(Math.random() * LOVE_NOTES.length);
  while (true) {
    const chars = Array.from(LOVE_NOTES[i].text);
    for (let c = 1; c <= chars.length; c++) {
      el.textContent = chars.slice(0, c).join("");
      await wait(70);
    }
    iconEl.innerHTML = ICONS[LOVE_NOTES[i].icon]();
    await wait(3500);
    iconEl.innerHTML = "";
    for (let c = chars.length; c >= 0; c--) {
      el.textContent = chars.slice(0, c).join("");
      await wait(25);
    }
    await wait(400);
    i = (i + 1) % LOVE_NOTES.length;
  }
}

/* ---------------- scroll reveal ---------------- */
function initReveal() {
  const els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("show"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("show");
          io.unobserve(en.target);
        }
      }),
    { threshold: 0.12 }
  );
  els.forEach((el) => io.observe(el));
}

/* ---------------- hand-drawn SVG icons (แทนอีโมจิทั้งหมด) ---------------- */
// ทุกไอคอนกว้าง/สูง 1em → ปรับขนาดได้ด้วย font-size
const HEART_PATH =
  "M12 21s-7.5-4.7-9.6-9.4C.9 8.2 2.9 4.2 6.7 4.2c2.2 0 3.7 1.2 5.3 3 1.6-1.8 3.1-3 5.3-3 3.8 0 5.8 4 4.3 7.4C19.5 16.3 12 21 12 21z";
const STAR_PATH = "M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z";
const SPARKLE_PATH =
  "M12 1.5c.8 5.6 3.1 8.6 9.5 10.5-6.4 1.9-8.7 4.9-9.5 10.5-.8-5.6-3.1-8.6-9.5-10.5C8.9 10.1 11.2 7.1 12 1.5z";
const line = (d) =>
  `<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

const ICONS = {
  heart: () => `<svg width="1em" height="1em" viewBox="0 0 24 24">
    <path d="${HEART_PATH}" fill="#fff" stroke="#c9dcef" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M17.4 6.2c2.2.9 3.2 3.4 2.2 5.7-1.6 3.6-6.2 6.9-7.6 7.8 2.6-2.4 5.6-5.6 6.2-8.6.3-1.7 0-3.5-.8-4.9z" fill="#e6f0fa"/>
    <ellipse cx="7.4" cy="8.4" rx="1.9" ry="1.1" fill="#fff" stroke="#e6f0fa" stroke-width=".6" transform="rotate(-35 7.4 8.4)"/>
  </svg>`,
  star: (fill = "#ffd23f", stroke = "#f5b400", face = true) => `<svg width="1em" height="1em" viewBox="0 0 24 24">
    <path d="${STAR_PATH}" fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"/>
    ${face ? `<circle cx="10.2" cy="11.6" r=".95" fill="#8b5a2b"/><circle cx="13.8" cy="11.6" r=".95" fill="#8b5a2b"/>
    <path d="M10.9 13.4q1.1.9 2.2 0" stroke="#8b5a2b" stroke-width=".9" fill="none" stroke-linecap="round"/>` : ""}
  </svg>`,
  sparkle: (fill = "#ffd23f") => `<svg width="1em" height="1em" viewBox="0 0 24 24"><path d="${SPARKLE_PATH}" fill="${fill}"/></svg>`,
  cloud: () => `<svg width="1.3em" height="1em" viewBox="0 0 32 24">
    <path d="M8 20h16.5a5.5 5.5 0 0 0 .8-10.9A8 8 0 0 0 10.2 7.6 6.2 6.2 0 0 0 8 20z" fill="#fff" stroke="#bcd9f2" stroke-width="1.5" stroke-linejoin="round"/>
    <circle cx="13.5" cy="14" r="1" fill="#6a85a0"/><circle cx="19.5" cy="14" r="1" fill="#6a85a0"/>
    <path d="M15.4 15.8q1.1.8 2.2 0" stroke="#6a85a0" stroke-width=".9" fill="none" stroke-linecap="round"/>
    <ellipse cx="11.5" cy="16" rx="1.4" ry=".8" fill="#ffc2d1"/><ellipse cx="21.5" cy="16" rx="1.4" ry=".8" fill="#ffc2d1"/>
  </svg>`,
  sunflower: () => sunflowerSVG("1em"),
  clover: () => cloverSVG("1em", false),
  camera: () => `<svg width="1em" height="1em" viewBox="0 0 24 24">
    <path d="M8 7.5l1.5-2.6h5L16 7.5" fill="#ffd23f" stroke="#f5b400" stroke-width="1.2" stroke-linejoin="round"/>
    <rect x="2.5" y="7" width="19" height="13" rx="3.5" fill="#ffd23f" stroke="#f5b400" stroke-width="1.2"/>
    <circle cx="12" cy="13.5" r="4" fill="#fff" stroke="#8b5a2b" stroke-width="1.4"/>
    <circle cx="12" cy="13.5" r="1.8" fill="#8b5a2b"/><circle cx="18" cy="10" r="1" fill="#fff"/>
  </svg>`,
  boat: () => `<svg width="1em" height="1em" viewBox="0 0 48 48">
    <path d="M24 5v29" stroke="#8b5a2b" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M24.5 4.5l7 2.5-7 2.5z" fill="#ff8fab"/>
    <path d="M26 9c6 6 9 14 9 24h-9z" fill="#fff" stroke="#bcd9f2" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M22 12c-4 5-7 12-7 21h7z" fill="#ffd23f" stroke="#f5b400" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M5 34h38l-5 8H10z" fill="#ff8a7a" stroke="#e56b5b" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M9 37.6h30" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="2 3.5"/>
  </svg>`,
  dolphin: () => `<svg width="1.6em" height="1em" viewBox="0 0 64 40">
    <path d="M13 28C8 27 4 24 1 23c2 4 2 7 1 12 3-3 7-5 11-5z" fill="#5fb2e6"/>
    <path d="M32 9.5C33 4 36 1 40.5 0 38.5 4 38.5 7 39.5 10z" fill="#5fb2e6"/>
    <path d="M10 28C14 15 27 7 42 9c8 1 13 5 15 8l6 1c-1 3-4 4-7 4-4 6-14 9-24 9-9 0-16-2-22-3z" fill="#79c3ee"/>
    <path d="M18 27.5c10 2.5 26 1.5 37-5-9 3-23 4-37 5z" fill="#e3f4ff"/>
    <path d="M30 26c-1 4-4 7-8 8 2-3 3-6 3-8z" fill="#5fb2e6"/>
    <circle cx="49" cy="15" r="1.9" fill="#2d3b4a"/><circle cx="49.6" cy="14.4" r=".6" fill="#fff"/>
    <ellipse cx="51" cy="18.6" rx="2" ry="1.1" fill="#ffadc0" opacity=".85"/>
    <path d="M54.5 19.6q1.6 1 3 .2" stroke="#2d3b4a" stroke-width=".9" fill="none" stroke-linecap="round"/>
  </svg>`,
  chevronLeft: () => line("M15 5l-7 7 7 7"),
  chevronRight: () => line("M9 5l7 7-7 7"),
  pencil: () => line("M4 20l4-1L19 8l-3-3L5 16z M14 7l3 3"),
  download: () => line("M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14"),
  upload: () => line("M12 15.5V4.5M7.5 9L12 4.5 16.5 9M5 19.5h14"),
};

const svgIcon = (name, ...args) => `<span class="i">${ICONS[name](...args)}</span>`;

function renderIcons(root = document) {
  root.querySelectorAll("[data-i]").forEach((el) => {
    el.innerHTML = ICONS[el.dataset.i]();
  });
}

// ติดป้ายตกแต่งที่มุมการ์ด (ทานตะวัน / ดาว / โคลเวอร์ สลับกัน)
function decorateCards() {
  const badges = ["sunflower", "star", "clover", "star"];
  document.querySelectorAll(".card").forEach((card, i) => {
    const b = document.createElement("span");
    b.className = "card-badge" + (i % 2 ? " right" : "");
    b.setAttribute("aria-hidden", "true");
    b.innerHTML = ICONS[badges[i % badges.length]]();
    card.prepend(b);
  });
}

/* ---------------- init ---------------- */
renderIcons();
decorateCards();
$("heroFlower").innerHTML = sunflowerSVG(130, true);
buildField();
let resizeTimer;
addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(buildField, 300);
});
initFx();
initReveal();
typeLoveNotes();
setTimeout(shootingStar, 1500);
buildSea();
setTimeout(dolphinJump, 3000);
$("startDateText").textContent = thaiDate(START);
buildSky();
initAuth();
updateCounter();
renderMilestones();
setInterval(updateCounter, 1000);
setInterval(renderMilestones, 60 * 1000);
setInterval(spawnHeart, 1200);
for (let i = 0; i < 6; i++) setTimeout(spawnHeart, i * 400);
