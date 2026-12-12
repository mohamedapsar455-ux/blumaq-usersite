import { useEffect, useState } from 'react';
import api from '@/api/client';

let cache = null;

export default function useHomepageData() {
  const [data, setData] = useState(cache || { trending: [] });
  const [loading, setLoading] = useState(!cache);

  useEffect(() => {
    if (cache) return;
    let cancelled = false;

    async function load() {
      try {
        const homeRes = await api.get('/homepage');
        const home = homeRes.data?.data || homeRes.data || {};
        const result = { trending: home.trending || [] };

        if (!cancelled) {
          cache = result;
          setData(result);
          setLoading(false);
        }
      } catch {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, []);

  return { ...data, loading };
}
