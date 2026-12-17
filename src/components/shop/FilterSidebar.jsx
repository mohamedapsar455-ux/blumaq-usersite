import { METALS, PRICE_RANGES, TAGS } from './filterOptions.js';

// Categories are separate pages (/category/:slug), so they are not a filter here.
export default function FilterSidebar({ filters, facets, onFilterChange, tags = [] }) {
  // Admin-managed tags (falls back to the original six), plus any tag already chosen in the URL.
  const tagNames = [...new Set([...(tags.length ? tags : TAGS), ...filters.tag])];
  return (
    <>
      <div className="sh5">Filter by</div>

      <FilterGroup
        title="Price"
        items={PRICE_RANGES.map((r) => ({ ...r, count: facets.price?.[r.key] }))}
        activeValues={filters.price}
        onToggle={(v) => onFilterChange('price', v)}
      />

      <FilterGroup
        title="Metal"
        items={METALS.map((m) => ({ key: m, label: m, count: facets.metal && (facets.metal[m] ?? 0) }))}
        activeValues={filters.metal}
        onToggle={(v) => onFilterChange('metal', v)}
      />

      <FilterGroup
        title="Collection"
        items={tagNames.map((t) => ({ key: t, label: t, count: facets.tag && (facets.tag[t] ?? 0) }))}
        activeValues={filters.tag}
        onToggle={(v) => onFilterChange('tag', v)}
      />
    </>
  );
}
function FilterGroup({ title, items, activeValues, onToggle }) {
  return (
    <div className="fgrp">
      <h5>{title}</h5>
      {items.map((item) => (
        <label key={item.key}>
          <input
            type="checkbox"
            checked={activeValues.includes(item.key)}
            onChange={() => onToggle(item.key)}
          />
          {item.label}
          {item.count != null && <span>({item.count})</span>}
        </label>
      ))}
    </div>
  );
}
