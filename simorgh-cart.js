(function () {
  var STORAGE_KEY = "simorgh_user_invoice_items_v2";
  var BALE_HANDLE = "simorgh_coffee";

  function loadItems() {
    try {
      var raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (e) { return []; }
  }

  function saveItems(items) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch (e) {}
    updateBadges(items);
  }

  function updateBadges(items) {
    var list = items || loadItems();
    var count = list.length;
    document.querySelectorAll("#simorghCartCount").forEach(function (el) { el.textContent = String(count); });
  }

  function isBulkItem(id, name) {
    var s = (id + " " + name).toLowerCase();
    return /cof-|arabica|robusta|blend|cocoa|nescafe|coffeemate|tea|bulk/.test(s) && !/consult/.test(s);
  }

  function addItem(id, name) {
    var items = loadItems();
    var idx = items.findIndex(function (it) { return it.id === id; });
    if (idx !== -1) {
      if (items[idx].weightKg) items[idx].weightKg = Number((items[idx].weightKg + 0.5).toFixed(1));
      else items[idx].qty = (items[idx].qty || 1) + 1;
    } else {
      items.push(isBulkItem(id, name)
        ? { id: id, name: name, weightKg: 0.5, grind: "دان کامل" }
        : { id: id, name: name, qty: 1 });
    }
    saveItems(items);
  }

  function buildInvoiceText(items, customerName, deliveryType) {
    var totalKg = 0;
    var lines = ["فاکتور سفارش — کلبه چای و قهوه سیمرغ", "تهرانپارس، خ جشنواره، پلاک ۴۸"];
    if (customerName) lines.push("مشتری: " + customerName);
    lines.push("تحویل: " + (deliveryType || "حضوری"));
    lines.push("-------------------");
    items.forEach(function (it, i) {
      if (it.weightKg) {
        totalKg += Number(it.weightKg) || 0;
        lines.push((i + 1) + ". " + it.name + " | " + it.weightKg + " کیلو | " + (it.grind || "دان کامل"));
      } else {
        lines.push((i + 1) + ". " + it.name + " | " + (it.qty || 1) + " عدد");
      }
    });
    lines.push("-------------------");
    lines.push("تعداد اقلام: " + items.length + (totalKg > 0 ? " | مجموع وزن: " + totalKg.toFixed(1) + " کیلو" : ""));
    return lines.join("\n");
  }

  function ensureModal() {
    if (document.getElementById("simorghInvoiceBackdrop")) return;
    var style = document.createElement("style");
    style.textContent =
      "#simorghInvoiceBackdrop{position:fixed;inset:0;background:rgba(24,11,5,.62);display:none;align-items:flex-end;justify-content:center;z-index:5500;padding:10px}" +
      "#simorghInvoiceBackdrop.open{display:flex}" +
      "#simorghInvoiceCard{width:100%;max-width:540px;max-height:86vh;overflow:auto;background:#fffdf9;border:1px solid #e3c89e;border-radius:22px;padding:15px;direction:rtl;font-family:Tahoma,sans-serif;color:#26130a}" +
      ".inv-row{border:1px solid #ead9c1;background:#fffefb;border-radius:14px;padding:10px;margin-bottom:8px;display:flex;flex-direction:column;gap:6px}" +
      ".inv-top{display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:bold;font-size:12px}" +
      ".inv-controls{display:flex;gap:6px;flex-wrap:wrap;align-items:center}" +
      ".inv-controls select,.inv-controls button,.inv-input{border:1px solid #dfc6a2;border-radius:9px;padding:6px 8px;font-size:11px;font-family:Tahoma,sans-serif;background:#fff}" +
      ".inv-meta{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}" +
      ".inv-actions{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:10px}" +
      ".inv-btn{border:0;border-radius:11px;padding:10px;font-weight:bold;font-size:11.5px;cursor:pointer;font-family:Tahoma,sans-serif;color:#fff;text-decoration:none;text-align:center}" +
      ".inv-bale{background:#0284c7}.inv-copy{background:#15803d}.inv-png{background:#d97706}.inv-clear{background:#7f1d1d}";
    document.head.appendChild(style);

    var wrap = document.createElement("div");
    wrap.id = "simorghInvoiceBackdrop";
    wrap.innerHTML =
      '<div id="simorghInvoiceCard">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
          '<strong style="font-size:14px">فاکتور سفارش سیمرغ</strong>' +
          '<button type="button" id="invCloseBtn" style="border:0;background:#2b1409;color:#fff;border-radius:9px;padding:5px 10px;cursor:pointer">بستن</button>' +
        '</div>' +
        '<div id="invItemsList"></div>' +
        '<div class="inv-meta">' +
          '<input type="text" id="invCustomerName" class="inv-input" placeholder="نام مشتری (اختیاری)" />' +
          '<select id="invDeliveryType" class="inv-input"><option value="حضوری">تحویل حضوری</option><option value="پیک تهرانپارس">پیک تهرانپارس</option></select>' +
        '</div>' +
        '<div id="invSummaryLine" style="font-size:11.5px;font-weight:bold;color:#6b421d;margin-bottom:6px"></div>' +
        '<div class="inv-actions">' +
          '<a id="invSendBaleBtn" class="inv-btn inv-bale" target="_blank" rel="noopener noreferrer">ارسال در بله</a>' +
          '<button type="button" id="invCopyBtn" class="inv-btn inv-copy">کپی متن بله</button>' +
          '<button type="button" id="invPngBtn" class="inv-btn inv-png">دانلود PNG فاکتور</button>' +
          '<button type="button" id="invClearBtn" class="inv-btn inv-clear">پاک کردن فاکتور</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrap);

    wrap.addEventListener("click", function (e) { if (e.target === wrap) wrap.classList.remove("open"); });
    document.getElementById("invCloseBtn").addEventListener("click", function () { wrap.classList.remove("open"); });
    document.getElementById("invClearBtn").addEventListener("click", function () { saveItems([]); renderModal(); });

    document.getElementById("invCopyBtn").addEventListener("click", function () {
      var items = loadItems();
      if (!items.length) return alert("فاکتور خالی است.");
      var txt = buildInvoiceText(items, document.getElementById("invCustomerName").value.trim(), document.getElementById("invDeliveryType").value);
      navigator.clipboard && navigator.clipboard.writeText && navigator.clipboard.writeText(txt).catch(function () {});
      this.textContent = "کپی شد ✓";
      var btn = this;
      setTimeout(function () { btn.textContent = "کپی متن بله"; }, 1600);
    });

    document.getElementById("invPngBtn").addEventListener("click", function () {
      var items = loadItems();
      if (!items.length) return alert("فاکتور خالی است.");
      var lines = buildInvoiceText(items, document.getElementById("invCustomerName").value.trim(), document.getElementById("invDeliveryType").value).split("\n");
      var canvas = document.createElement("canvas");
      canvas.width = 720;
      canvas.height = Math.max(360, 110 + lines.length * 36);
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fffdf9";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = "#d9b382";
      ctx.lineWidth = 4;
      ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);
      ctx.fillStyle = "#26130a";
      ctx.font = "bold 22px Tahoma, sans-serif";
      ctx.textAlign = "right";
      lines.forEach(function (ln, idx) { ctx.fillText(ln, canvas.width - 44, 68 + idx * 34); });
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
        : '<span style="font-size:11px;color:#6f5640">تعداد: ' + (it.qty || 1) + '</span>';
      if (it.weightKg) totalKg += Number(it.weightKg) || 0;
      return '<div class="inv-row"><div class="inv-top"><span>' + (i + 1) + '. ' + it.name + '</span><button type="button" data-rm="' + i + '" style="border:0;background:#fee2e2;color:#991b1b;border-radius:7px;padding:3px 8px;cursor:pointer">حذف</button></div><div class="inv-controls">' + ctrl + '</div></div>';
    }).join("");

    sumEl.textContent = "تعداد اقلام: " + items.length + (totalKg > 0 ? " | جمع وزن فله: " + totalKg.toFixed(1) + " کیلو" : "");

    listEl.querySelectorAll("[data-rm]").forEach(function (b) {
      b.addEventListener("click", function () { var arr = loadItems(); arr.splice(Number(b.getAttribute("data-rm")), 1); saveItems(arr); renderModal(); });
    });
    listEl.querySelectorAll("[data-w]").forEach(function (s) {
      s.addEventListener("change", function () { var arr = loadItems(); arr[Number(s.getAttribute("data-w"))].weightKg = Number(s.value); saveItems(arr); renderModal(); });
    });
    listEl.querySelectorAll("[data-g]").forEach(function (s) {
      s.addEventListener("change", function () { var arr = loadItems(); arr[Number(s.getAttribute("data-g"))].grind = s.value; saveItems(arr); renderModal(); });
    });

    function refreshBaleLink() {
      var txt = buildInvoiceText(items, document.getElementById("invCustomerName").value.trim(), document.getElementById("invDeliveryType").value);
      baleBtn.href = "https://ble.ir/" + BALE_HANDLE + "?text=" + encodeURIComponent(txt);
    }
    refreshBaleLink();
    document.getElementById("invCustomerName").oninput = refreshBaleLink;
    document.getElementById("invDeliveryType").onchange = refreshBaleLink;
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

  updateBadges();
})();
