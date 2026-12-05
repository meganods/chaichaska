import { SlidersHorizontal } from 'lucide-react';
import { parseCategorySlugs } from '../services/menuHelpers';

/**
 * Reusable left-hand vertical category filter sidebar for Menu and Home pages.
 */
export default function CategoryFilterSidebar({
  categories = [],
  activeCategory,
  onSelect,
  countsBySlug = {},
  totalCount = 0,
  leadingOptions = [],
}) {
  const selectedSlugs = parseCategorySlugs(activeCategory);

  return (
    <aside className="category-sidebar" aria-label="Menu category filter">
      <div className="category-sidebar-header">
        <SlidersHorizontal size={16} />
        <span>Categories</span>
      </div>

      <div className="category-sidebar-list" role="tablist" aria-label="Menu categories">
        {leadingOptions.map((opt) => (
          <button
            key={opt.slug}
            type="button"
            role="tab"
            aria-selected={activeCategory === opt.slug}
            className={`category-filter-btn ${activeCategory === opt.slug ? 'active' : ''}`}
            onClick={() => onSelect(opt.slug)}
          >
            <span className="category-filter-label">{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span className="category-filter-count">{opt.count}</span>
            )}
          </button>
        ))}

        <button
          type="button"
          role="tab"
          aria-selected={activeCategory === 'all'}
          className={`category-filter-btn ${activeCategory === 'all' ? 'active' : ''}`}
          onClick={() => onSelect('all')}
        >
          <span className="category-filter-label">All Categories</span>
          <span className="category-filter-count">{totalCount}</span>
        </button>

        {categories.map((cat) => {
          const count = countsBySlug[cat.slug] ?? 0;
          const isSelected = selectedSlugs.includes(cat.slug);
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={`category-filter-btn ${isSelected ? 'active' : ''}`}
              onClick={() => onSelect(cat.slug)}
            >
              <span className="category-filter-label">{cat.name}</span>
              <span className="category-filter-count">{count}</span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
