/**
 * NusaPay - Main SPA Controller
 * UAS Pemrograman Web II — Akhmad Akbar (231011402740)
 */

const NP_KEYS = {
  theme: "nusapay_theme",
  balance: "nusapay_balance",
  user: "nusapay_user",
  tx: "nusapay_transactions",
  paidBills: "nusapay_paid_bills",
  paidInst: "nusapay_paid_installments",
  paidCodes: "nusapay_paid_codes",
};

const NP_SECTIONS = ["home", "bills", "tuition", "pulsa", "history", "faq"];

const appState = {
  section: "home",
  showBalance: true,
  balance: NUSAPAY_DATA.initialBalance,
  user: { ...NUSAPAY_DATA.defaultUser },
  transactions: [],
  paidBills: {},
  paidInst: {},
  paidCodes: {},

  billCat: "pln",
  sppMode: "nim",
  currentStudent: null,
  selectedInst: new Set(),

  pulsaTab: "pulsa",
  providerId: "telkomsel",
  phone: "",
  nominal: 50000,
  nominalPrice: 51000,
  customPulsa: false,
  packageId: null,

  pendingOrder: null,
  payMethod: null,
  vaBankId: "bca",
  genVA: "",
  genTeller: "",
  qrisTimer: null,
  qrisSec: 300,
  receiptTx: null,
  chart: null,
};

function initStore() {
  const savedTheme = localStorage.getItem(NP_KEYS.theme);
  const dark = savedTheme ? savedTheme === "dark" : window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  setTheme(dark ? "dark" : "light", false);

  const b = Utils.getStorage(NP_KEYS.balance, null);
  appState.balance = typeof b === "number" ? b : NUSAPAY_DATA.initialBalance;

  const u = Utils.getStorage(NP_KEYS.user, null);
  appState.user = u ? { ...NUSAPAY_DATA.defaultUser, ...u } : { ...NUSAPAY_DATA.defaultUser };

  const t = Utils.getStorage(NP_KEYS.tx, null);
  if (Array.isArray(t)) appState.transactions = t;
  else {
    appState.transactions = [...NUSAPAY_DATA.initialTransactions];
    Utils.setStorage(NP_KEYS.tx, appState.transactions);
  }

  const seedBills = {};
  Object.entries(NUSAPAY_DATA.bills).forEach(([cat, cfg]) => {
    cfg.records.forEach((r) => { if (r.status === "paid") seedBills[`${cat}:${r.id}`] = true; });
  });
  appState.paidBills = { ...seedBills, ...Utils.getStorage(NP_KEYS.paidBills, {}) };

  const seedInst = {};
  NUSAPAY_DATA.students.forEach((s) => s.installments.forEach((i) => { if (i.status === "paid") seedInst[i.id] = true; }));
  appState.paidInst = { ...seedInst, ...Utils.getStorage(NP_KEYS.paidInst, {}) };

  const seedCodes = {};
  NUSAPAY_DATA.tuitionCodes.forEach((c) => { if (c.status === "paid") seedCodes[c.code] = true; });
  appState.paidCodes = { ...seedCodes, ...Utils.getStorage(NP_KEYS.paidCodes, {}) };
}

function persist() {
  Utils.setStorage(NP_KEYS.balance, appState.balance);
  Utils.setStorage(NP_KEYS.user, appState.user);
  Utils.setStorage(NP_KEYS.tx, appState.transactions);
  Utils.setStorage(NP_KEYS.paidBills, appState.paidBills);
  Utils.setStorage(NP_KEYS.paidInst, appState.paidInst);
  Utils.setStorage(NP_KEYS.paidCodes, appState.paidCodes);
}

function setTheme(theme, save = true) {
  const isDark = theme === "dark";
  document.documentElement.classList.toggle("dark", isDark);
  const ico = document.getElementById("npThemeIcon");
  if (ico) ico.className = isDark ? "fa-regular fa-sun text-sm" : "fa-regular fa-moon text-sm";
  if (save) localStorage.setItem(NP_KEYS.theme, theme);
  if (appState.chart) renderDoughnutChart();
}

