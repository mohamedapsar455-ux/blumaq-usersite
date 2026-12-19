import { create } from 'zustand';
import { storage } from '@/utils/storage';
import api from '@/api/client';

// Random ID for visitors who are not signed in, so their wishlist counts in the admin report.
function guestId() {
  let id = storage.get('wish_guest', '');
  if (!/^[A-Za-z0-9-]{20,80}$/.test(id)) {
    id = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    storage.set('wish_guest', id);
  }
  return id;
}

let syncTimer;
async function persist(items) {
  try {
    const products = (await Promise.all(items.map(async (code) => {
      try { return (await api.get(`/products/${encodeURIComponent(code)}`)).data?.data?._id; }
      catch { return null; }
    }))).filter(Boolean);
    try {
      await api.put('/customer/wishlist', { products });
    } catch (error) {
      // Not signed in: save it as an anonymous wishlist instead.
      if (error?.response?.status === 401) await api.put('/customer/wishlist/guest', { guestId: guestId(), products });
    }
  } catch { /* The wishlist stays on this device; the next change retries. */ }
}
function queuePersist(items) {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => { persist(items); }, 250);
}

const useWishlistStore = create((set, get) => ({
  items: storage.get('wish', []),

  toggle(code) {
    set((state) => {
      const idx = state.items.indexOf(code);
      let items;
      let added;
      if (idx > -1) {
        items = state.items.filter((c) => c !== code);
        added = false;
      } else {
        items = [code, ...state.items];
        added = true;
      }
      storage.set('wish', items);
      queuePersist(items);
      return { items, _lastAction: added ? 'added' : 'removed' };
    });
    return get()._lastAction === 'added';
  },

  has(code) {
    return get().items.includes(code);
  },

  async syncRemote() {
    try {
      const response = await api.get('/customer/wishlist');
      const remote = (response.data?.data || []).map((row) => row.product?.sku || row.product?.slug).filter(Boolean);
      const merged = [...new Set([...get().items, ...remote])];
      storage.set('wish', merged);
      set({ items: merged });
      queuePersist(merged);
      // Now saved on the account, so drop the anonymous copy to avoid counting it twice.
      api.put('/customer/wishlist/guest', { guestId: guestId(), products: [] }).catch(() => {});
      return true;
    } catch { return false; }
  },
}));

export default useWishlistStore;

// Send wishlists saved before this sync existed (once per page load).
if (typeof window !== 'undefined') {
  const saved = useWishlistStore.getState().items;
  if (saved.length) setTimeout(() => queuePersist(useWishlistStore.getState().items), 3000);
}
