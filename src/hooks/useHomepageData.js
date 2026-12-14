import useStoreRefresh from './useStoreRefresh';
import { useEffect, useState } from 'react';
import api from '@/api/client';
import { getHomepage } from '@/api/siteRequests';

let cache = null;
let expires = 0;

export default function useHomepageData() {
  const [data, setData] = useState(cache || { trending: [] });
  const [loading, setLoading] = useState(!cache);

  const revision = useStoreRefresh();

  useEffect(() => {
    if (cache && Date.now() < expires && !revision) return;
    let cancelled = false;

    async function load() {
      try {
        const homeRes = await getHomepage().catch(() => null);
        const home = homeRes?.data?.data || homeRes?.data;
        let trending = Array.isArray(home?.trending) ? home.trending : [];
        if (!trending.length && !cancelled) {
          const params = new URLSearchParams({ sort: 'featured', limit: '14' });
          params.append('tag', 'Bestseller');
          params.append('tag', 'New');
          const response = await api.get('/products', { params });
          trending = Array.isArray(response.data?.data) ? response.data.data : [];
        }
        const result = { trending };

        if (!cancelled) {
          cache = result;
          expires = Date.now() + 30000;
          setData(result);
          setLoading(false);
        }
      } catch {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [revision]);

  return { ...data, loading };
}
