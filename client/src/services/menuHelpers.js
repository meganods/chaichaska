export function buildMenuStats(sections = []) {
  const countsBySlug = {};
  let totalCount = 0;
  let featuredCount = 0;

  for (const section of sections) {
    const items = section.items || [];
    countsBySlug[section.slug] = items.length;
    totalCount += items.length;
    for (const item of items) {
      if (item.is_featured) {
        featuredCount += 1;
      }
    }
  }

  return { countsBySlug, totalCount, featuredCount };
}

export function filterMenuSections(sections = [], activeCategory = 'all', searchTerm = '') {
  const term = String(searchTerm || '').trim().toLowerCase();
  const isFeaturedView = activeCategory === 'featured' && !term;

  return sections
    .filter((section) => {
      if (activeCategory === 'all' || activeCategory === 'featured') {
        return true;
      }
      return section.slug === activeCategory;
    })
    .map((section) => {
      const matchedItems = (section.items || []).filter((item) => {
        if (isFeaturedView && !item.is_featured) {
          return false;
        }
        if (!term) return true;
        return (
          item.name.toLowerCase().includes(term) ||
          (item.description || '').toLowerCase().includes(term) ||
          section.name.toLowerCase().includes(term)
        );
      });
      return { ...section, items: matchedItems };
    })
    .filter((section) => section.items.length > 0);
}
