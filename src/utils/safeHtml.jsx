import { createElement, Fragment } from 'react';
import { Link } from 'react-router-dom';

// Renders blog HTML through an allow-list: only these tags survive, no attributes except a checked link
// address, and never raw HTML. Anything else keeps its text and drops its markup.
const TAGS = { p: 'p', h1: 'h2', h2: 'h2', h3: 'h3', h4: 'h4', h5: 'h4', h6: 'h4', strong: 'strong', b: 'strong', em: 'em', i: 'em', u: 'u',
  ul: 'ul', ol: 'ol', li: 'li', br: 'br', blockquote: 'blockquote' };
const SITE = /^https?:\/\/(?:www\.)?blumaqdiamonds\.com(\/[^\s]*)?$/i;

function linkProps(href) {
  const value = String(href || '').trim();
  const internal = value.match(SITE);
  if (internal) return { to: internal[1] || '/' };
  if (value.startsWith('/') && !value.startsWith('//')) return { to: value };
  if (/^(https?:|mailto:|tel:)/i.test(value)) return { href: value, target: '_blank', rel: 'noopener noreferrer' };
  return null;
}

function toReact(node, key) {
  if (node.nodeType === 3) return node.textContent;
  if (node.nodeType !== 1) return null;
  const tag = node.tagName.toLowerCase();
  const children = Array.from(node.childNodes, (child, index) => toReact(child, index));
  if (tag === 'a') {
    const props = linkProps(node.getAttribute('href'));
    if (!props) return createElement(Fragment, { key }, ...children);
    return props.to ? createElement(Link, { key, to: props.to }, ...children) : createElement('a', { key, ...props }, ...children);
  }
  if (tag === 'script' || tag === 'style' || tag === 'iframe') return null;
  const mapped = TAGS[tag];
  if (!mapped) return createElement(Fragment, { key }, ...children);
  if (mapped === 'br') return createElement('br', { key });
  return createElement(mapped, { key }, ...children);
}

export default function SafeHtml({ html, className }) {
  const doc = new DOMParser().parseFromString(`<body>${html || ''}</body>`, 'text/html');
  return <div className={className}>{Array.from(doc.body.childNodes, (node, index) => toReact(node, index))}</div>;
}
