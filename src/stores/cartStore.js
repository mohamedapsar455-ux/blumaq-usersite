import { create } from 'zustand';
import { storage } from '@/utils/storage';

function normalizeCartItem(item) {
  const normalized = {
    ...item,
    pur: item.pur || '18 KT',
    size: item.size || '',
    col: item.col || 'Yellow',
    diamondQuality: item.diamondQuality || 'EF-VVS',
  };
  normalized.k = [normalized.c, normalized.pur, normalized.size, normalized.col, normalized.diamondQuality].join('|');
  return normalized;
}

const initialItems = storage.get('cart', []).filter((item) => item?.c).map(normalizeCartItem);
storage.set('cart', initialItems);
const EXPLICIT_CART_CLEAR = 'cartExplicitlyCleared';

const useCartStore = create((set, get) => ({
  items: initialItems,

  replaceItems(items) {
    const safe = Array.isArray(items) ? items.filter((item) => item?.c).map(normalizeCartItem) : [];
    storage.set('cart', safe);
    storage.set(EXPLICIT_CART_CLEAR, safe.length === 0);
    set({ items: safe });
  },

  addItem(code, options = {}) {
    const { pur = '18 KT', size = '', col = 'Yellow', diamondQuality = 'EF-VVS' } = options;
    const item = normalizeCartItem({ c: code, pur, size, col, diamondQuality, q: 1 });
    const key = item.k;
    set((state) => {
      const items = [...state.items];
      const existing = items.find((i) => i.k === key);
      if (existing) {
        existing.q++;
      } else {
        items.push(item);
      }
      storage.set('cart', items);
      storage.set(EXPLICIT_CART_CLEAR, false);
      return { items };
    });
  },

  updateQty(key, qty) {
    set((state) => {
      const items = qty <= 0
        ? state.items.filter((i) => i.k !== key)
        : state.items.map((i) => (i.k === key ? { ...i, q: qty } : i));
      storage.set('cart', items);
      storage.set(EXPLICIT_CART_CLEAR, items.length === 0);
      return { items };
    });
  },

  removeItem(key) {
    set((state) => {
      const items = state.items.filter((i) => i.k !== key);
      storage.set('cart', items);
      storage.set(EXPLICIT_CART_CLEAR, items.length === 0);
      return { items };
    });
  },

  clearCart() {
    storage.set('cart', []);
    storage.set(EXPLICIT_CART_CLEAR, true);
    set({ items: [] });
  },

  get totalQty() {
    return get().items.reduce((a, i) => a + i.q, 0);
  },
}));

export default useCartStore;
