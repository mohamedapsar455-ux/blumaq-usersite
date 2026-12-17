import { cleanup, render, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CategoryPage from './CategoryPage.jsx';

vi.mock('@/hooks/useSiteData', () => ({
  default: () => ({
    categories: [{ _id: 'c1', name: 'Bangles', slug: 'bangles', productCount: 6 }],
    tags: [
      { _id: 't1', name: 'New Year', showInNav: true, productCount: 4 },
      { _id: 't2', name: 'Hidden Tag', showInNav: false, productCount: 3 },
      { _id: 't3', name: 'Empty Tag', showInNav: true, productCount: 0 },
    ],
    categoriesLoading: false,
    settings: null,
  }),
}));

afterEach(cleanup);

describe('CategoryPage (mobile Category tab)', () => {
  it('lists header tags with the categories, linking to the tag shop page', () => {
    const { container } = render(<MemoryRouter><CategoryPage /></MemoryRouter>);
    const list = within(container.querySelector('.catlist'));
    const row = list.getByRole('heading', { level: 3, name: 'New Year' });
    expect(row.querySelector('a').getAttribute('href')).toBe('/shop?tag=New%20Year');
    expect(list.getByText('4 designs')).toBeTruthy();
    expect(list.queryByRole('heading', { level: 3, name: 'Hidden Tag' })).toBeNull();
    expect(list.queryByRole('heading', { level: 3, name: 'Empty Tag' })).toBeNull();
  });
});
