const CART_KEY = 'chai_chaska_cart_v1';

export function loadCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCart(items) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function calculateCartSummary(items) {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal =
    Math.round(
      items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0) * 100
    ) / 100;
  return { itemCount, subtotal };
}

const LEGACY_PRODUCT_ALIASES = {
  'normal tea (adrak + elaichi)': 'masala tea',
  'tea + namkeen + biscuit combo': 'tea combo',
};

function normalizeItemName(value) {
  const cleaned = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  return LEGACY_PRODUCT_ALIASES[cleaned] || cleaned;
}

export function reconcileCartWithProducts(cartItems = [], liveProducts = []) {
  if (!Array.isArray(cartItems) || cartItems.length === 0 || !Array.isArray(liveProducts)) {
    return { items: Array.isArray(cartItems) ? cartItems : [], changed: false, unavailableItems: [] };
  }

  const byId = new Map();
  const bySlug = new Map();
  const byName = new Map();

  for (const prod of liveProducts) {
    if (!prod || !prod.id) continue;
    byId.set(String(prod.id), prod);
    if (prod.slug) bySlug.set(String(prod.slug).toLowerCase(), prod);
    const normName = normalizeItemName(prod.name);
    if (normName && !byName.has(normName)) {
      byName.set(normName, prod);
    }
  }

  let changed = false;
  const unavailableItems = [];
  const mergedMap = new Map();

  for (const item of cartItems) {
    const idKey = String(item.id || '');
    const slugKey = String(item.slug || '').toLowerCase();
    const derivedSlug = idKey.startsWith('prod-') ? idKey.slice(5).toLowerCase() : '';
    const match =
      byId.get(idKey) ||
      (slugKey ? bySlug.get(slugKey) : null) ||
      (derivedSlug ? bySlug.get(derivedSlug) : null) ||
      byName.get(normalizeItemName(item.name));

    if (!match || match.is_available === false) {
      const nextUnavailable = true;
      if (item.unavailable !== nextUnavailable) changed = true;
      unavailableItems.push(item.name || 'Unavailable item');
      mergedMap.set(`missing:${idKey || item.name}`, {
        ...item,
        unavailable: nextUnavailable,
      });
      continue;
    }

    const nextPrice = Number(match.price);
    const nextImage = match.image_url || item.image_url || '';
    const nextCat = match.category_name || item.category_name || '';
    const nextSlug = match.slug || '';

    if (
      String(item.id) !== String(match.id) ||
      item.slug !== nextSlug ||
      item.name !== match.name ||
      Number(item.price) !== nextPrice ||
      Boolean(item.unavailable)
    ) {
      changed = true;
    }

    const existing = mergedMap.get(String(match.id));
    if (existing) {
      changed = true;
      existing.quantity = Math.min(50, existing.quantity + Number(item.quantity || 1));
    } else {
      mergedMap.set(String(match.id), {
        id: match.id,
        slug: nextSlug,
        name: match.name,
        price: nextPrice,
        image_url: nextImage,
        category_name: nextCat,
        quantity: Math.min(50, Math.max(1, Number(item.quantity || 1))),
        unavailable: false,
      });
    }
  }

  return {
    items: Array.from(mergedMap.values()),
    changed,
    unavailableItems,
  };
}

export function formatINR(amount) {
  const num = Number(amount || 0);
  return `₹${Number.isInteger(num) ? num : num.toFixed(2)}`;
}
