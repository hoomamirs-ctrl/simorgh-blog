(function () {
  var STORAGE_KEY = "simorgh_user_invoice_items_v2";
  var BALE_HANDLE = "simorgh_coffee";
  var STORE_NAME = "کلبه چای و قهوه سیمرغ";
  var STORE_ADDR = "تهران، تهرانپارس، خیابان جشنواره، روبروی بهزیستی، پلاک ۴۸";
  var STORE_PHONES = "021-77341312 | 09125183142";
  var LOGO_SRC = "./1760785858698.jpg";

  var WEIGHT_OPTIONS = [
    { value: "0.5 کیلو (نیم کیلو)", label: "0.5 کیلو (نیم کیلو)", kg: 0.5 },
    { value: "1 کیلو", label: "1 کیلو", kg: 1 },
    { value: "1.5 کیلو", label: "1.5 کیلو", kg: 1.5 },
    { value: "2 کیلو", label: "2 کیلو", kg: 2 },
    { value: "2.5 کیلو", label: "2.5 کیلو", kg: 2.5 },
    { value: "3 کیلو", label: "3 کیلو", kg: 3 },
    { value: "4 کیلو", label: "4 کیلو", kg: 4 },
    { value: "5 کیلو", label: "5 کیلو", kg: 5 }
  ];

  var GRIND_OPTIONS = [
    "",
    "دانه کامل",
    "اسپرسو خانگی",
    "اسپرسو صنعتی",
    "موکاپات",
    "فرانسه / دمی",
    "ترک",
    "بدون آسیاب"
  ];

  var state = {
    items: [],
    customerName: "",
    customerContact: "",
    deliveryType: "",
    note: ""
  };

  function safeParse(raw) {
    try {
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function isUnitOnlyItem(name, id) {
    var hay = (String(name || "") + " " + String(id || "")).toLowerCase();
    return (
      hay.indexOf("مشاوره") !== -1 ||
      hay.indexOf("consult") !== -1 ||
      hay.indexOf("سرو") !== -1 ||
      hay.indexOf("لیوان") !== -1 ||
      hay.indexOf("تک") !== -1
    );
  }

  function getWeightKg(weightStr) {
    if (!weightStr) return 0;
    for (var i = 0; i < WEIGHT_OPTIONS.length; i++) {
      if (WEIGHT_OPTIONS[i].value === weightStr) return WEIGHT_OPTIONS[i].kg;
    }
    var m = String(weightStr).match(/(\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) : 0;
  }

  function formatKg(num) {
    if (!num) return "0";
    var rounded = Math.round(num * 100) / 100;
    return String(rounded).replace(".", "/");
  }

  function getSummaryStats() {
    var totalWeightKg = 0;
    var unitQtyTotal = 0;
    var bulkCount = 0;
    var unitCount = 0;

    for (var i = 0; i < state.items.length; i++) {
      var it = state.items[i];
      if (it.unitOnly) {
        unitCount += 1;
        unitQtyTotal += (parseInt(it.qty, 10) || 1);
      } else {
        bulkCount += 1;
        totalWeightKg += getWeightKg(it.weight);
      }
    }

    return {
      totalRows: state.items.length,
      bulkCount: bulkCount,
      unitCount: unitCount,
      totalWeightKg: totalWeightKg,
      unitQtyTotal: unitQtyTotal
    };
  }

  function buildSummaryLabel() {
    var st = getSummaryStats();
    if (!st.totalRows) return "هنوز موردی انتخاب نشده است";
    var parts = [st.totalRows + " قلم"];
    if (st.totalWeightKg > 0) {
      parts.push("وزن فله: " + formatKg(st.totalWeightKg) + " کیلو");
    }
    if (st.unitQtyTotal > 0) {
      parts.push("عددی/مشاوره: " + st.unitQtyTotal + " عدد");
    }
    return parts.join(" • ");
  }

  function normalizeItems(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var row = list[i];
      if (!row || !row.name) continue;
      var unitOnly = Boolean(row.unitOnly) || isUnitOnlyItem(row.name, row.id);
      var qty = parseInt(row.qty, 10);
      if (!qty || qty <= 0) qty = 1;

      var weightVal = row.weight ? String(row.weight).trim() : "";
      if (!unitOnly && !weightVal) {
        weightVal = "0.5 کیلو (نیم کیلو)";
      }

      var grindVal = row.grind ? String(row.grind).trim() : "";

      out.push({
        id: String(row.id || ("item-" + i + "-" + row.name)),
        name: String(row.name).trim(),
        unitOnly: unitOnly,
        qty: qty,
        weight: weightVal,
        grind: grindVal
      });
    }
    return out;
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        state.items = [];
        return;
      }
      var parsed = safeParse(raw);
      if (Array.isArray(parsed)) {
        state.items = normalizeItems(parsed);
      } else if (parsed && typeof parsed === "object") {
        state.items = normalizeItems(parsed.items || []);
        state.customerName = String(parsed.customerName || "");
        state.customerContact = String(parsed.customerContact || "");
        state.deliveryType = String(parsed.deliveryType || "");
        state.note = String(parsed.note || "");
      } else {
        state.items = [];
      }
    } catch (e) {
      state.items = [];
    }
  }

  function saveState() {
    try {
      state.items = normalizeItems(state.items);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
    } catch (e) {}
  }

  function getTotalCount() {
    return state.items.length;
  }

  function getItemAmountLabel(item) {
    if (item.unitOnly) {
      return (parseInt(item.qty, 10) || 1) + " عدد";
    }
    return item.weight || "0.5 کیلو (نیم کیلو)";
  }

  function getTodayFaDate() {
    try {
      return new Date().toLocaleDateString("fa-IR");
    } catch (e) {
      return "";
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatItemLine(item, index) {
    var line = (index + 1) + ". " + item.name + " [" + getItemAmountLabel(item) + "]";
    if (!item.unitOnly) {
      line += " — آسیاب: " + (item.grind || "مشخص نشده");
    }
    return line;
  }

  function buildOrderText() {
    var sep = "────────────────────";
    var lines = [
      "🧾 صورتحساب سفارش — " + STORE_NAME,
      "📍 " + STORE_ADDR,
      "📞 " + STORE_PHONES
    ];

    var todayStr = getTodayFaDate();
    if (todayStr) {
      lines.push("🗓 تاریخ: " + todayStr);
    }

    if (state.customerName && state.customerName.trim()) {
      lines.push("👤 خریدار: " + state.customerName.trim());
    }
    if (state.customerContact && state.customerContact.trim()) {
      lines.push("📱 تماس / آدرس: " + state.customerContact.trim());
    }
    if (state.deliveryType && state.deliveryType.trim()) {
      lines.push("🚚 نوع تحویل: " + state.deliveryType.trim());
    }

    lines.push(sep);
    lines.push("اقلام سفارش:");
    lines.push(sep);

    if (!state.items.length) {
      lines.push("• هنوز موردی به فاکتور اضافه نشده است.");
    } else {
      for (var i = 0; i < state.items.length; i++) {
        lines.push(formatItemLine(state.items[i], i));
      }
    }

    lines.push(sep);
    lines.push("📊 خلاصه: " + buildSummaryLabel());

    if (state.note && state.note.trim()) {
      lines.push("📝 توضیحات: " + state.note.trim());
    }

    return lines.join("\n");
  }

  function getBaleShareUrl() {
    return "https://ble.ir/" + BALE_HANDLE + "?text=" + encodeURIComponent(buildOrderText());
  }

  function injectStyles() {
    if (document.getElementById("simorghUnifiedCartStyles")) return;
    var style = document.createElement("style");
    style.id = "simorghUnifiedCartStyles";
    style.textContent = [
      ".sc-backdrop{position:fixed;inset:0;background:rgba(32,14,6,0.62);backdrop-filter:blur(4px);z-index:99999;display:none;align-items:center;justify-content:center;padding:12px;direction:rtl;}",
      ".sc-backdrop.open{display:flex;}",
      ".sc-card{width:100%;max-width:440px;max-height:88vh;overflow-y:auto;background:linear-gradient(180deg,#fffefb 0%,#fbf4e8 100%);color:#26130a;border:1px solid #e3c89e;border-radius:24px;padding:15px;box-shadow:0 22px 48px rgba(32,14,6,0.28);font-family:Tahoma,'IranSans',sans-serif;font-size:12.5px;line-height:1.6;}",
      ".sc-head{display:flex;align-items:center;justify-content:space-between;gap:8px;background:linear-gradient(135deg,#241007 0%,#49210e 100%);color:#fff;margin:-15px -15px 12px;padding:13px 15px;border-radius:24px 24px 0 0;}",
      ".sc-title{font-weight:bold;font-size:13.5px;color:#ffedd5;letter-spacing:-0.2px;}",
      ".sc-close{border:0;background:#fde4e4;color:#991b1b;border-radius:10px;padding:5px 11px;font-weight:bold;font-size:11px;cursor:pointer;font-family:Tahoma,sans-serif;}",
      ".sc-summary-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;background:linear-gradient(90deg,#f7ead6 0%,#fff8ec 100%);border:1px solid #e2c498;border-radius:13px;padding:8px 11px;margin-bottom:10px;font-size:11px;font-weight:bold;color:#4a2612;}",
      ".sc-empty{text-align:center;color:#6f5640;background:#faf3e8;border:1px dashed #dfc299;border-radius:16px;padding:18px 12px;margin-bottom:11px;font-size:12px;}",
      ".sc-item{background:#ffffff;border:1px solid #e7d2b2;border-radius:16px;padding:10px 11px;margin-bottom:9px;box-shadow:0 4px 12px rgba(43,20,9,0.04);}",
      ".sc-item-top{display:flex;align-items:center;justify-content:space-between;gap:8px;}",
      ".sc-item-name{font-weight:bold;font-size:12px;color:#26130a;flex:1;min-width:0;text-align:right;}",
      ".sc-remove-btn{border:1px solid #ebd5c5;background:#fcf6f0;color:#7c2d12;border-radius:9px;padding:3px 9px;font-size:10.5px;font-weight:bold;cursor:pointer;font-family:Tahoma,sans-serif;flex-shrink:0;transition:background 0.15s ease;}",
      ".sc-remove-btn:hover{background:#fee2e2;color:#991b1b;border-color:#f5c2c2;}",
      ".sc-item-controls{display:grid;grid-template-columns:1fr;gap:8px;margin-top:8px;padding-top:8px;border-top:1px dashed #efe0c8;}",
      ".sc-item-controls.has-grind{grid-template-columns:1fr 1fr;}",
      ".sc-ctrl-group{display:flex;flex-direction:column;gap:3px;}",
      ".sc-ctrl-label{font-size:10px;color:#7a5c43;font-weight:bold;}",
      ".sc-select{width:100%;box-sizing:border-box;border:1px solid #dec095;background:#fdf8f0;color:#2b1409;border-radius:10px;padding:6px 8px;font-size:11px;font-family:Tahoma,sans-serif;}",
      ".sc-select:focus{outline:none;border-color:#c9731b;background:#fff;}",
      ".sc-qty-box{display:flex;align-items:center;gap:6px;flex-shrink:0;}",
      ".sc-qty-btn{width:27px;height:27px;border:1px solid #d5b282;background:#fffdf9;color:#2b1409;border-radius:9px;font-weight:bold;font-size:13px;cursor:pointer;font-family:Tahoma,sans-serif;line-height:1;}",
      ".sc-qty-btn:active{background:#f5e6cf;}",
      ".sc-qty-val{min-width:22px;text-align:center;font-weight:bold;font-size:12px;color:#2b1409;}",
      ".sc-meta-box{background:#faf3e8;border:1px solid #e7d2b2;border-radius:16px;padding:10px;margin-top:4px;}",
      ".sc-field{width:100%;box-sizing:border-box;border:1px solid #dfc39c;background:#fff;color:#26130a;border-radius:11px;padding:8px 10px;margin-bottom:8px;font-size:11.5px;font-family:Tahoma,sans-serif;}",
      ".sc-meta-box .sc-field:last-child{margin-bottom:0;}",
      ".sc-field:focus{outline:none;border-color:#c9731b;box-shadow:0 0 0 3px rgba(201,115,27,0.12);}",
      ".sc-actions{display:grid;grid-template-columns:1.35fr 1fr auto;gap:7px;margin-top:10px;}",
      ".sc-img-row{margin-top:7px;}",
      ".sc-img-btn{width:100%;border:1px solid #d49b4b;background:linear-gradient(180deg,#fffaf0 0%,#f7ead6 100%);color:#431f0e;border-radius:12px;padding:8px 10px;font-weight:bold;font-size:11.5px;cursor:pointer;font-family:Tahoma,sans-serif;}",
      ".sc-img-btn:active{background:#f3e1c3;}",
      ".sc-send-bale{display:flex;align-items:center;justify-content:center;text-decoration:none;background:linear-gradient(180deg,#0ea5e9 0%,#0284c7 100%);color:#fff;border-radius:12px;padding:9px 10px;font-weight:bold;font-size:11.5px;box-shadow:0 5px 12px rgba(2,132,199,0.25);}",
      ".sc-btn-sec{border:1px solid #d8bc94;background:#fffdf9;color:#2b1409;border-radius:12px;padding:9px 10px;font-weight:bold;font-size:11.5px;cursor:pointer;font-family:Tahoma,sans-serif;}",
      ".sc-btn-sec:active{background:#f5e6cf;}",
      ".sc-preview-backdrop{position:fixed;inset:0;background:rgba(24,10,4,0.72);backdrop-filter:blur(3px);z-index:100001;display:none;align-items:center;justify-content:center;padding:14px;direction:rtl;}",
      ".sc-preview-backdrop.open{display:flex;}",
      ".sc-preview-card{width:100%;max-width:440px;max-height:88vh;overflow-y:auto;background:#fffefb;border:1px solid #e5cfa9;border-radius:20px;padding:14px;box-shadow:0 20px 44px rgba(0,0,0,0.35);font-family:Tahoma,'IranSans',sans-serif;}",
      ".sc-preview-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;font-weight:bold;font-size:12.5px;color:#26130a;}",
      ".sc-preview-img{width:100%;height:auto;display:block;border:1px solid #ead9c1;border-radius:14px;background:#fff;}",
      ".sc-preview-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;}",
      ".sc-download-link{display:flex;align-items:center;justify-content:center;text-decoration:none;background:linear-gradient(180deg,#16a34a 0%,#15803d 100%);color:#fff;border-radius:11px;padding:9px 10px;font-weight:bold;font-size:11.5px;}",
      ".sc-toast{position:fixed;bottom:64px;left:50%;transform:translateX(-50%) translateY(10px);background:linear-gradient(135deg,#261108 0%,#431f0e 100%);color:#ffedd5;border:1px solid #c9731b;padding:7px 15px;border-radius:999px;font-size:11.5px;font-weight:bold;z-index:100002;opacity:0;pointer-events:none;transition:opacity 0.18s ease,transform 0.18s ease;white-space:nowrap;font-family:Tahoma,sans-serif;box-shadow:0 8px 20px rgba(38,17,8,0.25);}",
      ".sc-toast.show{opacity:1;transform:translateX(-50%) translateY(0);}"
    ].join("\n");
    document.head.appendChild(style);
  }

  function showToast(msg) {
    var toast = document.getElementById("simorghCartToast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "simorghCartToast";
      toast.className = "sc-toast";
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () {
      toast.classList.remove("show");
    }, 1500);
  }

  function ensurePreviewModal() {
    var existing = document.getElementById("simorghInvoicePreviewModal");
    if (existing) return existing;

    var wrap = document.createElement("div");
    wrap.id = "simorghInvoicePreviewModal";
    wrap.className = "sc-preview-backdrop";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", "پیش‌نمایش تصویر فاکتور");

    wrap.innerHTML = [
      '<div class="sc-preview-card" onclick="event.stopPropagation()">',
      '  <div class="sc-preview-head">',
      '    <span>تصویر صورتحساب سیمرغ</span>',
      '    <button type="button" class="sc-close" id="scPreviewCloseBtn">بستن</button>',
      '  </div>',
      '  <img id="scPreviewImg" class="sc-preview-img" alt="تصویر فاکتور سفارش" />',
      '  <div class="sc-preview-actions">',
      '    <a id="scDownloadImgBtn" class="sc-download-link" download="simorgh-invoice.png">دانلود عکس فاکتور</a>',
      '    <button type="button" class="sc-btn-sec" id="scPreviewBackBtn">بازگشت به فاکتور</button>',
      '  </div>',
      '</div>'
    ].join("\n");

    document.body.appendChild(wrap);

    wrap.addEventListener("click", function () {
      wrap.classList.remove("open");
    });

    var c1 = document.getElementById("scPreviewCloseBtn");
    var c2 = document.getElementById("scPreviewBackBtn");
    if (c1) c1.addEventListener("click", function () { wrap.classList.remove("open"); });
    if (c2) c2.addEventListener("click", function () { wrap.classList.remove("open"); });

    return wrap;
  }

  function drawInvoiceCanvas(logoImg) {
    var rows = state.items.length ? state.items : [{ name: "موردی ثبت نشده است", qty: 0, weight: "", grind: "", unitOnly: true }];
    var rowH = 54;
    var extraMeta = 0;
    if (state.customerName && state.customerName.trim()) extraMeta += 24;
    if (state.customerContact && state.customerContact.trim()) extraMeta += 24;
    if (state.deliveryType && state.deliveryType.trim()) extraMeta += 24;
    if (state.note && state.note.trim()) extraMeta += 24;

    var tableTop = 250 + extraMeta;
    var tableH = 42 + rows.length * rowH;
    var height = tableTop + tableH + 115;
    var width = 760;

    var canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    var ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.direction = "rtl";
    ctx.fillStyle = "#fffefb";
    ctx.fillRect(0, 0, width, height);

    var grad = ctx.createLinearGradient(0, 0, width, 0);
    grad.addColorStop(0, "#261108");
    grad.addColorStop(1, "#431f0e");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, 128);

    ctx.fillStyle = "#d49b4b";
    ctx.fillRect(0, 128, width, 5);

    if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(width - 74, 64, 38, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(logoImg, width - 112, 26, 76, 76);
      ctx.restore();
      ctx.strokeStyle = "#e8bd78";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(width - 74, 64, 38, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.textAlign = "right";
    ctx.fillStyle = "#ffedd5";
    ctx.font = "bold 22px Tahoma, sans-serif";
    ctx.fillText(STORE_NAME, width - 128, 56);

    ctx.fillStyle = "#f4e2ca";
    ctx.font = "13px Tahoma, sans-serif";
    ctx.fillText("صورتحساب سفارش — " + STORE_ADDR, width - 128, 84);
    ctx.fillText("تلفن: " + STORE_PHONES + "  |  بله: @" + BALE_HANDLE, width - 128, 108);

    var dateText = getTodayFaDate();
    if (dateText) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffedd5";
      ctx.font = "bold 13px Tahoma, sans-serif";
      ctx.fillText("تاریخ: " + dateText, 28, 66);
    }

    ctx.textAlign = "right";
    var yMeta = 166;
    ctx.fillStyle = "#faf3e8";
    ctx.fillRect(28, 144, width - 56, extraMeta + 38);
    ctx.strokeStyle = "#e5cfa9";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(28, 144, width - 56, extraMeta + 38);

    ctx.fillStyle = "#26130a";
    ctx.font = "bold 14px Tahoma, sans-serif";
    ctx.fillText("مشخصات سفارش", width - 44, yMeta);
    yMeta += 26;

    ctx.font = "13.5px Tahoma, sans-serif";
    ctx.fillStyle = "#4a3728";
    if (state.customerName && state.customerName.trim()) {
      ctx.fillText("نام خریدار: " + state.customerName.trim(), width - 44, yMeta);
      yMeta += 24;
    }
    if (state.customerContact && state.customerContact.trim()) {
      ctx.fillText("شماره تماس / آدرس: " + state.customerContact.trim(), width - 44, yMeta);
      yMeta += 24;
    }
    if (state.deliveryType && state.deliveryType.trim()) {
      ctx.fillText("نوع تحویل: " + state.deliveryType.trim(), width - 44, yMeta);
      yMeta += 24;
    }
    if (state.note && state.note.trim()) {
      ctx.fillText("توضیحات: " + state.note.trim(), width - 44, yMeta);
    }

    var xLeft = 28;
    var tableW = width - 56;
    ctx.fillStyle = "#2b1409";
    ctx.fillRect(xLeft, tableTop, tableW, 40);

    ctx.fillStyle = "#ffedd5";
    ctx.font = "bold 13.5px Tahoma, sans-serif";
    ctx.fillText("ردیف", width - 44, tableTop + 25);
    ctx.fillText("نام کالا / نوع آسیاب", width - 125, tableTop + 25);
    ctx.textAlign = "center";
    ctx.fillText("وزن / مقدار", xLeft + 105, tableTop + 25);

    for (var i = 0; i < rows.length; i++) {
      var ry = tableTop + 40 + i * rowH;
      ctx.fillStyle = i % 2 === 0 ? "#ffffff" : "#fcf7ef";
      ctx.fillRect(xLeft, ry, tableW, rowH);
      ctx.strokeStyle = "#ead9c1";
      ctx.lineWidth = 1;
      ctx.strokeRect(xLeft, ry, tableW, rowH);

      ctx.textAlign = "right";
      ctx.fillStyle = "#26130a";
      ctx.font = "bold 13.5px Tahoma, sans-serif";
      ctx.fillText(String(i + 1), width - 58, ry + 23);
      ctx.fillText(rows[i].name, width - 125, ry + 22);

      ctx.fillStyle = "#6f5640";
      ctx.font = "11.5px Tahoma, sans-serif";
      var subText = rows[i].unitOnly
        ? "سفارش عددی / خدماتی"
        : (rows[i].grind ? ("آسیاب: " + rows[i].grind) : "آسیاب: مشخص نشده");
      ctx.fillText(subText, width - 125, ry + 42);

      ctx.textAlign = "center";
      ctx.fillStyle = "#26130a";
      ctx.font = "bold 12.5px Tahoma, sans-serif";
      ctx.fillText(rows[i].qty === 0 ? "-" : getItemAmountLabel(rows[i]), xLeft + 105, ry + 32);
    }

    var footY = tableTop + tableH + 26;
    ctx.textAlign = "right";
    ctx.fillStyle = "#26130a";
    ctx.font = "bold 14px Tahoma, sans-serif";
    ctx.fillText("خلاصه: " + buildSummaryLabel(), width - 44, footY);

    ctx.fillStyle = "#6f5640";
    ctx.font = "12px Tahoma, sans-serif";
    ctx.fillText("ثبت سفارش و هماهنگی در پیام‌رسان بله: @" + BALE_HANDLE, width - 44, footY + 32);

    return canvas.toDataURL("image/png");
  }

  function openInvoiceImagePreview() {
    injectStyles();
    var previewModal = ensurePreviewModal();
    var imgEl = document.getElementById("scPreviewImg");
    var dlEl = document.getElementById("scDownloadImgBtn");

    function finishRender(imgObj) {
      var dataUrl = drawInvoiceCanvas(imgObj);
      if (dataUrl && imgEl) {
        imgEl.src = dataUrl;
      }
      if (dataUrl && dlEl) {
        dlEl.href = dataUrl;
      }
      previewModal.classList.add("open");
    }

    var tempImg = new Image();
    tempImg.onload = function () { finishRender(tempImg); };
    tempImg.onerror = function () { finishRender(null); };
    tempImg.src = LOGO_SRC;
  }

  function buildWeightOptionsHtml(selectedVal) {
    var html = "";
    for (var i = 0; i < WEIGHT_OPTIONS.length; i++) {
      var w = WEIGHT_OPTIONS[i];
      var sel = w.value === selectedVal ? ' selected="selected"' : "";
      html += '<option value="' + escapeHtml(w.value) + '"' + sel + '>' + escapeHtml(w.label) + '</option>';
    }
    return html;
  }

  function buildGrindOptionsHtml(selectedVal) {
    var html = "";
    for (var i = 0; i < GRIND_OPTIONS.length; i++) {
      var opt = GRIND_OPTIONS[i];
      var sel = opt === selectedVal ? ' selected="selected"' : "";
      var label = opt || "انتخاب نشده";
      html += '<option value="' + escapeHtml(opt) + '"' + sel + '>' + escapeHtml(label) + '</option>';
    }
    return html;
  }

  function ensureModal() {
    var existing = document.getElementById("simorghUnifiedModal");
    if (existing) return existing;

    var backdrop = document.createElement("div");
    backdrop.id = "simorghUnifiedModal";
    backdrop.className = "sc-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-label", "فاکتور سفارش سیمرغ");

    backdrop.innerHTML = [
      '<div class="sc-card" onclick="event.stopPropagation()">',
      '  <div class="sc-head">',
      '    <span class="sc-title">فاکتور سفارش کلبه چای و قهوه سیمرغ</span>',
      '    <button type="button" class="sc-close" id="scCloseBtn">بستن</button>',
      '  </div>',
      '  <div class="sc-summary-bar" id="scSummaryBar"></div>',
      '  <div id="scItemsContainer"></div>',
      '  <div class="sc-meta-box">',
      '    <input type="text" id="scCustomerName" class="sc-field" placeholder="نام و نام خانوادگی (اختیاری)" />',
      '    <input type="text" id="scCustomerContact" class="sc-field" placeholder="شماره تماس / آدرس (اختیاری)" />',
      '    <select id="scDeliveryType" class="sc-field" aria-label="نوع تحویل">',
      '      <option value="">نوع تحویل (اختیاری)</option>',
      '      <option value="پیک">پیک</option>',
      '      <option value="حضوری">حضوری</option>',
      '    </select>',
      '    <input type="text" id="scNote" class="sc-field" placeholder="توضیحات تکمیلی (اختیاری)" />',
      '  </div>',
      '  <div class="sc-actions">',
      '    <a id="scSendBaleBtn" class="sc-send-bale" href="https://ble.ir/simorgh_coffee" target="_blank" rel="noopener noreferrer">ارسال به بله</a>',
      '    <button type="button" id="scCopyBtn" class="sc-btn-sec">کپی متن</button>',
      '    <button type="button" id="scClearBtn" class="sc-btn-sec">پاک کردن</button>',
      '  </div>',
      '  <div class="sc-img-row">',
      '    <button type="button" id="scMakeImgBtn" class="sc-img-btn">ساخت عکس فاکتور</button>',
      '  </div>',
      '</div>'
    ].join("\n");

    document.body.appendChild(backdrop);

    backdrop.addEventListener("click", function () {
      closeInvoice();
    });

    var closeBtn = document.getElementById("scCloseBtn");
    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        closeInvoice();
      });
    }

    var nameEl = document.getElementById("scCustomerName");
    var contactEl = document.getElementById("scCustomerContact");
    var delEl = document.getElementById("scDeliveryType");
    var noteEl = document.getElementById("scNote");

    if (nameEl) {
      nameEl.value = state.customerName;
      nameEl.addEventListener("input", function () {
        state.customerName = nameEl.value;
        updateBaleLink();
      });
    }
    if (contactEl) {
      contactEl.value = state.customerContact;
      contactEl.addEventListener("input", function () {
        state.customerContact = contactEl.value;
        updateBaleLink();
      });
    }
    if (delEl) {
      delEl.value = state.deliveryType;
      delEl.addEventListener("change", function () {
        state.deliveryType = delEl.value;
        updateBaleLink();
      });
    }
    if (noteEl) {
      noteEl.value = state.note;
      noteEl.addEventListener("input", function () {
        state.note = noteEl.value;
        updateBaleLink();
      });
    }

    var copyBtn = document.getElementById("scCopyBtn");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        var text = buildOrderText();
        copyText(text);
        copyBtn.textContent = "کپی شد ✓";
        setTimeout(function () {
          copyBtn.textContent = "کپی متن";
        }, 1600);
      });
    }

    var clearBtn = document.getElementById("scClearBtn");
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        state.items = [];
        saveState();
        syncAllUI();
        showToast("فاکتور پاک شد");
      });
    }

    var makeImgBtn = document.getElementById("scMakeImgBtn");
    if (makeImgBtn) {
      makeImgBtn.addEventListener("click", function () {
        openInvoiceImagePreview();
      });
    }

    return backdrop;
  }

  function copyText(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    } catch (e) {}
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () {});
    }
  }

  function updateBaleLink() {
    var baleBtn = document.getElementById("scSendBaleBtn");
    if (baleBtn) {
      baleBtn.href = getBaleShareUrl();
    }
  }

  function updateSummaryBar() {
    var bar = document.getElementById("scSummaryBar");
    if (!bar) return;
    bar.innerHTML = [
      '<span>خلاصه سفارش</span>',
      '<span>' + escapeHtml(buildSummaryLabel()) + '</span>'
    ].join("");
  }

  function updateBadges() {
    var total = getTotalCount();
    var countSpans = document.querySelectorAll("#simorghCartCount, [data-cart-count]");
    for (var i = 0; i < countSpans.length; i++) {
      countSpans[i].textContent = String(total);
    }
  }

  function renderModalItems() {
    updateSummaryBar();
    var container = document.getElementById("scItemsContainer");
    if (!container) return;

    if (!state.items.length) {
      container.innerHTML = '<div class="sc-empty">فاکتور شما خالی است. موارد دلخواه را از منو با دکمه «+ به فاکتور» اضافه کنید.</div>';
      updateBaleLink();
      return;
    }

    var html = "";
    for (var i = 0; i < state.items.length; i++) {
      var it = state.items[i];
      var showGrind = !it.unitOnly;

      var amountHtml = "";
      if (it.unitOnly) {
        amountHtml = [
          '<div class="sc-ctrl-group">',
          '  <span class="sc-ctrl-label">تعداد</span>',
          '  <div class="sc-qty-box">',
          '    <button type="button" class="sc-qty-btn" data-sc-idx="' + i + '" data-sc-delta="-1" aria-label="کم کردن">-</button>',
          '    <span class="sc-qty-val">' + it.qty + '</span>',
          '    <button type="button" class="sc-qty-btn" data-sc-idx="' + i + '" data-sc-delta="1" aria-label="زیاد کردن">+</button>',
          '  </div>',
          '</div>'
        ].join("");
      } else {
        amountHtml = [
          '<div class="sc-ctrl-group">',
          '  <label class="sc-ctrl-label" for="scWeight_' + i + '">وزن</label>',
          '  <select id="scWeight_' + i + '" class="sc-select" data-sc-weight-idx="' + i + '" aria-label="وزن ' + escapeHtml(it.name) + '">',
          buildWeightOptionsHtml(it.weight),
          '  </select>',
          '</div>'
        ].join("");
      }

      var controlsClass = showGrind ? "sc-item-controls has-grind" : "sc-item-controls";
      var controlsInner = amountHtml;
      if (showGrind) {
        controlsInner += [
          '<div class="sc-ctrl-group">',
          '  <label class="sc-ctrl-label" for="scGrind_' + i + '">آسیاب</label>',
          '  <select id="scGrind_' + i + '" class="sc-select" data-sc-grind-idx="' + i + '" aria-label="نوع آسیاب ' + escapeHtml(it.name) + '">',
          buildGrindOptionsHtml(it.grind),
          '  </select>',
          '</div>'
        ].join("");
      }

      html += [
        '<div class="sc-item">',
        '  <div class="sc-item-top">',
        '    <span class="sc-item-name">' + escapeHtml(it.name) + '</span>',
        '    <button type="button" class="sc-remove-btn" data-sc-remove-idx="' + i + '">حذف</button>',
        '  </div>',
        '  <div class="' + controlsClass + '">',
        controlsInner,
        '  </div>',
        '</div>'
      ].join("");
    }
    container.innerHTML = html;

    var qtyBtns = container.querySelectorAll(".sc-qty-btn");
    for (var k = 0; k < qtyBtns.length; k++) {
      qtyBtns[k].addEventListener("click", function () {
        var idx = parseInt(this.getAttribute("data-sc-idx"), 10);
        var delta = parseInt(this.getAttribute("data-sc-delta"), 10);
        changeQty(idx, delta);
      });
    }

    var removeBtns = container.querySelectorAll(".sc-remove-btn");
    for (var r = 0; r < removeBtns.length; r++) {
      removeBtns[r].addEventListener("click", function () {
        var idx = parseInt(this.getAttribute("data-sc-remove-idx"), 10);
        if (!state.items[idx]) return;
        state.items.splice(idx, 1);
        saveState();
        syncAllUI();
      });
    }

    var weightSelects = container.querySelectorAll("[data-sc-weight-idx]");
    for (var w = 0; w < weightSelects.length; w++) {
      weightSelects[w].addEventListener("change", function () {
        var idx = parseInt(this.getAttribute("data-sc-weight-idx"), 10);
        if (!state.items[idx]) return;
        state.items[idx].weight = String(this.value || "0.5 کیلو (نیم کیلو)").trim();
        saveState();
        updateSummaryBar();
        updateBaleLink();
      });
    }

    var grindSelects = container.querySelectorAll("[data-sc-grind-idx]");
    for (var g = 0; g < grindSelects.length; g++) {
      grindSelects[g].addEventListener("change", function () {
        var idx = parseInt(this.getAttribute("data-sc-grind-idx"), 10);
        if (!state.items[idx]) return;
        state.items[idx].grind = String(this.value || "").trim();
        saveState();
        updateBaleLink();
      });
    }

    updateBaleLink();
  }

  function syncAllUI() {
    updateBadges();
    renderModalItems();
    updateBaleLink();
  }

  function addItem(name, id) {
    var cleanName = String(name || "").trim();
    if (!cleanName) return;
    var cleanId = String(id || "").trim();
    var unitOnly = isUnitOnlyItem(cleanName, cleanId);

    var found = null;
    for (var i = 0; i < state.items.length; i++) {
      if ((cleanId && state.items[i].id === cleanId) || state.items[i].name === cleanName) {
        found = state.items[i];
        break;
      }
    }

    if (found) {
      if (found.unitOnly) {
        found.qty = (parseInt(found.qty, 10) || 0) + 1;
      } else {
        var curIdx = -1;
        for (var w = 0; w < WEIGHT_OPTIONS.length; w++) {
          if (WEIGHT_OPTIONS[w].value === found.weight) {
            curIdx = w;
            break;
          }
        }
        if (curIdx !== -1 && curIdx < WEIGHT_OPTIONS.length - 1) {
          found.weight = WEIGHT_OPTIONS[curIdx + 1].value;
        }
      }
    } else {
      state.items.push({
        id: cleanId || ("item-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6)),
        name: cleanName,
        unitOnly: unitOnly,
        qty: 1,
        weight: unitOnly ? "" : "0.5 کیلو (نیم کیلو)",
        grind: ""
      });
    }

    saveState();
    syncAllUI();
    showToast("«" + cleanName + "» به فاکتور اضافه شد");
  }

  function changeQty(index, delta) {
    if (!state.items[index]) return;
    var nextQty = (parseInt(state.items[index].qty, 10) || 0) + delta;
    if (nextQty <= 0) {
      state.items.splice(index, 1);
    } else {
      state.items[index].qty = nextQty;
    }
    saveState();
    syncAllUI();
  }

  function openInvoice() {
    injectStyles();
    var modal = ensureModal();
    syncAllUI();
    modal.classList.add("open");
  }

  function closeInvoice() {
    var previewModal = document.getElementById("simorghInvoicePreviewModal");
    if (previewModal) {
      previewModal.classList.remove("open");
    }
    var modal = document.getElementById("simorghUnifiedModal");
    if (modal) {
      modal.classList.remove("open");
    }
  }

  function bindEvents() {
    document.addEventListener("click", function (ev) {
      var target = ev.target;
      if (!target) return;

      var openTrigger = target.closest ? target.closest("[data-open-invoice], #openInvoiceBarBtn") : null;
      if (openTrigger) {
        ev.preventDefault();
        openInvoice();
        return;
      }

      var addTrigger = target.closest ? target.closest("[data-add-invoice], .add-btn, .q-add-btn") : null;
      if (addTrigger) {
        ev.preventDefault();
        var itemName =
          addTrigger.getAttribute("data-item-name") ||
          addTrigger.getAttribute("data-name") ||
          "آیتم انتخاب‌شده";
        var itemId =
          addTrigger.getAttribute("data-item-id") ||
          addTrigger.getAttribute("data-id") ||
          "";
        addItem(itemName, itemId);

        if (!addTrigger._origText) {
          addTrigger._origText = addTrigger.textContent;
        }
        addTrigger.textContent = "اضافه شد ✓";
        addTrigger.classList.add("added");
        clearTimeout(addTrigger._resetTimer);
        addTrigger._resetTimer = setTimeout(function () {
          addTrigger.textContent = addTrigger._origText || "+ به فاکتور";
          addTrigger.classList.remove("added");
        }, 900);
      }
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        closeInvoice();
      }
    });

    window.addEventListener("storage", function (ev) {
      if (ev.key === STORAGE_KEY) {
        loadState();
        syncAllUI();
      }
    });
  }

  window.SimorghCart = {
    addItem: addItem,
    changeQty: changeQty,
    openInvoice: openInvoice,
    closeInvoice: closeInvoice,
    getItems: function () { return state.items.slice(); },
    getTotalCount: getTotalCount,
    buildOrderText: buildOrderText
  };

  function init() {
    loadState();
    injectStyles();
    bindEvents();
    syncAllUI();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