function go(section, updateHash = true) {
  if (!NP_SECTIONS.includes(section)) section = "home";
  appState.section = section;
  document.querySelectorAll(".np-section").forEach((s) => s.classList.toggle("active", s.id === `sec-${section}`));
  document.querySelectorAll("[data-np-nav]").forEach((b) => b.classList.toggle("active", b.dataset.npNav === section));
  if (updateHash && window.location.hash !== `#${section}`) history.replaceState(null, "", `#${section}`);
  if (section === "home") renderHome();
  if (section === "history") renderHistory();
  if (section === "pulsa") renderPulsa();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function withLoad(msg, ms, fn) {
  document.getElementById("npLoadingText").textContent = msg;
  document.getElementById("npLoading").classList.add("open");
  setTimeout(() => {
    document.getElementById("npLoading").classList.remove("open");
    fn();
  }, ms);
}

function openM(id) { document.getElementById(id)?.classList.add("open"); }
function closeM(id) {
  document.getElementById(id)?.classList.remove("open");
  if (id === "npCheckoutModal") stopQris(true);
}

function showErr(inputEl, errEl, msg) {
  if (msg) {
    inputEl?.classList.add("invalid");
    if (errEl) { errEl.querySelector("span").textContent = msg; errEl.classList.add("show"); }
  } else {
    inputEl?.classList.remove("invalid");
    errEl?.classList.remove("show");
  }
}

function renderBalance() {
  const fmt = Utils.formatRupiah(appState.balance);
  document.getElementById("npTopBalance").textContent = fmt;
  document.getElementById("npDashBalance").textContent = appState.showBalance ? fmt : "Rp •••••••";
  document.getElementById("npToggleBalIcon").className = appState.showBalance ? "fa-regular fa-eye text-xs" : "fa-regular fa-eye-slash text-xs";
}

function renderUser() {
  const name = appState.user.name || "Akhmad Akbar";
  document.getElementById("npGreetName").textContent = name;
  document.getElementById("npProfileLabel").textContent = name.split(" ")[0];
}

function catIcon(cat) {
  const map = {
    PLN: { i: "fa-bolt", cls: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300" },
    PDAM: { i: "fa-droplet", cls: "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300" },
    Internet: { i: "fa-wifi", cls: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300" },
    Seminar: { i: "fa-ticket", cls: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" },
    SPP: { i: "fa-graduation-cap", cls: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300" },
    "Pulsa & Data": { i: "fa-mobile-screen-button", cls: "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300" },
  };
  return map[cat] || { i: "fa-receipt", cls: "bg-slate-100 text-slate-600" };
}

/* SECTION 1: BERANDA */
function renderHome() {
  renderBalance();
  renderUser();
  const now = new Date();
  const monthly = appState.transactions
    .filter((t) => { const d = new Date(t.date); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); })
    .reduce((s, t) => s + (Number(t.total) || 0), 0);

  document.getElementById("npStatTx").textContent = String(appState.transactions.length);
  document.getElementById("npStatSpend").textContent = Utils.formatRupiah(monthly);
  document.getElementById("npStatMonth").textContent = now.toLocaleDateString("id-ID", { month: "long", year: "numeric" });

  const list = document.getElementById("npRecentList");
  const recent = appState.transactions.slice(0, 5);
  if (recent.length === 0) {
    list.innerHTML = `<div class="p-8 text-center text-xs text-muted">Belum ada transaksi.</div>`;
    return;
  }
  list.innerHTML = recent.map((tx) => {
    const ic = catIcon(tx.category);
    return `
      <div class="flex items-center justify-between gap-3 px-5 py-3 hover:bg-[var(--bg-subtle)] transition">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-9 h-9 rounded-xl grid place-items-center flex-shrink-0 ${ic.cls}"><i class="fa-solid ${ic.i} text-sm"></i></div>
          <div class="min-w-0">
            <p class="text-[13px] font-bold truncate">${Utils.escapeHtml(tx.title)}</p>
            <p class="text-[11px] text-muted truncate">${Utils.escapeHtml(tx.customerName)} • ${Utils.formatDateShort(tx.date)}</p>
          </div>
        </div>
        <div class="flex items-center gap-2 flex-shrink-0">
          <span class="text-[13px] font-bold tabular">${Utils.formatRupiah(tx.total)}</span>
          <button type="button" class="np-btn-ghost p-1.5 rounded-lg text-muted hover:text-[var(--primary)]" data-np-receipt="${Utils.escapeHtml(tx.id)}" aria-label="Lihat struk"><i class="fa-regular fa-file-lines text-sm"></i></button>
        </div>
      </div>`;
  }).join("");
}

/* SECTION 2: BAYAR TAGIHAN */
function selectBillCat(cat) {
  if (!NUSAPAY_DATA.bills[cat]) return;
  appState.billCat = cat;
  const cfg = NUSAPAY_DATA.bills[cat];
  document.querySelectorAll("[data-np-bill-tab]").forEach((b) => {
    const a = b.dataset.npBillTab === cat;
    b.classList.toggle("selected", a);
    b.setAttribute("aria-selected", String(a));
  });
  document.getElementById("npBillLabel").textContent = cfg.inputLabel;
  const inp = document.getElementById("npBillInput");
  inp.value = "";
  inp.placeholder = cfg.inputPlaceholder;
  inp.inputMode = cat === "seminar" ? "text" : "numeric";
  showErr(inp, document.getElementById("npBillErr"), "");

  document.getElementById("npBillChips").innerHTML = cfg.records.map((r) => {
    const paid = Boolean(appState.paidBills[`${cat}:${r.id}`]);
    return `<button type="button" class="np-chip" data-fill-bill="${Utils.escapeHtml(r.id)}">${Utils.escapeHtml(r.id)} <span class="np-badge ${paid ? "np-badge-ok" : r.penalty > 0 ? "np-badge-err" : "np-badge-warn"} !text-[9px] !py-0 !px-1.5">${paid ? "Lunas" : r.penalty > 0 ? "Denda" : "Aktif"}</span></button>`;
  }).join("");

  document.getElementById("npBillResult").innerHTML = "";
}

function searchBill(e) {
  if (e) e.preventDefault();
  const inp = document.getElementById("npBillInput");
  const err = document.getElementById("npBillErr");
  const cat = appState.billCat;
  const cfg = NUSAPAY_DATA.bills[cat];
  const v = Utils.validateBillNumber(inp.value, cat);
  if (!v.valid) { showErr(inp, err, v.message); Utils.toast(v.message, "error"); return; }
  showErr(inp, err, "");

  withLoad(`Memeriksa tagihan ${cfg.shortLabel}...`, 900, () => {
    const rec = cfg.records.find((r) => r.id.toUpperCase() === v.value.toUpperCase());
    if (!rec) {
      document.getElementById("npBillResult").innerHTML = `<div class="np-card p-6 text-center"><p class="font-bold text-sm text-[var(--err-ink)]">Nomor Tidak Ditemukan</p><p class="text-xs text-muted mt-1">Gunakan salah satu contoh nomor uji di atas.</p></div>`;
      Utils.toast("Nomor pelanggan tidak terdaftar.", "warning");
      return;
    }
    renderBillCard(cat, cfg, rec);
    Utils.toast(`Tagihan ${rec.name} ditemukan.`, "success", 2200);
  });
}

function renderBillCard(cat, cfg, rec) {
  const paid = Boolean(appState.paidBills[`${cat}:${rec.id}`]);
  const total = rec.amount + rec.penalty + cfg.adminFee;
  document.getElementById("npBillResult").innerHTML = `
    <div class="np-card p-5 sm:p-6 space-y-4">
      <div class="flex flex-wrap justify-between gap-2 pb-3.5 border-b border-line">
        <div>
          <span class="np-badge ${paid ? "np-badge-ok" : "np-badge-warn"} mb-1.5">${paid ? "Sudah Lunas" : "Belum Lunas"}</span>
          <h3 class="text-lg font-bold">${Utils.escapeHtml(rec.name)}</h3>
          <p class="text-xs text-muted font-mono">${Utils.escapeHtml(cfg.label)} • ${Utils.escapeHtml(rec.id)}</p>
        </div>
        <div class="text-right">
          <p class="text-[11px] text-muted">Total Bayar</p>
          <p class="text-2xl font-bold text-[var(--primary)] tabular">${Utils.formatRupiah(total)}</p>
        </div>
      </div>
      <div class="text-xs space-y-1.5 text-sub">
        <p><strong>Layanan:</strong> ${Utils.escapeHtml(rec.detail)}</p>
        <p><strong>Periode:</strong> ${Utils.escapeHtml(rec.period)}</p>
        <p><strong>Info:</strong> ${Utils.escapeHtml(rec.note)}</p>
      </div>
      <div class="p-3.5 rounded-xl bg-subtle border border-line text-xs space-y-1.5">
        <div class="flex justify-between"><span>Tagihan Pokok</span><strong>${Utils.formatRupiah(rec.amount)}</strong></div>
        <div class="flex justify-between"><span>Denda</span><strong class="${rec.penalty > 0 ? "text-[var(--err-ink)]" : ""}">${Utils.formatRupiah(rec.penalty)}</strong></div>
        <div class="flex justify-between"><span>Biaya Admin</span><strong>${Utils.formatRupiah(cfg.adminFee)}</strong></div>
      </div>
      ${paid
        ? `<button type="button" class="np-btn np-btn-outline w-full" disabled>Sudah Lunas (Tidak Dapat Dibayar Ulang)</button>`
        : `<button id="npPayBillBtn" type="button" class="np-btn np-btn-accent w-full !py-3">Pilih Metode Pembayaran</button>`}
    </div>`;

  document.getElementById("npPayBillBtn")?.addEventListener("click", () => {
    if (appState.paidBills[`${cat}:${rec.id}`]) return Utils.toast("Tagihan sudah lunas!", "warning");
    openCheckout({
      category: cfg.shortLabel,
      title: `Tagihan ${cfg.label}`,
      customerName: rec.name,
      customerNumber: rec.id,
      detail: `${rec.detail} • ${rec.period}`,
      amount: rec.amount, penalty: rec.penalty, adminFee: cfg.adminFee, total,
      onDone: () => { appState.paidBills[`${cat}:${rec.id}`] = true; renderBillCard(cat, cfg, rec); },
    });
  });
}

/* SECTION 3: BIAYA KULIAH / SPP */
function initSppChips() {
  document.getElementById("npNimChips").innerHTML = NUSAPAY_DATA.students.map((s) =>
    `<button type="button" class="np-chip" data-fill-nim="${s.nim}">${s.nim}${s.nim === "231011402740" ? ' <span class="np-badge np-badge-info !text-[9px] !py-0 !px-1.5">Utama</span>' : ""}</button>`
  ).join("");
  document.getElementById("npCodeChips").innerHTML = NUSAPAY_DATA.tuitionCodes.map((c) => {
    const paid = Boolean(appState.paidCodes[c.code]);
    return `<button type="button" class="np-chip" data-fill-code="${c.code}">${c.code} <span class="np-badge ${paid ? "np-badge-ok" : "np-badge-warn"} !text-[9px] !py-0 !px-1.5">${paid ? "Lunas" : "Belum Lunas"}</span></button>`;
  }).join("");
}

function setSppMode(mode) {
  appState.sppMode = mode;
  document.querySelectorAll("[data-np-spp-mode]").forEach((b) => {
    const a = b.dataset.npSppMode === mode;
    b.classList.toggle("active", a);
    b.setAttribute("aria-selected", String(a));
  });
  document.getElementById("npSppNimPane").classList.toggle("hidden", mode !== "nim");
  document.getElementById("npSppCodePane").classList.toggle("hidden", mode !== "code");
}

function searchNim(e) {
  if (e) e.preventDefault();
  const inp = document.getElementById("npNimInput");
  const err = document.getElementById("npNimErr");
  const v = Utils.validateNIM(inp.value);
  if (!v.valid) { showErr(inp, err, v.message); Utils.toast(v.message, "error"); return; }
  showErr(inp, err, "");

  withLoad("Mencari data mahasiswa...", 900, () => {
    const s = NUSAPAY_DATA.students.find((x) => x.nim === v.value);
    if (!s) {
      document.getElementById("npNimResult").innerHTML = `<div class="np-card p-6 text-center"><p class="font-bold text-sm text-[var(--err-ink)]">NIM Tidak Terdaftar</p><p class="text-xs text-muted mt-1">Coba gunakan <strong>231011402740</strong>.</p></div>`;
      Utils.toast("NIM tidak ditemukan.", "warning");
      return;
    }
    appState.currentStudent = s;
    appState.selectedInst.clear();
    renderSppTable(s);
    Utils.toast(`Data ${s.name} dimuat.`, "success", 2200);
  });
}

function renderSppTable(s) {
  const unpaidCount = s.installments.filter((i) => !appState.paidInst[i.id]).length;
  const rows = s.installments.map((inst, idx) => {
    const paid = Boolean(appState.paidInst[inst.id]);
    const chk = !paid && appState.selectedInst.has(inst.id);
    return `<tr class="${paid ? "opacity-70" : ""}">
      <td class="text-xs text-muted">${idx + 1}</td>
      <td><p class="font-bold text-[13px]">${Utils.escapeHtml(inst.description)}</p><p class="text-[11px] font-mono text-muted">${inst.id}</p></td>
      <td class="font-bold whitespace-nowrap tabular">${Utils.formatRupiah(inst.amount)}</td>
      <td><span class="np-badge ${paid ? "np-badge-ok" : "np-badge-warn"}">${paid ? "Lunas" : "Belum Lunas"}</span></td>
      <td class="text-center"><input type="checkbox" class="w-4 h-4 accent-blue-600" data-np-cb="${inst.id}" ${paid ? "disabled" : ""} ${chk ? "checked" : ""} aria-label="Pilih ${Utils.escapeHtml(inst.description)}" /></td>
    </tr>`;
  }).join("");

  document.getElementById("npNimResult").innerHTML = `
    <div class="np-card overflow-hidden">
      <div class="p-5 bg-subtle border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p class="text-xs font-bold text-[var(--primary)]">${Utils.escapeHtml(s.semester)}</p>
          <h3 class="text-lg font-bold">${Utils.escapeHtml(s.name)}</h3>
          <p class="text-xs text-muted font-mono">${s.nim} • ${Utils.escapeHtml(s.major)} • ${Utils.escapeHtml(s.classType)}</p>
        </div>
        <button id="npSelectAllBtn" type="button" class="np-btn np-btn-soft !py-2 text-xs w-fit" ${unpaidCount === 0 ? "disabled" : ""}>Pilih Semua Belum Lunas (${unpaidCount})</button>
      </div>
      <div class="np-table-wrap">
        <table class="np-table">
          <thead><tr><th>No</th><th>Deskripsi</th><th>Jumlah</th><th>Status</th><th class="text-center">Pilih</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="p-4 border-t border-line bg-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p class="text-xs text-muted"><strong id="npSppCnt">0</strong> cicilan dipilih (+ admin Rp3.000)</p>
          <p id="npSppTotal" class="text-xl font-bold text-[var(--primary)]">Rp0</p>
        </div>
        <button id="npPaySppBtn" type="button" class="np-btn np-btn-accent sm:px-6">Bayar Terpilih</button>
      </div>
    </div>`;

  document.querySelectorAll("[data-np-cb]").forEach((cb) => cb.addEventListener("change", () => {
    const id = cb.dataset.npCb;
    if (appState.paidInst[id]) { cb.checked = false; return; }
    if (cb.checked) appState.selectedInst.add(id); else appState.selectedInst.delete(id);
    updateSppSum(s);
  }));
  document.getElementById("npSelectAllBtn")?.addEventListener("click", () => {
    s.installments.forEach((i) => { if (!appState.paidInst[i.id]) appState.selectedInst.add(i.id); });
    renderSppTable(s);
  });
  document.getElementById("npPaySppBtn")?.addEventListener("click", () => {
    const items = s.installments.filter((i) => appState.selectedInst.has(i.id) && !appState.paidInst[i.id]);
    if (items.length === 0) return Utils.toast("Centang minimal 1 cicilan belum lunas.", "error");
    const sub = items.reduce((sum, i) => sum + i.amount, 0);
    openCheckout({
      category: "SPP", title: `Cicilan Kuliah (${items.length} item)`,
      customerName: s.name, customerNumber: s.nim,
      detail: `${s.semester} • ${items.map((i) => i.description).join(", ")}`,
      amount: sub, penalty: 0, adminFee: s.adminFee, total: sub + s.adminFee,
      onDone: () => { items.forEach((i) => { appState.paidInst[i.id] = true; }); appState.selectedInst.clear(); renderSppTable(s); },
    });
  });
  updateSppSum(s);
}

function updateSppSum(s) {
  const items = s.installments.filter((i) => appState.selectedInst.has(i.id) && !appState.paidInst[i.id]);
  const sub = items.reduce((a, b) => a + b.amount, 0);
  document.getElementById("npSppCnt").textContent = String(items.length);
  document.getElementById("npSppTotal").textContent = Utils.formatRupiah(items.length ? sub + s.adminFee : 0);
}

function searchCode(e) {
  if (e) e.preventDefault();
  const inp = document.getElementById("npCodeInput");
  const err = document.getElementById("npCodeErr");
  const v = Utils.validateTuitionCode(inp.value);
  if (!v.valid) { showErr(inp, err, v.message); Utils.toast(v.message, "error"); return; }
  showErr(inp, err, "");

  withLoad("Memverifikasi kode tagihan...", 900, () => {
    const rec = NUSAPAY_DATA.tuitionCodes.find((c) => c.code === v.value);
    if (!rec) {
      document.getElementById("npCodeResult").innerHTML = `<div class="np-card p-6 text-center"><p class="font-bold text-sm text-[var(--err-ink)]">Kode Tagihan Tidak Ditemukan</p><p class="text-xs text-muted mt-1">Coba gunakan <strong>986248962486438</strong>.</p></div>`;
      Utils.toast("Kode tagihan tidak ditemukan.", "warning");
      return;
    }
    renderCodeCard(rec);
  });
}

function renderCodeCard(rec) {
  const paid = Boolean(appState.paidCodes[rec.code]);
  const total = rec.amount + rec.penalty + rec.adminFee;
  document.getElementById("npCodeResult").innerHTML = `
    <div class="np-card p-5 space-y-4">
      <div class="flex flex-wrap justify-between gap-2 pb-3 border-b border-line">
        <div>
          <span class="np-badge ${paid ? "np-badge-ok" : "np-badge-warn"} mb-1.5">${paid ? "Lunas" : "Belum Lunas"}</span>
          <h3 class="text-lg font-bold">${Utils.escapeHtml(rec.title)} | ${Utils.escapeHtml(rec.semester)} | ${paid ? "Lunas" : "Belum Lunas"}</h3>
          <p class="text-xs font-mono text-muted">${rec.code} • ${Utils.escapeHtml(rec.studentName)} (${rec.nim})</p>
        </div>
        <p class="text-xl font-bold text-[var(--primary)] tabular">${Utils.formatRupiah(total)}</p>
      </div>
      <div class="text-xs text-sub space-y-1">
        <p>Program Studi: <strong>${Utils.escapeHtml(rec.major)}</strong> • Jatuh Tempo: <strong>${Utils.escapeHtml(rec.dueDate)}</strong></p>
        <p>Pokok ${Utils.formatRupiah(rec.amount)} • Denda ${Utils.formatRupiah(rec.penalty)} • Admin ${Utils.formatRupiah(rec.adminFee)}</p>
      </div>
      ${paid
        ? `<button type="button" class="np-btn np-btn-outline w-full" disabled>Sudah Lunas</button>`
        : `<button id="npPayCodeBtn" type="button" class="np-btn np-btn-accent w-full !py-2.5">Bayar Kode Tagihan</button>`}
    </div>`;

  document.getElementById("npPayCodeBtn")?.addEventListener("click", () => {
    if (appState.paidCodes[rec.code]) return;
    openCheckout({
      category: "SPP", title: `${rec.title} (${rec.semester})`,
      customerName: rec.studentName, customerNumber: rec.code,
      detail: `NIM ${rec.nim} • ${rec.major}`,
      amount: rec.amount, penalty: rec.penalty, adminFee: rec.adminFee, total,
      onDone: () => { appState.paidCodes[rec.code] = true; initSppChips(); renderCodeCard(rec); },
    });
  });
}

/* SECTION 4: PULSA & DATA */
function renderPulsa() {
  document.getElementById("npPhoneChips").innerHTML = NUSAPAY_DATA.providers.map((p) =>
    `<button type="button" class="np-chip" data-fill-hp="${p.sampleNumber}">${p.name.split(" ")[0]}</button>`
  ).join("");

  document.getElementById("npProviderGrid").innerHTML = NUSAPAY_DATA.providers.map((p) => {
    const sel = p.id === appState.providerId;
    return `<button type="button" class="np-option ${sel ? "selected" : ""}" data-np-prov="${p.id}">
      <div class="flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-full" style="background:${p.color}"></span><span class="font-bold text-xs">${Utils.escapeHtml(p.name)}</span></div>
      <p class="text-[10.5px] text-muted mt-0.5 truncate">${Utils.escapeHtml(p.tagline)}</p>
    </button>`;
  }).join("");

  const prov = NUSAPAY_DATA.providers.find((p) => p.id === appState.providerId) || NUSAPAY_DATA.providers[0];
  document.getElementById("npActiveProvLabel").textContent = prov.name;

  document.getElementById("npNominalGrid").innerHTML = NUSAPAY_DATA.pulsaNominals.map((n) => {
    const sel = !appState.customPulsa && appState.nominal === n.value;
    return `<button type="button" class="np-option ${sel ? "selected" : ""}" data-np-nom="${n.value}" data-np-price="${n.price}">
      <p class="font-bold text-sm tabular">${n.label}</p>
      <p class="text-[11px] text-[var(--primary)] font-semibold">${Utils.formatRupiah(n.price)}</p>
    </button>`;
  }).join("");

  if (!prov.packages.some((k) => k.id === appState.packageId)) appState.packageId = prov.packages[0]?.id;
  document.getElementById("npPackageGrid").innerHTML = prov.packages.map((k) => {
    const sel = appState.packageId === k.id;
    return `<button type="button" class="np-option ${sel ? "selected" : ""}" data-np-pkg="${k.id}">
      <span class="np-badge np-badge-info !text-[10px]">${Utils.escapeHtml(k.validity)}</span>
      <p class="font-bold text-sm mt-1.5">${Utils.escapeHtml(k.name)}</p>
      <p class="text-xs text-muted">${Utils.escapeHtml(k.quota)}</p>
      <p class="text-sm font-bold text-[var(--primary)] mt-1.5 tabular">${Utils.formatRupiah(k.price)}</p>
    </button>`;
  }).join("");

  updatePulsaBar();
}

function onPhoneInput() {
  const inp = document.getElementById("npPhoneInput");
  const clean = inp.value.replace(/\D/g, "").slice(0, 13);
  inp.value = clean;
  appState.phone = clean;
  document.getElementById("npPhoneLen").textContent = `${clean.length}/13`;
  const badge = document.getElementById("npProviderBadge");
  const err = document.getElementById("npPhoneErr");

  if (!clean) { badge.className = "hidden"; showErr(inp, err, ""); updatePulsaBar(); return; }
  if (!clean.startsWith("08")) { badge.className = "hidden"; showErr(inp, err, "Nomor HP harus diawali '08'."); updatePulsaBar(); return; }
  if (clean.length >= 4) {
    const p = Utils.detectProvider(clean);
    if (p) {
      appState.providerId = p.id;
      badge.className = "np-badge np-badge-ok";
      badge.textContent = p.name;
      showErr(inp, err, clean.length < 10 ? "Lanjutkan hingga 10–13 digit." : "");
      renderPulsa();
      return;
    }
    badge.className = "np-badge np-badge-err";
    badge.textContent = "Prefix tak dikenal";
    showErr(inp, err, `Prefix '${clean.slice(0, 4)}' tidak dikenali.`);
  }
  updatePulsaBar();
}

function updatePulsaBar() {
  const prov = NUSAPAY_DATA.providers.find((p) => p.id === appState.providerId) || NUSAPAY_DATA.providers[0];
  document.getElementById("npOrderProv").textContent = prov.name;
  document.getElementById("npOrderPhone").textContent = appState.phone || "-";
  if (appState.pulsaTab === "pulsa") {
    document.getElementById("npOrderItem").textContent = `Pulsa ${Utils.formatRupiah(appState.nominal)}`;
    document.getElementById("npOrderTotal").innerHTML = `${Utils.formatRupiah(appState.nominalPrice)} <span class="text-xs font-semibold text-emerald-600 dark:text-emerald-400">• Admin Gratis</span>`;
  } else {
    const pkg = prov.packages.find((k) => k.id === appState.packageId) || prov.packages[0];
    document.getElementById("npOrderItem").textContent = pkg.name;
    document.getElementById("npOrderTotal").innerHTML = `${Utils.formatRupiah(pkg.price)} <span class="text-xs font-semibold text-emerald-600 dark:text-emerald-400">• Admin Gratis</span>`;
  }
}

/* CHECKOUT & 3 METODE BAYAR */
function openCheckout(order) {
  appState.pendingOrder = order;
  appState.payMethod = null;
  stopQris(true);
  document.getElementById("npCoCat").textContent = order.category;
  document.getElementById("npCoTitle").textContent = order.title;
  document.getElementById("npCoSub").textContent = `${order.customerName} • ${order.customerNumber}`;
  document.getElementById("npCheckoutTotal").textContent = Utils.formatRupiah(order.total);
  document.getElementById("npCoBreakdown").innerHTML = `
    <div class="flex justify-between"><span>Nominal Pokok</span><strong>${Utils.formatRupiah(order.amount)}</strong></div>
    ${order.penalty > 0 ? `<div class="flex justify-between text-[var(--err-ink)]"><span>Denda</span><strong>${Utils.formatRupiah(order.penalty)}</strong></div>` : ""}
    <div class="flex justify-between"><span>Biaya Admin</span><strong>${order.adminFee > 0 ? Utils.formatRupiah(order.adminFee) : "Gratis"}</strong></div>`;
  document.querySelectorAll("[data-np-method]").forEach((b) => b.classList.remove("selected"));
  document.getElementById("npMethodErr").classList.remove("show");
  document.getElementById("npMethodDetail").innerHTML = "";
  document.getElementById("npCoBal").textContent = Utils.formatRupiah(appState.balance);
  document.getElementById("npCoBalWarn").classList.toggle("hidden", appState.balance >= order.total);
  openM("npCheckoutModal");
}

function selectPayMethod(method) {
  appState.payMethod = method;
  document.getElementById("npMethodErr").classList.remove("show");
  document.querySelectorAll("[data-np-method]").forEach((b) => b.classList.toggle("selected", b.dataset.npMethod === method));
  stopQris(true);
  const box = document.getElementById("npMethodDetail");

  if (method === "va") renderVA(box);
  else if (method === "qris") renderQRIS(box);
  else renderTeller(box);
}

function renderVA(box) {
  const bank = NUSAPAY_DATA.vaBanks.find((b) => b.id === appState.vaBankId) || NUSAPAY_DATA.vaBanks[0];
  appState.genVA = Utils.generateVA(bank.prefix);
  box.innerHTML = `
    <div class="p-4 rounded-xl bg-subtle border border-line space-y-3">
      <div class="grid grid-cols-4 gap-1.5">${NUSAPAY_DATA.vaBanks.map((b) => `<button type="button" class="np-btn !py-1.5 !px-2 text-xs ${b.id === bank.id ? "np-btn-primary" : "np-btn-outline"}" data-np-bank="${b.id}">${b.short}</button>`).join("")}</div>
      <div class="p-3 rounded-lg border border-line flex items-center justify-between gap-2" style="background:var(--bg-card)">
        <div><p class="text-[10px] uppercase font-bold text-muted">${bank.name}</p><p class="font-mono font-bold text-base">${Utils.groupDigits(appState.genVA)}</p></div>
        <button id="npCopyVa" type="button" class="np-btn np-btn-soft !py-1.5 !px-3 text-xs">Salin</button>
      </div>
      <ol class="list-decimal list-inside text-xs text-sub space-y-1">${bank.instructions.map((l) => `<li>${Utils.escapeHtml(l)}</li>`).join("")}</ol>
    </div>`;
  box.querySelectorAll("[data-np-bank]").forEach((b) => b.addEventListener("click", () => { appState.vaBankId = b.dataset.npBank; renderVA(box); }));
  document.getElementById("npCopyVa")?.addEventListener("click", () => Utils.copyText(appState.genVA, "Nomor VA disalin!"));
}

function renderQRIS(box) {
  appState.qrisSec = 300;
  box.innerHTML = `
    <div class="p-4 rounded-xl bg-subtle border border-line text-center space-y-2.5">
      <div class="flex justify-center gap-2"><span class="np-badge np-badge-info">QRIS Simulasi</span><span id="npQrisClock" class="np-badge np-badge-warn font-mono">05:00</span></div>
      <div id="npQrCanvas" class="np-qr-box mx-auto"></div>
      <p class="text-[11px] text-muted">Selesaikan scan sebelum timer 5 menit berakhir.</p>
    </div>`;
  const target = document.getElementById("npQrCanvas");
  if (typeof QRCode !== "undefined") {
    new QRCode(target, { text: `NUSAPAY|${appState.pendingOrder?.customerNumber}|${appState.pendingOrder?.total}`, width: 156, height: 156 });
  }
  stopQris(false);
  appState.qrisTimer = setInterval(() => {
    appState.qrisSec -= 1;
    const el = document.getElementById("npQrisClock");
    if (appState.qrisSec <= 0) {
      stopQris(false);
      if (el) { el.className = "np-badge np-badge-err font-mono"; el.textContent = "Expired"; }
      return Utils.toast("Timer QRIS habis, pilih ulang QRIS.", "warning");
    }
    if (el) el.textContent = `${String(Math.floor(appState.qrisSec / 60)).padStart(2, "0")}:${String(appState.qrisSec % 60).padStart(2, "0")}`;
  }, 1000);
}

function stopQris(reset) {
  if (appState.qrisTimer) { clearInterval(appState.qrisTimer); appState.qrisTimer = null; }
  if (reset) appState.qrisSec = 300;
}

function renderTeller(box) {
  appState.genTeller = Utils.generateTellerCode();
  box.innerHTML = `
    <div class="p-4 rounded-xl bg-subtle border border-line space-y-3">
      <div class="p-3 rounded-lg border border-line flex items-center justify-between gap-2" style="background:var(--bg-card)">
        <div><p class="text-[10px] uppercase font-bold text-muted">Kode Pembayaran Kasir</p><p class="font-mono font-bold text-base">${appState.genTeller}</p></div>
        <button id="npCopyTel" type="button" class="np-btn np-btn-soft !py-1.5 !px-3 text-xs">Salin</button>
      </div>
      <div class="space-y-1.5">${NUSAPAY_DATA.tellerLocations.map((l) => `<div class="p-2.5 rounded-lg border border-line text-xs" style="background:var(--bg-card)"><strong>${Utils.escapeHtml(l.name)}</strong><p class="text-muted">${Utils.escapeHtml(l.address)} • ${Utils.escapeHtml(l.hours)}</p></div>`).join("")}</div>
    </div>`;
  document.getElementById("npCopyTel")?.addEventListener("click", () => Utils.copyText(appState.genTeller, "Kode teller disalin!"));
}

function confirmPayment() {
  const o = appState.pendingOrder;
  if (!o) return;
  if (!appState.payMethod) {
    document.getElementById("npMethodErr").classList.add("show");
    return Utils.toast("Pilih metode pembayaran dulu!", "error");
  }
  if (appState.payMethod === "qris" && appState.qrisSec <= 0) return Utils.toast("QRIS kedaluwarsa!", "error");
  if (appState.balance < o.total) return Utils.toast("Saldo tidak cukup. Silakan Top Up.", "error");

  const bank = NUSAPAY_DATA.vaBanks.find((b) => b.id === appState.vaBankId);
  const methodLabel = appState.payMethod === "va" ? `Virtual Account (${bank.short})` : appState.payMethod === "qris" ? "QRIS" : `Teller (${appState.genTeller})`;

  closeM("npCheckoutModal");
  withLoad("Memproses pembayaran...", 1150, () => {
    const tx = {
      id: Utils.generateTxId(), date: new Date().toISOString(),
      category: o.category, title: o.title, customerName: o.customerName, customerNumber: o.customerNumber,
      detail: o.detail, method: methodLabel, amount: o.amount, penalty: o.penalty, adminFee: o.adminFee,
      total: o.total, status: "Berhasil",
    };
    appState.balance -= o.total;
    appState.transactions.unshift(tx);
    if (typeof o.onDone === "function") o.onDone();
    persist();
    renderBalance();
    renderHome();
    if (appState.section === "history") renderHistory();
    appState.pendingOrder = null;
    showReceipt(tx);
    Utils.toast("Pembayaran berhasil!", "success");
  });
}

function showReceipt(tx) {
  appState.receiptTx = tx;
  document.getElementById("npReceiptBody").innerHTML = `
    <div class="flex justify-between"><span class="text-muted">ID Transaksi</span><strong class="font-mono">${Utils.escapeHtml(tx.id)}</strong></div>
    <div class="flex justify-between"><span class="text-muted">Tanggal</span><span>${Utils.formatDateTime(tx.date)}</span></div>
    <div class="flex justify-between"><span class="text-muted">Layanan</span><strong>${Utils.escapeHtml(tx.title)}</strong></div>
    <div class="flex justify-between"><span class="text-muted">Nama / Item</span><span>${Utils.escapeHtml(tx.customerName)}</span></div>
    <div class="flex justify-between"><span class="text-muted">No. / Kode</span><strong class="font-mono">${Utils.escapeHtml(tx.customerNumber)}</strong></div>
    <div class="flex justify-between"><span class="text-muted">Metode</span><span>${Utils.escapeHtml(tx.method)}</span></div>
    <div class="np-divider"></div>
    <div class="flex justify-between"><span class="text-muted">Nominal</span><span>${Utils.formatRupiah(tx.amount)}</span></div>
    ${tx.penalty > 0 ? `<div class="flex justify-between text-[var(--err-ink)]"><span>Denda</span><span>${Utils.formatRupiah(tx.penalty)}</span></div>` : ""}
    <div class="flex justify-between"><span class="text-muted">Admin</span><span>${tx.adminFee > 0 ? Utils.formatRupiah(tx.adminFee) : "Gratis"}</span></div>
    <div class="flex justify-between items-center p-3 rounded-xl bg-[var(--primary-light)] mt-2"><strong class="text-sm">Total Akhir</strong><strong class="text-lg text-[var(--primary)] tabular">${Utils.formatRupiah(tx.total)}</strong></div>`;
  openM("npReceiptModal");
}

/* SECTION 5: RIWAYAT + DOUGHNUT CHART */
function renderHistory() {
  const q = document.getElementById("npHistSearch").value.trim().toLowerCase();
  const cat = document.getElementById("npHistCat").value;
  const st = document.getElementById("npHistStatus").value;
  const list = appState.transactions.filter((t) => {
    const okC = cat === "all" || t.category === cat;
    const okS = st === "all" || t.status === st;
    const okQ = !q || `${t.id} ${t.title} ${t.customerName} ${t.customerNumber} ${t.method}`.toLowerCase().includes(q);
    return okC && okS && okQ;
  });

  const sum = appState.transactions.reduce((a, b) => a + (Number(b.total) || 0), 0);
  const byCat = {};
  appState.transactions.forEach((t) => { byCat[t.category] = (byCat[t.category] || 0) + (Number(t.total) || 0); });
  const top = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];

  document.getElementById("npHistCount").textContent = String(appState.transactions.length);
  document.getElementById("npHistSum").textContent = Utils.formatRupiah(sum);
  document.getElementById("npHistTop").textContent = top ? `${top[0]} (${Utils.formatRupiah(top[1])})` : "-";
  document.getElementById("npClearHistBtn").disabled = appState.transactions.length === 0;

  const tbody = document.getElementById("npHistBody");
  const empty = document.getElementById("npHistEmpty");
  if (!list.length) { tbody.innerHTML = ""; empty.classList.remove("hidden"); }
  else {
    empty.classList.add("hidden");
    tbody.innerHTML = list.map((t) => `<tr>
      <td><p class="font-mono font-bold text-xs">${Utils.escapeHtml(t.id)}</p><p class="text-[11px] text-muted">${Utils.formatDateTime(t.date)}</p></td>
      <td><span class="np-badge np-badge-info">${Utils.escapeHtml(t.category)}</span></td>
      <td><p class="font-bold text-xs">${Utils.escapeHtml(t.title)}</p><p class="text-[11px] text-muted">${Utils.escapeHtml(t.customerName)} • ${Utils.escapeHtml(t.customerNumber)}</p></td>
      <td class="text-xs">${Utils.escapeHtml(t.method)}</td>
      <td class="text-right font-bold tabular">${Utils.formatRupiah(t.total)}</td>
      <td><span class="np-badge np-badge-ok">${Utils.escapeHtml(t.status)}</span></td>
      <td class="text-center"><button type="button" class="np-btn np-btn-soft !py-1 !px-2 text-xs" data-np-receipt="${Utils.escapeHtml(t.id)}"><i class="fa-solid fa-receipt"></i></button></td>
    </tr>`).join("");
  }
  renderDoughnutChart();
}

function renderDoughnutChart() {
  const cv = document.getElementById("npDoughnutChart");
  if (!cv || typeof Chart === "undefined") return;
  const dark = document.documentElement.classList.contains("dark");
  const cats = ["PLN", "PDAM", "Internet", "Seminar", "SPP", "Pulsa & Data"];
  const vals = cats.map((c) => appState.transactions.filter((t) => t.category === c).reduce((s, t) => s + (Number(t.total) || 0), 0));
  if (appState.chart) appState.chart.destroy();
  appState.chart = new Chart(cv, {
    type: "doughnut",
    data: {
      labels: cats,
      datasets: [{ data: vals, backgroundColor: ["#f59e0b", "#0ea5e9", "#6366f1", "#10b981", "#1d4ed8", "#f97316"], borderWidth: 2, borderColor: dark ? "#121c2e" : "#ffffff" }],
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: "64%",
      plugins: {
        legend: { position: "bottom", labels: { color: dark ? "#cbd5e1" : "#475569", boxWidth: 10, font: { size: 11 } } },
        tooltip: { callbacks: { label: (ctx) => ` ${ctx.label}: ${Utils.formatRupiah(ctx.raw)}` } },
      },
    },
  });
}

/* SECTION 6: FAQ */
function renderFaq() {
  const el = document.getElementById("npFaqList");
  el.innerHTML = NUSAPAY_DATA.faqs.map((f, i) => `
    <div class="np-faq ${i === 0 ? "open" : ""}">
      <button type="button" class="np-faq-btn" aria-expanded="${i === 0}"><span>${Utils.escapeHtml(f.q)}</span><i class="fa-solid fa-chevron-down"></i></button>
      <div class="np-faq-body"><p>${Utils.escapeHtml(f.a)}</p></div>
    </div>`).join("");
  el.querySelectorAll(".np-faq-btn").forEach((b) => b.addEventListener("click", () => {
    const item = b.closest(".np-faq");
    const open = !item.classList.contains("open");
    item.classList.toggle("open", open);
    b.setAttribute("aria-expanded", String(open));
  }));
}

function openProfile() {
  const body = document.getElementById("npProfileBody");
  if (appState.user.loggedIn) {
    body.innerHTML = `
      <div class="text-center mb-4">
        <div class="w-14 h-14 rounded-full bg-blue-700 text-white font-bold text-lg grid place-items-center mx-auto mb-2">${Utils.escapeHtml(appState.user.name.slice(0, 2).toUpperCase())}</div>
        <h3 class="font-bold text-base">${Utils.escapeHtml(appState.user.name)}</h3>
        <p class="text-xs text-muted">${Utils.escapeHtml(appState.user.email)}</p>
        <span class="np-badge np-badge-ok mt-1.5">Aktif (Demo)</span>
      </div>
      <div class="p-3.5 rounded-xl bg-subtle border border-line text-xs space-y-1.5 mb-4">
        <div class="flex justify-between"><span>NIM</span><strong class="font-mono">${Utils.escapeHtml(appState.user.nim)}</strong></div>
        <div class="flex justify-between"><span>Saldo</span><strong>${Utils.formatRupiah(appState.balance)}</strong></div>
      </div>
      <button id="npLogoutBtn" type="button" class="np-btn np-btn-danger w-full">Keluar</button>`;
    document.getElementById("npLogoutBtn").addEventListener("click", () => {
      appState.user = { ...NUSAPAY_DATA.defaultUser };
      persist(); renderUser(); closeM("npProfileModal"); Utils.toast("Keluar ke mode demo default.", "info");
    });
  } else {
    body.innerHTML = `
      <form id="npLoginForm" class="space-y-3" novalidate>
        <div><label class="np-label" for="npLName">Nama Lengkap</label><input id="npLName" class="np-input" value="Akhmad Akbar" /></div>
        <div><label class="np-label" for="npLEmail">Email</label><input id="npLEmail" type="email" class="np-input" value="akhmad.akbar@student.id" /></div>
        <div><label class="np-label" for="npLNim">NIM</label><input id="npLNim" class="np-input font-mono" value="231011402740" maxlength="12" /></div>
        <p id="npLoginErr" class="np-err"><i class="fa-solid fa-circle-exclamation"></i><span></span></p>
        <button type="submit" class="np-btn np-btn-primary w-full">Masuk Akun Demo</button>
      </form>`;
    document.getElementById("npLoginForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("npLName").value.trim();
      const email = document.getElementById("npLEmail").value.trim();
      const nim = document.getElementById("npLNim").value.trim();
      if (name.length < 3) return showErr(null, document.getElementById("npLoginErr"), "Nama minimal 3 karakter.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showErr(null, document.getElementById("npLoginErr"), "Email tidak valid.");
      appState.user = { loggedIn: true, name, email, nim: nim || "231011402740", phone: appState.user.phone };
      persist(); renderUser(); closeM("npProfileModal"); Utils.toast(`Halo, ${name}!`, "success");
    });
  }
  openM("npProfileModal");
}

function addTopup(amount) {
  const v = Number(amount);
  if (!Number.isFinite(v) || v < 10000) return Utils.toast("Minimal Top Up Rp10.000.", "error");
  appState.balance += v;
  persist(); renderBalance(); closeM("npTopupModal");
  Utils.toast(`Saldo bertambah ${Utils.formatRupiah(v)}!`, "success");
}

function bind() {
  document.addEventListener("click", (e) => {
    const nav = e.target.closest("[data-np-nav]");
    if (nav) { e.preventDefault(); go(nav.dataset.npNav); return; }
    const b = e.target.closest("[data-np-bill]");
    if (b) { go("bills"); selectBillCat(b.dataset.npBill); return; }
    const bt = e.target.closest("[data-np-bill-tab]");
    if (bt) { selectBillCat(bt.dataset.npBillTab); return; }
    const fb = e.target.closest("[data-fill-bill]");
    if (fb) { document.getElementById("npBillInput").value = fb.dataset.fillBill; showErr(document.getElementById("npBillInput"), document.getElementById("npBillErr"), ""); return; }
    const fn = e.target.closest("[data-fill-nim]");
    if (fn) { document.getElementById("npNimInput").value = fn.dataset.fillNim; showErr(document.getElementById("npNimInput"), document.getElementById("npNimErr"), ""); return; }
    const fc = e.target.closest("[data-fill-code]");
    if (fc) { document.getElementById("npCodeInput").value = fc.dataset.fillCode; showErr(document.getElementById("npCodeInput"), document.getElementById("npCodeErr"), ""); return; }
    const fp = e.target.closest("[data-fill-hp]");
    if (fp) { document.getElementById("npPhoneInput").value = fp.dataset.fillHp; onPhoneInput(); return; }
    const pr = e.target.closest("[data-np-prov]");
    if (pr) { appState.providerId = pr.dataset.npProv; renderPulsa(); return; }
    const nom = e.target.closest("[data-np-nom]");
    if (nom) { appState.customPulsa = false; appState.nominal = Number(nom.dataset.npNom); appState.nominalPrice = Number(nom.dataset.npPrice); renderPulsa(); return; }
    const pkg = e.target.closest("[data-np-pkg]");
    if (pkg) { appState.packageId = pkg.dataset.npPkg; renderPulsa(); return; }
    const m = e.target.closest("[data-np-method]");
    if (m) { selectPayMethod(m.dataset.npMethod); return; }
    const r = e.target.closest("[data-np-receipt]");
    if (r) { const tx = appState.transactions.find((x) => x.id === r.dataset.npReceipt); if (tx) showReceipt(tx); return; }
    const tu = e.target.closest("[data-np-topup]");
    if (tu) { addTopup(tu.dataset.npTopup); return; }
    if (e.target.closest("[data-open-topup]")) { openM("npTopupModal"); return; }
    const cl = e.target.closest("[data-np-close]");
    if (cl) { closeM(cl.dataset.npClose); return; }
    const dn = e.target.closest("[data-demo-nim]");
    if (dn) { go("tuition"); setSppMode("nim"); document.getElementById("npNimInput").value = dn.dataset.demoNim; searchNim(); return; }
    const dc = e.target.closest("[data-demo-code]");
    if (dc) { go("tuition"); setSppMode("code"); document.getElementById("npCodeInput").value = dc.dataset.demoCode; searchCode(); return; }
    const db = e.target.closest("[data-demo-bill]");
    if (db) { const [cat, id] = db.dataset.demoBill.split(":"); go("bills"); selectBillCat(cat); document.getElementById("npBillInput").value = id; searchBill(); return; }
  });

  document.querySelectorAll(".np-modal").forEach((m) => {
    if (m.id === "npLoading") return;
    m.addEventListener("click", (e) => { if (e.target === m) closeM(m.id); });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") ["npCheckoutModal", "npReceiptModal", "npTopupModal", "npClearModal", "npProfileModal"].forEach(closeM);
  });

  document.getElementById("npThemeBtn").addEventListener("click", () => {
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "light" : "dark", true);
    Utils.toast(`Mode ${isDark ? "Terang" : "Gelap"} aktif.`, "info", 1600);
  });
  document.getElementById("npProfileBtn").addEventListener("click", openProfile);
  document.getElementById("npToggleBalBtn").addEventListener("click", () => { appState.showBalance = !appState.showBalance; renderBalance(); });

  document.getElementById("npBillForm").addEventListener("submit", searchBill);
  document.getElementById("npNimForm").addEventListener("submit", searchNim);
  document.getElementById("npCodeForm").addEventListener("submit", searchCode);
  document.querySelectorAll("[data-np-spp-mode]").forEach((b) => b.addEventListener("click", () => setSppMode(b.dataset.npSppMode)));
  document.getElementById("npNimInput").addEventListener("input", (e) => { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 12); });
  document.getElementById("npCodeInput").addEventListener("input", (e) => { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 20); });

  document.getElementById("npPhoneInput").addEventListener("input", onPhoneInput);
  document.querySelectorAll("[data-np-ptab]").forEach((b) => b.addEventListener("click", () => {
    appState.pulsaTab = b.dataset.npPtab;
    document.querySelectorAll("[data-np-ptab]").forEach((x) => x.classList.toggle("active", x.dataset.npPtab === appState.pulsaTab));
    document.getElementById("npPulsaPane").classList.toggle("hidden", appState.pulsaTab !== "pulsa");
    document.getElementById("npDataPane").classList.toggle("hidden", appState.pulsaTab !== "data");
    updatePulsaBar();
  }));
  document.getElementById("npApplyCustomBtn").addEventListener("click", () => {
    const val = Number(document.getElementById("npCustomPulsa").value);
    if (!Number.isFinite(val) || val < 5000 || val > 1000000) return Utils.toast("Nominal custom Rp5.000–Rp1.000.000.", "error");
    appState.customPulsa = true; appState.nominal = val; appState.nominalPrice = val + 1500; renderPulsa();
  });
  document.getElementById("npPulsaPayBtn").addEventListener("click", () => {
    const v = Utils.validatePhone(appState.phone);
    if (!v.valid) { showErr(document.getElementById("npPhoneInput"), document.getElementById("npPhoneErr"), v.message); return Utils.toast(v.message, "error"); }
    const prov = Utils.detectProvider(v.value);
    if (!prov) return Utils.toast("Prefix nomor HP tidak dikenali.", "error");
    if (appState.pulsaTab === "pulsa") {
      openCheckout({ category: "Pulsa & Data", title: `Pulsa ${prov.name}`, customerName: `Pulsa ${Utils.formatRupiah(appState.nominal)}`, customerNumber: v.value, detail: `${prov.name} • Reguler`, amount: appState.nominalPrice, penalty: 0, adminFee: 0, total: appState.nominalPrice });
    } else {
      const pkg = prov.packages.find((k) => k.id === appState.packageId) || prov.packages[0];
      openCheckout({ category: "Pulsa & Data", title: `Paket Data ${prov.name}`, customerName: pkg.name, customerNumber: v.value, detail: `${pkg.quota} • ${pkg.validity}`, amount: pkg.price, penalty: 0, adminFee: 0, total: pkg.price });
    }
  });

  document.getElementById("npConfirmPayBtn").addEventListener("click", confirmPayment);
  document.getElementById("npPrintBtn").addEventListener("click", () => window.print());
  document.getElementById("npPdfBtn").addEventListener("click", () => { if (appState.receiptTx) Utils.downloadReceiptPDF(appState.receiptTx); });
  document.getElementById("npCustomTopupForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const inp = document.getElementById("npCustomTopupInput");
    const v = Number(inp.value);
    if (!Number.isFinite(v) || v < 10000) return showErr(inp, document.getElementById("npTopupErr"), "Minimal Rp10.000.");
    showErr(inp, document.getElementById("npTopupErr"), "");
    inp.value = "";
    addTopup(v);
  });
  document.getElementById("npHistSearch").addEventListener("input", renderHistory);
  document.getElementById("npHistCat").addEventListener("change", renderHistory);
  document.getElementById("npHistStatus").addEventListener("change", renderHistory);
  document.getElementById("npClearHistBtn").addEventListener("click", () => {
    if (!appState.transactions.length) return Utils.toast("Riwayat sudah kosong.", "info");
    openM("npClearModal");
  });
  document.getElementById("npConfirmClearBtn").addEventListener("click", () => {
    appState.transactions = []; persist(); closeM("npClearModal"); renderHistory(); renderHome();
    Utils.toast("Semua riwayat berhasil dihapus.", "success");
  });
  document.getElementById("npResetBtn").addEventListener("click", () => {
    Object.values(NP_KEYS).forEach((k) => { if (k !== NP_KEYS.theme) localStorage.removeItem(k); });
    initStore(); selectBillCat(appState.billCat); initSppChips(); renderHome(); renderHistory(); renderPulsa();
    Utils.toast("Data simulasi NusaPay di-reset.", "success");
  });
  window.addEventListener("hashchange", () => { const h = location.hash.replace("#", ""); if (NP_SECTIONS.includes(h)) go(h, false); });
}

document.addEventListener("DOMContentLoaded", () => {
  initStore();
  bind();
  selectBillCat("pln");
  initSppChips();
  renderPulsa();
  renderFaq();
  renderHome();
  const h = location.hash.replace("#", "");
  go(NP_SECTIONS.includes(h) ? h : "home", false);
});
