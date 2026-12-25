(function () {
  var STORAGE_KEY = "simorgh_user_invoice_items_v2";
  var META_KEY = "simorgh_user_invoice_meta_v1";
  var BALE_HANDLE = "simorgh_coffee";

  function loadItems() {
    try {
      var raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (e) { return []; }
  }

  function loadMeta() {
    try {
      var raw = JSON.parse(localStorage.getItem(META_KEY) || "{}");
      return raw && typeof raw === "object" ? raw : {};
    } catch (e) { return {}; }
  }

  function saveMeta(meta) {
    try { localStorage.setItem(META_KEY, JSON.stringify(meta || {})); } catch (e) {}
  }

  function emitCartChange(items) {
    try {
      window.dispatchEvent(new CustomEvent("simorgh:cart-change", { detail: { items: items || loadItems() } }));
    } catch (e) {}
  }

  function formatKg(val) {
    return Number(val || 0).toFixed(2).replace(/\.?0+$/, "");
  }

  function updateBadges(items) {
    var list = items || loadItems();
    var totalKg = 0;
    var totalUnits = 0;
    var hasWeight = false;

    list.forEach(function (it) {
      if (!it) return;
      if (it.weightKg) {
        hasWeight = true;
        totalKg += Number(it.weightKg) || 0;
      } else {
        totalUnits += Number(it.qty) || 1;
      }
    });

    var label = "0";
    if (list.length > 0) {
      if (hasWeight && totalUnits === 0) {
        label = formatKg(totalKg) + "kg";
      } else if (!hasWeight) {
        label = String(totalUnits) + " قلم";
      } else {
        label = list.length + " قلم • " + formatKg(totalKg) + "kg";
      }
    }

    document.querySelectorAll("#simorghCartCount").forEach(function (el) {
      el.textContent = label;
    });
  }

  function saveItems(items) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch (e) {}
    updateBadges(items);
    emitCartChange(items);
  }

  function isBulkItem(id, name) {
    var s = (id + " " + name).toLowerCase();
    return /cof-|arabica|robusta|blend|cocoa|nescafe|coffeemate|tea|bulk/.test(s) && !/consult/.test(s);
  }

  function addItem(id, name) {
    var items = loadItems();
    var idx = items.findIndex(function (it) { return it.id === id; });
    if (idx !== -1) {
      if (items[idx].weightKg) {
        items[idx].weightKg = Number((Number(items[idx].weightKg) + 0.5).toFixed(2));
      } else {
        items[idx].qty = (Number(items[idx].qty) || 1) + 1;
      }
    } else {
      items.push(
        isBulkItem(id, name)
          ? { id: id, name: name, weightKg: 0.5, grind: "دان کامل" }
          : { id: id, name: name, qty: 1 }
      );
    }
    saveItems(items);
  }

  function readFormMeta() {
    var meta = {
      name: (document.getElementById("invCustomerName") && document.getElementById("invCustomerName").value || "").trim(),
      phone: (document.getElementById("invCustomerPhone") && document.getElementById("invCustomerPhone").value || "").trim(),
      delivery: (document.getElementById("invDeliveryType") && document.getElementById("invDeliveryType").value) || "حضوری",
      address: (document.getElementById("invCustomerAddress") && document.getElementById("invCustomerAddress").value || "").trim(),
      note: (document.getElementById("invOrderNote") && document.getElementById("invOrderNote").value || "").trim()
    };
    saveMeta(meta);
    return meta;
  }

  function buildInvoiceText(items, meta) {
    var m = meta || {};
    var totalKg = 0;
    var totalUnits = 0;
    var lines = [
      "فاکتور سفارش — کلبه چای و قهوه سیمرغ",
      "مبدأ: تهرانپارس، خ جشنواره، پلاک ۴۸",
      "تحویل: " + (m.delivery || "حضوری")
    ];
    if (m.name) lines.push("نام مشتری: " + m.name);
    if (m.phone) lines.push("شماره تماس: " + m.phone);
    if (m.address) lines.push("آدرس تحویل: " + m.address);
    lines.push("-------------------");
    items.forEach(function (it, i) {
      if (it.weightKg) {
        var w = Number(it.weightKg) || 0;
        totalKg += w;
        lines.push((i + 1) + ". " + it.name + " | " + formatKg(w) + " کیلو | " + (it.grind || "دان کامل"));
      } else {
        var q = Number(it.qty) || 1;
        totalUnits += q;
        lines.push((i + 1) + ". " + it.name + " | " + q + " عدد");
      }
    });
    if (m.note) {
      lines.push("-------------------");
      lines.push("توضیحات: " + m.note);
    }
    lines.push("-------------------");
    var summary = ["تعداد ردیف: " + items.length];
    if (totalKg > 0) summary.push("مجموع وزن: " + formatKg(totalKg) + " کیلو");
    if (totalUnits > 0) summary.push("تعداد اقلام: " + totalUnits);
    lines.push(summary.join(" | "));
    return lines.join("\n");
  }

  function validateDeliveryMeta(meta) {
    var warnEl = document.getElementById("invWarnLine");
    if (!warnEl) return true;
    if (meta.delivery === "پیک تهرانپارس" && (!meta.address || !meta.phone)) {
      warnEl.textContent = "برای ارسال با پیک، وارد کردن شماره تماس و آدرس تحویل را تکمیل کنید.";
      warnEl.style.display = "block";
      return false;
    }
    warnEl.textContent = "";
    warnEl.style.display = "none";
    return true;
  }

  function ensureModal() {
    if (document.getElementById("simorghInvoiceBackdrop")) return;
    var style = document.createElement("style");
    style.textContent =
      "#simorghInvoiceBackdrop{position:fixed;inset:0;background:rgba(24,11,5,.62);display:none;align-items:flex-end;justify-content:center;z-index:5500;padding:10px}" +
      "#simorghInvoiceBackdrop.open{display:flex}" +
      "#simorghInvoiceCard{width:100%;max-width:540px;max-height:88vh;overflow:auto;background:#fffdf9;border:1px solid #e3c89e;border-radius:22px;padding:15px;direction:rtl;font-family:Tahoma,sans-serif;color:#26130a}" +
      ".inv-row{border:1px solid #ead9c1;background:#fffefb;border-radius:14px;padding:10px;margin-bottom:8px;display:flex;flex-direction:column;gap:6px}" +
      ".inv-top{display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:bold;font-size:12px}" +
      ".inv-controls{display:flex;gap:6px;flex-wrap:wrap;align-items:center}" +
      ".inv-controls select,.inv-controls button,.inv-input,.inv-textarea{border:1px solid #dfc6a2;border-radius:9px;padding:7px 9px;font-size:11.5px;font-family:Tahoma,sans-serif;background:#fff;color:#26130a}" +
      ".inv-meta-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0 6px}" +
      ".inv-full{width:100%;margin-bottom:6px}" +
      ".inv-textarea{width:100%;min-height:54px;resize:vertical;margin-bottom:6px}" +
      ".inv-warn{display:none;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;border-radius:10px;padding:7px 9px;font-size:11px;margin-bottom:6px}" +
      ".inv-actions{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:10px}" +
      ".inv-btn{border:0;border-radius:11px;padding:10px;font-weight:bold;font-size:11.5px;cursor:pointer;font-family:Tahoma,sans-serif;color:#fff;text-decoration:none;text-align:center}" +
      ".inv-bale{background:#0284c7}.inv-copy{background:#15803d}.inv-png{background:#d97706}.inv-clear{background:#7f1d1d}";
    document.head.appendChild(style);

    var savedMeta = loadMeta();
    var wrap = document.createElement("div");
    wrap.id = "simorghInvoiceBackdrop";
    wrap.innerHTML =
      '<div id="simorghInvoiceCard">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
          '<strong style="font-size:14px">فاکتور سفارش سیمرغ</strong>' +
          '<button type="button" id="invCloseBtn" style="border:0;background:#2b1409;color:#fff;border-radius:9px;padding:5px 10px;cursor:pointer">بستن</button>' +
        '</div>' +
        '<div id="invItemsList"></div>' +
        '<div class="inv-meta-grid">' +
          '<input type="text" id="invCustomerName" class="inv-input" placeholder="نام و نام خانوادگی" value="' + (savedMeta.name || "").replace(/"/g, "&quot;") + '" />' +
          '<input type="tel" id="invCustomerPhone" class="inv-input" placeholder="شماره تماس (مثال: 0912...)" value="' + (savedMeta.phone || "").replace(/"/g, "&quot;") + '" />' +
        '</div>' +
        '<select id="invDeliveryType" class="inv-input inv-full">' +
          '<option value="حضوری"' + (savedMeta.delivery === "حضوری" ? " selected" : "") + '>تحویل حضوری (تهرانپارس، خ جشنواره، پلاک ۴۸)</option>' +
          '<option value="پیک تهرانپارس"' + (savedMeta.delivery === "پیک تهرانپارس" ? " selected" : "") + '>ارسال با پیک تهرانپارس</option>' +
        '</select>' +
        '<input type="text" id="invCustomerAddress" class="inv-input inv-full" placeholder="آدرس تحویل (کوچه، پلاک، طبقه، واحد)" value="' + (savedMeta.address || "").replace(/"/g, "&quot;") + '" />' +
        '<textarea id="invOrderNote" class="inv-textarea" placeholder="توضیحات تکمیلی (مثلاً زمان تحویل یا آسیاب سفارشی)">' + (savedMeta.note || "") + '</textarea>' +
        '<div id="invWarnLine" class="inv-warn"></div>' +
        '<div id="invSummaryLine" style="font-size:11.5px;font-weight:bold;color:#6b421d;margin-bottom:6px"></div>' +
        '<div class="inv-actions">' +
          '<a id="invSendBaleBtn" class="inv-btn inv-bale" target="_blank" rel="noopener noreferrer">ارسال در بله</a>' +
          '<button type="button" id="invCopyBtn" class="inv-btn inv-copy">کپی متن بله</button>' +
          '<button type="button" id="invPngBtn" class="inv-btn inv-png">دانلود PNG فاکتور</button>' +
          '<button type="button" id="invClearBtn" class="inv-btn inv-clear">پاک کردن فاکتور</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrap);

    function closeModal() {
      readFormMeta();
      wrap.classList.remove("open");
      emitCartChange(loadItems());
    }

    wrap.addEventListener("click", function (e) { if (e.target === wrap) closeModal(); });
    document.getElementById("invCloseBtn").addEventListener("click", closeModal);
    document.getElementById("invClearBtn").addEventListener("click", function () { saveItems([]); renderModal(); });

    document.getElementById("invSendBaleBtn").addEventListener("click", function (e) {
      var items = loadItems();
      var meta = readFormMeta();
      if (!items.length) { e.preventDefault(); return alert("فاکتور خالی است."); }
      validateDeliveryMeta(meta);
    });

    document.getElementById("invCopyBtn").addEventListener("click", function () {
      var items = loadItems();
      if (!items.length) return alert("فاکتور خالی است.");
      var meta = readFormMeta();
      validateDeliveryMeta(meta);
      var txt = buildInvoiceText(items, meta);
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(function () {});
      var btn = this;
      btn.textContent = "کپی شد ✓";
      setTimeout(function () { btn.textContent = "کپی متن بله"; }, 1600);
    });

    document.getElementById("invPngBtn").addEventListener("click", function () {
      var items = loadItems();
      if (!items.length) return alert("فاکتور خالی است.");
      var meta = readFormMeta();
      validateDeliveryMeta(meta);
      var lines = buildInvoiceText(items, meta).split("\n");
      var canvas = document.createElement("canvas");
      canvas.width = 760;
      canvas.height = Math.max(400, 120 + lines.length * 36);
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fffdf9";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = "#d9b382";
      ctx.lineWidth = 4;
      ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);
      ctx.fillStyle = "#26130a";
      ctx.font = "bold 21px Tahoma, sans-serif";
      ctx.textAlign = "right";
      lines.forEach(function (ln, idx) { ctx.fillText(ln, canvas.width - 42, 66 + idx * 34); });
      var a = document.createElement("a");
      a.download = "simorgh-invoice.png";
      a.href = canvas.toDataURL("image/png");
      a.click();
    });
  }

  function renderModal() {
    ensureModal();
    var items = loadItems();
    var listEl = document.getElementById("invItemsList");
    var sumEl = document.getElementById("invSummaryLine");
    var baleBtn = document.getElementById("invSendBaleBtn");
    var addrInput = document.getElementById("invCustomerAddress");
    var totalKg = 0;

    if (!items.length) {
      listEl.innerHTML = '<div style="text-align:center;padding:18px;color:#6f5640">هنوز موردی به فاکتور اضافه نشده است.</div>';
      sumEl.textContent = "";
      baleBtn.href = "https://ble.ir/" + BALE_HANDLE;
      return;
    }

    listEl.innerHTML = items.map(function (it, i) {
      var ctrl = it.weightKg
        ? '<select data-w="' + i + '">' + [0.5, 1, 1.5, 2, 3, 5].map(function (w) {
            return '<option value="' + w + '"' + (Number(it.weightKg) === w ? " selected" : "") + '>' + w + ' کیلو</option>';
          }).join("") + '</select>' +
          '<select data-g="' + i + '">' + ["دان کامل", "اسپرسو", "ترک / یزدی", "فرنچ‌پرس"].map(function (g) {
            return '<option value="' + g + '"' + (it.grind === g ? " selected" : "") + '>' + g + '</option>';
          }).join("") + '</select>'
        : '<button type="button" data-qdec="' + i + '">-</button>' +
          '<span style="font-size:11px;color:#6f5640;padding:0 4px">تعداد: ' + (it.qty || 1) + '</span>' +
          '<button type="button" data-qinc="' + i + '">+</button>';
      if (it.weightKg) totalKg += Number(it.weightKg) || 0;
      return '<div class="inv-row"><div class="inv-top"><span>' + (i + 1) + '. ' + it.name + '</span><button type="button" data-rm="' + i + '" style="border:0;background:#fee2e2;color:#991b1b;border-radius:7px;padding:3px 8px;cursor:pointer">حذف</button></div><div class="inv-controls">' + ctrl + '</div></div>';
    }).join("");

    sumEl.textContent = "تعداد ردیف: " + items.length + (totalKg > 0 ? " | جمع وزن فله: " + formatKg(totalKg) + " کیلو" : "");

    listEl.querySelectorAll("[data-rm]").forEach(function (b) {
      b.addEventListener("click", function () { var arr = loadItems(); arr.splice(Number(b.getAttribute("data-rm")), 1); saveItems(arr); renderModal(); });
    });
    listEl.querySelectorAll("[data-w]").forEach(function (s) {
      s.addEventListener("change", function () { var arr = loadItems(); arr[Number(s.getAttribute("data-w"))].weightKg = Number(s.value); saveItems(arr); renderModal(); });
    });
    listEl.querySelectorAll("[data-g]").forEach(function (s) {
      s.addEventListener("change", function () { var arr = loadItems(); arr[Number(s.getAttribute("data-g"))].grind = s.value; saveItems(arr); renderModal(); });
    });
    listEl.querySelectorAll("[data-qinc]").forEach(function (b) {
      b.addEventListener("click", function () { var arr = loadItems(); var idx = Number(b.getAttribute("data-qinc")); arr[idx].qty = (Number(arr[idx].qty) || 1) + 1; saveItems(arr); renderModal(); });
    });
    listEl.querySelectorAll("[data-qdec]").forEach(function (b) {
      b.addEventListener("click", function () {
        var arr = loadItems();
        var idx = Number(b.getAttribute("data-qdec"));
        var next = (Number(arr[idx].qty) || 1) - 1;
        if (next <= 0) arr.splice(idx, 1); else arr[idx].qty = next;
        saveItems(arr);
        renderModal();
      });
    });

    function refreshMetaAndLink() {
      var meta = readFormMeta();
      if (addrInput) {
        addrInput.style.borderColor = meta.delivery === "پیک تهرانپارس" ? "#d97706" : "#dfc6a2";
      }
      validateDeliveryMeta(meta);
      var txt = buildInvoiceText(items, meta);
      baleBtn.href = "https://ble.ir/" + BALE_HANDLE + "?text=" + encodeURIComponent(txt);
    }

    refreshMetaAndLink();
    ["invCustomerName", "invCustomerPhone", "invCustomerAddress", "invOrderNote"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.oninput = refreshMetaAndLink;
    });
    var delEl = document.getElementById("invDeliveryType");
    if (delEl) delEl.onchange = refreshMetaAndLink;
  }

  document.addEventListener("click", function (e) {
    var addBtn = e.target.closest("[data-add-invoice]");
    if (addBtn) {
      addItem(addBtn.getAttribute("data-item-id") || addBtn.getAttribute("data-item-name"), addBtn.getAttribute("data-item-name") || "محصول سیمرغ");
      addBtn.classList.add("added");
      var old = addBtn.textContent;
      addBtn.textContent = "اضافه شد ✓";
      setTimeout(function () { addBtn.classList.remove("added"); addBtn.textContent = old; }, 1100);
      return;
    }
    if (e.target.closest("[data-open-invoice]")) {
      renderModal();
      document.getElementById("simorghInvoiceBackdrop").classList.add("open");
    }
  });

  window.addEventListener("storage", function (e) {
    if (!e || e.key === STORAGE_KEY) updateBadges();
  });

  updateBadges();
})();
