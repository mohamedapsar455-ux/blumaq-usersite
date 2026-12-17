import useStoreRefresh from './useStoreRefresh';
import { useEffect, useState } from 'react';
import { getCategories, getHomepage } from '@/api/siteRequests';
import api from '@/api/client';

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
  const dates = {};
  ratesArr.forEach((r) => {
    const key = `${r.metal}${r.karat || ''}`;
    map[key] = parseDecimal(r.ratePerG);
    if (r.effectiveFrom) dates[key] = new Date(r.effectiveFrom).toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
    });
  });
  return {
    gold24: map.gold24 || 0,
    gold22: map.gold22 || 0,
    gold18: map.gold18 || 0,
    gold22Date: dates.gold22 || '',
    gold18Date: dates.gold18 || '',
    silver: map.silver0 || map.silver || 0,
    date: dates.gold22 || dates.gold18 || '',
  };
}

// Latest rate per diamond quality, shown after the gold rates in the header ticker.
function mapDiamondRates(list) {
  if (!Array.isArray(list)) return [];
  return list.map((rate) => ({
    quality: String(rate.quality || '').trim(),
    ratePerCt: parseDecimal(rate.ratePerCt),
    date: rate.effectiveFrom ? new Date(rate.effectiveFrom).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '',
  })).filter((rate) => rate.quality && rate.ratePerCt > 0);
}

function readHomepage(response) {
  const homepage = response.data?.data || response.data || {};
  const ann = homepage.announcement;
  const announcements = ann?.items
    ? ann.items
    : ann?.text
      ? ann.text.split(' · ').map((t) => t.trim()).filter(Boolean)
      : [];
  const rates = mapRates(homepage.rates);
  if (rates) rates.diamonds = mapDiamondRates(homepage.diamondRates);
  return { rates, announcements, settings: homepage };
}

export default function useSiteData() {
  const [data, setData] = useState(cache || { categories: [], tags: [], rates: null, announcements: [], settings: null, ticker: null });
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
      if (!cache) publish({ categories: [] });
    }).finally(() => { if (!cancelled) setCategoriesLoading(false); });
    const homepage = getHomepage().then(readHomepage).then(publish).catch(() => undefined);
    // Admin-managed tags (Bridal, Bestseller, …): listed like categories and used for tag page banners.
    const tags = api.get('/tags').then((response) => publish({ tags: Array.isArray(response.data?.data) ? response.data.data : [] }))
      .catch(() => (cache ? undefined : publish({ tags: [] })));
    const customSettings = api.get('/custom-jewellery/settings').then((response) => publish({ ticker: response.data?.data?.ticker || null })).catch(() => publish({ ticker: null }));

    Promise.all([categories, homepage, customSettings, tags]).then(([catalogue, home, custom, tagList]) => {
      if (cancelled) return;
      if (catalogue && home) {
        cache = { ...catalogue, ...home, ...custom, ...tagList };
        expires = Date.now() + 30000;
      }
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [revision]);

  return { ...data, categoriesLoading, loading };
}
