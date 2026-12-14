import useStoreRefresh from './useStoreRefresh';
import { useEffect, useState } from 'react';
import { getCategories, getHomepage } from '@/api/siteRequests';
import { FALLBACK_CATEGORIES } from '@/utils/fallbackData';

let cache = null;
let expires = 0;

function parseDecimal(val) {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  if (val.$numberDecimal) return parseFloat(val.$numberDecimal);
  return parseFloat(val) || 0;
}

function mapCategory(c) {
  return {
    _id: c._id,
    name: c.name,
    slug: c.slug,
    productCount: c.stats?.productCount ?? c.productCount ?? 0,
    minPricePaise: c.stats?.minPricePaise ?? 0,
    thumbImage: c.thumbImage,
    homeImage: c.homeImage,
    bannerImage: c.bannerImage,
    lifestyleImage: c.lifestyleImage,
    reelVideo: c.reelVideo,
    showOnHome: c.showOnHome,
    featuredProducts: c.featuredProducts,
    homeTileSize: c.homeTileSize,
    displayOrder: c.displayOrder,
  };
}

function mapRates(ratesArr) {
  if (!ratesArr || ratesArr.length === 0) return null;
  const map = {};
  ratesArr.forEach((r) => {
    const key = `${r.metal}${r.karat || ''}`;
    map[key] = parseDecimal(r.ratePerG);
  });
  const eff = ratesArr[0]?.effectiveFrom;
  const dateStr = eff ? new Date(eff).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '';
  return {
    gold24: map.gold24 || 0,
    gold22: map.gold22 || 0,
    gold18: map.gold18 || 0,
    silver: map.silver0 || map.silver || 0,
    date: dateStr,
  };
}

function readHomepage(response) {
  const homepage = response.data?.data || response.data || {};
  const ann = homepage.announcement;
  const announcements = ann?.items
    ? ann.items
    : ann?.text
      ? ann.text.split(' · ').map((t) => t.trim()).filter(Boolean)
      : [];
  return { rates: mapRates(homepage.rates), announcements, settings: homepage };
}

export default function useSiteData() {
  const [data, setData] = useState(cache || { categories: [], rates: null, announcements: [], settings: null });
  const [categoriesLoading, setCategoriesLoading] = useState(!cache);
  const [loading, setLoading] = useState(!cache);

  const revision = useStoreRefresh();

  useEffect(() => {
    if (cache && Date.now() < expires && !revision) return;
    let cancelled = false;
    function publish(partial) {
      if (!cancelled) setData(previous => ({ ...previous, ...partial }));
      return partial;
    }

    const categories = getCategories().then(response => {
      const raw = response.data?.data || response.data;
      return publish({ categories: Array.isArray(raw) ? raw.map(mapCategory) : [] });
    }).catch(() => {
      if (!cache) publish({ categories: FALLBACK_CATEGORIES.map(c => ({ ...c, _id: c.slug, showOnHome: true })) });
    }).finally(() => { if (!cancelled) setCategoriesLoading(false); });
    const homepage = getHomepage().then(readHomepage).then(publish).catch(() => undefined);

    Promise.all([categories, homepage]).then(([catalogue, home]) => {
      if (cancelled) return;
      if (catalogue && home) {
        cache = { ...catalogue, ...home };
        expires = Date.now() + 30000;
      }
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [revision]);

  return { ...data, categoriesLoading, loading };
}
