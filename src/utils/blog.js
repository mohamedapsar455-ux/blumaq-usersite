export const blogDate = (value) => (value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '');

// Sets the page's meta description, creating the tag when the page has none.
export function setMetaDescription(text) {
  let tag = document.querySelector('meta[name="description"]');
  if (!tag) { tag = document.createElement('meta'); tag.setAttribute('name', 'description'); document.head.appendChild(tag); }
  const previous = tag.getAttribute('content');
  tag.setAttribute('content', text || '');
  return () => { if (previous == null) tag.removeAttribute('content'); else tag.setAttribute('content', previous); };
}
