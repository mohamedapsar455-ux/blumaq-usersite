import { storage } from '@/utils/storage';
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

// Signed-in customers send enquiries through their account so they appear under Account > Enquiry Status
// (the session cookie is only sent to /customer). Guests use the public endpoint.
export function enquiryPath(type) {
  return storage.get('user', null) ? `/customer/enquiries/submit/${type}` : `/enquiries/${type}`;
}
