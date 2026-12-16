// Instagram reels are shown through Instagram's own embed player (the admin saves a
// canonical https://www.instagram.com/reel/<code>/ link; the backend validates it).
const INSTAGRAM_POST = /^https:\/\/(?:www\.)?instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(reels?|p|tv)\/([A-Za-z0-9_-]{5,40})\/?(?:[?#].*)?$/;

export function instagramEmbedUrl(url) {
  const match = String(url || '').trim().match(INSTAGRAM_POST);
  if (!match) return null;
  const [, kind, code] = match;
  return `https://www.instagram.com/${kind === 'reels' ? 'reel' : kind}/${code}/embed/`;
}
