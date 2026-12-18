import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import SafeHtml from './safeHtml';

describe('SafeHtml', () => {
  it('keeps article formatting and drops anything unsafe', () => {
    const html = '<h2><strong>Care</strong></h2><p onclick="x()">Clean <a href="https://blumaqdiamonds.com/category/rings">rings</a> &amp; <a href="javascript:alert(1)">bad</a></p>'
      + '<script>alert(1)</script><img src=x onerror="alert(1)"><ul><li>One</li></ul><a href="https://example.com/x">out</a>';
    const { container } = render(<MemoryRouter><SafeHtml html={html} /></MemoryRouter>);
    expect(container.querySelector('h2').textContent).toBe('Care');
    expect(container.querySelector('a[href="/category/rings"]').textContent).toBe('rings');
    expect(container.innerHTML).not.toMatch(/script|onclick|onerror|javascript:|<img/);
    expect(container.textContent).toContain('bad');
    expect(container.querySelector('a[href="https://example.com/x"]').getAttribute('rel')).toBe('noopener noreferrer');
    expect(container.querySelector('li').textContent).toBe('One');
  });
});
