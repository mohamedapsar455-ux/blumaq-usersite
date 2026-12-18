export const POLICY_PAGES = {
  '/terms-and-conditions': { type: 'terms-condition', title: 'Terms & Conditions' },
  '/privacy-policy': { type: 'privacy-policy', title: 'Privacy Policy' },
  '/shipping-and-return': { type: 'shipping-and-return', title: 'Shipping & Returns' },
  '/csr-policy': { type: 'csr-policy', title: 'CSR Policy' },
};

// Plain text from the admin: blank lines split sections; a short first line without a full stop is a heading.
export function policyBlocks(text) {
  return String(text || '').replace(/\r\n?/g, '\n').split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean).map((block) => {
    const [first, ...rest] = block.split('\n');
    const heading = first.trim().length <= 80 && !/[.:;,]$/.test(first.trim());
    return heading && (rest.length || block.length <= 80)
      ? { heading: first.trim(), body: rest.join('\n').trim() }
      : { heading: '', body: block };
  });
}
