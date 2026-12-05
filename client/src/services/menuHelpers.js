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

export function parseCategorySlugs(activeCategory = 'all') {
  if (!activeCategory || activeCategory === 'all' || activeCategory === 'featured') {
    return [];
  }
  return String(activeCategory)
    .split(',')
    .map((slug) => slug.trim())
    .filter(Boolean);
}

export function filterMenuSections(sections = [], activeCategory = 'all', searchTerm = '') {
  const term = String(searchTerm || '').trim().toLowerCase();
  const isFeaturedView = activeCategory === 'featured' && !term;
  const selectedSlugs = parseCategorySlugs(activeCategory);

  return sections
    .filter((section) => {
      if (selectedSlugs.length === 0) {
        return true;
      }
      return selectedSlugs.includes(section.slug);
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
