(function () {
  var STORAGE_KEY = "simorgh_user_invoice_items_v2";
  var BALE_HANDLE = "simorgh_coffee";
  var STORE_LABEL = "کلبه چای و قهوه سیمرغ (تهرانپارس)";

  var state = {
    items: [],
    customerName: "",
    deliveryType: "",
    grindType: "",
    note: ""
  };

  function safeParse(raw) {
    try {
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function normalizeItems(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var row = list[i];
      if (!row || !row.name) continue;
      var qty = parseInt(row.qty, 10);
      if (!qty || qty <= 0) continue;
      out.push({
        id: String(row.id || ("item-" + i + "-" + row.name)),
        name: String(row.name).trim(),
        qty: qty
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
        state.deliveryType = String(parsed.deliveryType || "");
        state.grindType = String(parsed.grindType || "");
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
    var total = 0;
    for (var i = 0; i < state.items.length; i++) {
      total += (parseInt(state.items[i].qty, 10) || 0);
    }
    return total;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function buildOrderText() {
    var lines = ["سفارش " + STORE_LABEL + ":"];
    if (!state.items.length) {
      lines.push("• هنوز موردی به فاکتور اضافه نشده است.");
    } else {
      for (var i = 0; i < state.items.length; i++) {
        lines.push("• " + state.items[i].name + " — تعداد: " + state.items[i].qty);
      }
    }
    if (state.customerName && state.customerName.trim()) {
      lines.push("نام مشتری: " + state.customerName.trim());
    }
    if (state.deliveryType && state.deliveryType.trim()) {
      lines.push("نوع تحویل: " + state.deliveryType.trim());
    }
    if (state.grindType && state.grindType.trim()) {
      lines.push("نوع آسیاب: " + state.grindType.trim());
    }
    if (state.note && state.note.trim()) {
      lines.push("توضیحات: " + state.note.trim());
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
      ".sc-backdrop{position:fixed;inset:0;background:rgba(38,17,8,0.58);backdrop-filter:blur(3px);z-index:99999;display:none;align-items:center;justify-content:center;padding:14px;direction:rtl;}",
      ".sc-backdrop.open{display:flex;}",
      ".sc-card{width:100%;max-width:440px;max-height:86vh;overflow-y:auto;background:linear-gradient(180deg,#fffefb 0%,#fcf5ea 100%);color:#26130a;border:1px solid #e5cfa9;border-radius:22px;padding:15px;box-shadow:0 18px 40px rgba(38,17,8,0.24);font-family:Tahoma,'IranSans',sans-serif;font-size:12.5px;line-height:1.6;}",
      ".sc-head{display:flex;align-items:center;justify-content:space-between;gap:8px;background:linear-gradient(135deg,#261108 0%,#431f0e 100%);color:#fff;margin:-15px -15px 12px;padding:12px 15px;border-radius:22px 22px 0 0;}",
      ".sc-title{font-weight:bold;font-size:13.5px;color:#ffedd5;}",
      ".sc-close{border:0;background:#fee2e2;color:#991b1b;border-radius:10px;padding:5px 11px;font-weight:bold;font-size:11px;cursor:pointer;font-family:Tahoma,sans-serif;}",
      ".sc-empty{text-align:center;color:#6f5640;background:#faf3e8;border:1px dashed #dfc299;border-radius:14px;padding:16px 12px;margin-bottom:11px;font-size:12px;}",
      ".sc-item{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#faf3e8;border:1px solid #e7d2b2;border-radius:14px;padding:9px 11px;margin-bottom:8px;box-shadow:0 2px 7px rgba(43,20,9,0.03);}",
      ".sc-item-name{font-weight:bold;font-size:12px;color:#26130a;flex:1;min-width:0;text-align:right;}",
      ".sc-qty-box{display:flex;align-items:center;gap:6px;flex-shrink:0;}",
      ".sc-qty-btn{width:26px;height:26px;border:1px solid #d5b282;background:#fffdf9;color:#2b1409;border-radius:8px;font-weight:bold;font-size:13px;cursor:pointer;font-family:Tahoma,sans-serif;line-height:1;}",
      ".sc-qty-btn:active{background:#f5e6cf;}",
      ".sc-qty-val{min-width:18px;text-align:center;font-weight:bold;font-size:12px;color:#2b1409;}",
      ".sc-field{width:100%;box-sizing:border-box;border:1px solid #dfc39c;background:#fffdf9;color:#26130a;border-radius:11px;padding:8px 10px;margin-bottom:8px;font-size:11.5px;font-family:Tahoma,sans-serif;}",
      ".sc-field:focus{outline:none;border-color:#c9731b;box-shadow:0 0 0 3px rgba(201,115,27,0.12);}",
      ".sc-grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin-bottom:8px;}",
      ".sc-grid-2 .sc-field{margin-bottom:0;}",
      ".sc-actions{display:grid;grid-template-columns:1.25fr 1fr auto;gap:7px;margin-top:10px;}",
      ".sc-send-bale{display:flex;align-items:center;justify-content:center;text-decoration:none;background:linear-gradient(180deg,#0ea5e9 0%,#0284c7 100%);color:#fff;border-radius:12px;padding:9px 10px;font-weight:bold;font-size:11.5px;box-shadow:0 4px 10px rgba(2,132,199,0.22);}",
      ".sc-btn-sec{border:1px solid #d8bc94;background:#fffdf9;color:#2b1409;border-radius:12px;padding:9px 10px;font-weight:bold;font-size:11.5px;cursor:pointer;font-family:Tahoma,sans-serif;}",
      ".sc-btn-sec:active{background:#f5e6cf;}",
      ".sc-toast{position:fixed;bottom:64px;left:50%;transform:translateX(-50%) translateY(10px);background:linear-gradient(135deg,#261108 0%,#431f0e 100%);color:#ffedd5;border:1px solid #c9731b;padding:7px 15px;border-radius:999px;font-size:11.5px;font-weight:bold;z-index:100000;opacity:0;pointer-events:none;transition:opacity 0.18s ease,transform 0.18s ease;white-space:nowrap;font-family:Tahoma,sans-serif;box-shadow:0 8px 20px rgba(38,17,8,0.25);}",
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
      '  <div id="scItemsContainer"></div>',
      '  <input type="text" id="scCustomerName" class="sc-field" placeholder="نام و نام خانوادگی (اختیاری)" />',
      '  <div class="sc-grid-2">',
      '    <select id="scDeliveryType" class="sc-field" aria-label="نوع تحویل">',
      '      <option value="">نوع تحویل</option>',
      '      <option value="پیک">پیک</option>',
      '      <option value="حضوری">حضوری</option>',
      '    </select>',
      '    <select id="scGrindType" class="sc-field" aria-label="نوع آسیاب">',
      '      <option value="">نوع آسیاب</option>',
      '      <option value="دانه کامل">دانه کامل</option>',
      '      <option value="اسپرسو">اسپرسو</option>',
      '      <option value="موکاپات">موکاپات</option>',
      '      <option value="فرانسه / دمی">فرانسه / دمی</option>',
      '      <option value="ترک">ترک</option>',
      '    </select>',
      '  </div>',
      '  <input type="text" id="scNote" class="sc-field" placeholder="توضیحات تکمیلی (اختیاری)" />',
      '  <div class="sc-actions">',
      '    <a id="scSendBaleBtn" class="sc-send-bale" href="https://ble.ir/simorgh_coffee" target="_blank" rel="noopener noreferrer">ارسال به بله</a>',
      '    <button type="button" id="scCopyBtn" class="sc-btn-sec">کپی متن</button>',
      '    <button type="button" id="scClearBtn" class="sc-btn-sec">پاک کردن</button>',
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
    var delEl = document.getElementById("scDeliveryType");
    var grindEl = document.getElementById("scGrindType");
    var noteEl = document.getElementById("scNote");

    if (nameEl) {
      nameEl.value = state.customerName;
      nameEl.addEventListener("input", function () {
        state.customerName = nameEl.value;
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
    if (grindEl) {
      grindEl.value = state.grindType;
      grindEl.addEventListener("change", function () {
        state.grindType = grindEl.value;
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

  function updateBadges() {
    var total = getTotalCount();
    var countSpans = document.querySelectorAll("#simorghCartCount, [data-cart-count]");
    for (var i = 0; i < countSpans.length; i++) {
      countSpans[i].textContent = String(total);
    }
  }

  function renderModalItems() {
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
      html += [
        '<div class="sc-item">',
        '  <span class="sc-item-name">' + escapeHtml(it.name) + '</span>',
        '  <div class="sc-qty-box">',
        '    <button type="button" class="sc-qty-btn" data-sc-idx="' + i + '" data-sc-delta="-1" aria-label="کم کردن">-</button>',
        '    <span class="sc-qty-val">' + it.qty + '</span>',
        '    <button type="button" class="sc-qty-btn" data-sc-idx="' + i + '" data-sc-delta="1" aria-label="زیاد کردن">+</button>',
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

    var found = null;
    for (var i = 0; i < state.items.length; i++) {
      if ((cleanId && state.items[i].id === cleanId) || state.items[i].name === cleanName) {
        found = state.items[i];
        break;
      }
    }

    if (found) {
      found.qty = (parseInt(found.qty, 10) || 0) + 1;
    } else {
      state.items.push({
        id: cleanId || ("item-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6)),
        name: cleanName,
        qty: 1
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
