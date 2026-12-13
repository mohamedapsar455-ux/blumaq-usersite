import api from './client';

// Share concurrent reads across the layout, page and product rail.
// Forget settled requests so a failed load can be retried.
function sharedRead(path) {
  let pending;
  return () => {
    if (!pending) {
      pending = api.get(path).finally(() => { pending = null; });
    }
    return pending;
  };
}

export const getCategories = sharedRead('/categories');
export const getHomepage = sharedRead('/homepage');
