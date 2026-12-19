// Gold purity rules shared by the product page, quick-add buttons and the cart.
// Admin's purity list wins; products without one offer both 18 KT and 22 KT (matches the backend).
export const karatOf = (value) => {
  const match = String(value || '').match(/(?:^|\D)(18|22)\s*(?:k|kt)?(?:\D|$)/i);
  return match ? Number(match[1]) : null;
};

export function allowedKarats(product) {
  const karats = (product?.purityOptions || [])
    .filter((option) => option?.enabled !== false)
    .map((option) => Number(option.karat))
    .filter((karat) => [18, 22].includes(karat));
  return karats.length ? karats : [18, 22];
}

export function defaultPurity(product) {
  const allowed = allowedKarats(product);
  const preferred = Number(product?.goldKarat) || (/22\s*K/i.test(product?.metalLabel || '') ? 22 : 18);
  return `${allowed.includes(preferred) ? preferred : allowed[0]} KT`;
}

/** Keeps a chosen purity when the product offers it, otherwise falls back to the product's default. */
export function fitPurity(product, purity) {
  return allowedKarats(product).includes(karatOf(purity)) ? purity : defaultPurity(product);
}

const COLOUR_NAMES = { yellow: 'Yellow', rose: 'Rose', white: 'White' };
const colourName = (value) => COLOUR_NAMES[String(value || '').toLowerCase()];

/** Metal colours a product can be ordered in, as Admin set them: its colour list, else its metal type, else all. */
export function allowedColours(product) {
  const list = (product?.metalColourOptions || []).map(colourName).filter(Boolean);
  if (list.length) return [...new Set(list)];
  const own = colourName(product?.metalColour);
  return own ? [own] : Object.values(COLOUR_NAMES);
}

export const defaultColour = (product) => {
  const own = colourName(product?.metalColour);
  const allowed = allowedColours(product);
  return own && allowed.includes(own) ? own : allowed[0];
};
