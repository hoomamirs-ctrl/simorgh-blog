function emitCartChange(items) {
  try {
    window.dispatchEvent(new CustomEvent("simorgh:cart-change", { detail: { items: items || loadItems() } }));
  } catch (e) {}
}

function saveItems(items) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch (e) {}
  updateBadges(items);
  emitCartChange(items);
}

function updateBadges(items) {
  var list = items || loadItems();
  var totalKg = 0;
  var totalUnits = 0;
  var hasWeight = false;

  list.forEach(function (it) {
    if (it && it.weightKg) {
      hasWeight = true;
      totalKg += Number(it.weightKg) || 0;
    } else {
      totalUnits += Number(it.qty) || 1;
    }
  });

  // اگر اقلام وزنی داریم مجموع کیلو را نشان بده، وگرنه تعداد اقلام
  var label = list.length === 0
    ? "0"
    : (hasWeight && totalUnits === 0
        ? totalKg.toFixed(1).replace(/\.0$/, "") + "kg"
        : String(list.length) + (totalKg > 0 ? " • " + totalKg.toFixed(1).replace(/\.0$/, "") + "kg" : ""));

  document.querySelectorAll("#simorghCartCount").forEach(function (el) {
    el.textContent = label;
  });
}
