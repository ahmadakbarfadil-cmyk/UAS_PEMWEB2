/**
 * NusaPay - Kumpulan Helper & Utilitas
 * Formatter, validator regex, generator kode, toast, localStorage & export PDF.
 */

const Utils = {
  formatRupiah(amount) {
    const num = Number(amount) || 0;
    return "Rp" + num.toLocaleString("id-ID");
  },

  formatDateTime(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return (
      d.toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }) + " WIB"
    );
  },

  formatDateShort(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  },

  escapeHtml(text) {
    return String(text ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  generateTxId() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `NP-${y}${m}${d}-${rand}`;
  },

  generateVA(prefix) {
    const rand = Math.floor(1000000000 + Math.random() * 8999999999).toString();
    return `${prefix}${rand.slice(0, 10)}`;
  },

  generateTellerCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let tail = "";
    for (let i = 0; i < 6; i++) {
      tail += chars[Math.floor(Math.random() * chars.length)];
    }
    return `NPK-${Math.floor(1000 + Math.random() * 9000)}-${tail}`;
  },

  groupDigits(code) {
    return String(code).replace(/(\d{4})(?=\d)/g, "$1 ").trim();
  },

  validateBillNumber(value, category) {
    const cleaned = String(value || "").trim();
    if (!cleaned) return { valid: false, message: "Nomor pelanggan / kode wajib diisi." };
    if (category === "seminar") {
      if (!/^[A-Za-z0-9]{6,20}$/.test(cleaned)) {
        return { valid: false, message: "Kode Seminar/Event harus alfanumerik (6–20 karakter)." };
      }
      return { valid: true, value: cleaned.toUpperCase() };
    }
    if (!/^\d{8,12}$/.test(cleaned)) {
      return { valid: false, message: "Nomor pelanggan wajib 8–12 digit angka tanpa spasi." };
    }
    return { valid: true, value: cleaned };
  },

  validateNIM(value) {
    const cleaned = String(value || "").trim();
    if (!cleaned) return { valid: false, message: "NIM wajib diisi." };
    if (!/^\d{12}$/.test(cleaned)) {
      return { valid: false, message: "NIM harus tepat 12 digit angka." };
    }
    return { valid: true, value: cleaned };
  },

  validateTuitionCode(value) {
    const cleaned = String(value || "").trim();
    if (!cleaned) return { valid: false, message: "Kode tagihan wajib diisi." };
    if (!/^\d{8,20}$/.test(cleaned)) {
      return { valid: false, message: "Kode tagihan harus berupa angka (minimal 8 digit)." };
    }
    return { valid: true, value: cleaned };
  },

  validatePhone(value) {
    const cleaned = String(value || "").replace(/\s|-/g, "");
    if (!cleaned) return { valid: false, message: "Nomor HP wajib diisi." };
    if (!/^08\d+$/.test(cleaned)) {
      return { valid: false, message: "Nomor HP wajib diawali '08' dan hanya angka." };
    }
    if (cleaned.length < 10 || cleaned.length > 13) {
      return { valid: false, message: "Panjang nomor HP harus 10–13 digit." };
    }
    return { valid: true, value: cleaned };
  },

  detectProvider(phone) {
    const cleaned = String(phone || "").replace(/\s|-/g, "");
    if (cleaned.length < 4) return null;
    const prefix = cleaned.slice(0, 4);
    return NUSAPAY_DATA.providers.find((p) => p.prefixes.includes(prefix)) || null;
  },

  getStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },

  setStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Abaikan jika storage penuh
    }
  },

  async copyText(text, successMsg = "Berhasil disalin!") {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const el = document.createElement("textarea");
        el.value = text;
        el.style.position = "fixed";
        el.style.opacity = "0";
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
      }
      this.toast(successMsg, "success");
    } catch {
      this.toast("Gagal menyalin. Silakan salin manual.", "error");
    }
  },

  toast(message, type = "info", duration = 3000) {
    const box = document.getElementById("toastHost");
    if (!box) return;
    const icons = {
      success: "fa-circle-check",
      error: "fa-circle-exclamation",
      warning: "fa-triangle-exclamation",
      info: "fa-circle-info",
    };
    const el = document.createElement("div");
    el.className = `np-toast np-toast-${type}`;
    el.setAttribute("role", type === "error" ? "alert" : "status");
    el.innerHTML = `
      <i class="fa-solid ${icons[type] || icons.info} np-toast-ico" aria-hidden="true"></i>
      <span class="np-toast-txt">${this.escapeHtml(message)}</span>
      <button type="button" class="np-toast-x" aria-label="Tutup">&times;</button>
    `;
    const kill = () => {
      el.classList.add("leaving");
      setTimeout(() => el.remove(), 220);
    };
    el.querySelector(".np-toast-x").addEventListener("click", kill);
    box.appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    setTimeout(kill, duration);
  },

  downloadReceiptPDF(tx) {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      this.toast("Library jsPDF belum termuat.", "error");
      return;
    }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a5", orientation: "portrait" });

    // Header Cobalt Blue NusaPay
    doc.setFillColor(29, 78, 216);
    doc.rect(0, 0, 148, 34, "F");
    doc.setFillColor(249, 115, 22);
    doc.rect(0, 34, 148, 2.5, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text("NusaPay", 14, 16);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.text("Bukti Pembayaran Simulasi • UAS Pemrograman Web II", 14, 24);

    doc.setFillColor(219, 234, 254);
    doc.roundedRect(104, 11, 30, 10, 2, 2, "F");
    doc.setTextColor(30, 58, 138);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("BERHASIL", 119, 17.5, { align: "center" });

    let y = 48;
    const row = (label, value, bold = false) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(100, 116, 139);
      doc.text(label, 14, y);
      doc.setTextColor(15, 23, 42);
      doc.setFont("helvetica", bold ? "bold" : "normal");
      const lines = doc.splitTextToSize(String(value), 78);
      doc.text(lines, 134, y, { align: "right" });
      y += Math.max(7.5, lines.length * 5.2 + 2.2);
    };

    row("ID Transaksi", tx.id, true);
    row("Tanggal / Waktu", this.formatDateTime(tx.date));
    row("Kategori", tx.category);
    row("Layanan", tx.title, true);
    row("Pelanggan / Item", tx.customerName);
    row("No. / Kode", tx.customerNumber, true);
    if (tx.detail) row("Keterangan", tx.detail);
    row("Metode Bayar", tx.method);

    y += 2;
    doc.setDrawColor(203, 213, 225);
    doc.setLineDashPattern([1.5, 1.5], 0);
    doc.line(14, y, 134, y);
    doc.setLineDashPattern([], 0);
    y += 8;

    row("Nominal Pokok", this.formatRupiah(tx.amount));
    if (tx.penalty > 0) row("Denda", this.formatRupiah(tx.penalty));
    row("Biaya Admin", tx.adminFee > 0 ? this.formatRupiah(tx.adminFee) : "Gratis");

    y += 2;
    doc.setFillColor(239, 246, 255);
    doc.setDrawColor(191, 219, 254);
    doc.roundedRect(14, y, 120, 14, 2.5, 2.5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text("Total Pembayaran", 20, y + 9);
    doc.setTextColor(29, 78, 216);
    doc.setFontSize(13);
    doc.text(this.formatRupiah(tx.total), 128, y + 9, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      "Terima kasih telah bertransaksi dengan NusaPay (Akhmad Akbar — 231011402740).",
      74,
      194,
      { align: "center", maxWidth: 118 }
    );

    doc.save(`Struk-NusaPay-${tx.id}.pdf`);
    this.toast("Struk PDF berhasil diunduh.", "success");
  },
};
