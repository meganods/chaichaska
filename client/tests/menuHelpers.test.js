import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMenuStats,
  filterMenuSections,
  parseCategorySlugs,
} from '../src/services/menuHelpers.js';

const sampleSections = [
  {
    id: 'cat-tea',
    name: 'Tea',
    slug: 'tea',
    items: [
      { id: '1', name: 'Normal Tea', description: 'Adrak Elaichi', is_featured: true },
      { id: '2', name: 'Green Tea', description: 'Light herbal cup', is_featured: false },
    ],
  },
  {
    id: 'cat-paratha',
    name: 'Parathas',
    slug: 'parathas',
    items: [
      { id: '3', name: 'Paneer Paratha', description: 'Stuffed cottage cheese', is_featured: true },
    ],
  },
  {
    id: 'cat-burgers',
    name: 'Burgers',
    slug: 'burgers',
    items: [
      { id: '4', name: 'Aloo Tikki Burger', description: 'Crispy patty', is_featured: false },
    ],
  },
  {
    id: 'cat-pizza',
    name: 'Pizza',
    slug: 'pizza',
    items: [
      { id: '5', name: 'Paneer Corn Pizza', description: 'Cheesy crust', is_featured: true },
    ],
  },
];

test('buildMenuStats counts category totals, overall total, and featured items', () => {
  const stats = buildMenuStats(sampleSections);
  assert.deepEqual(stats.countsBySlug, { tea: 2, parathas: 1, burgers: 1, pizza: 1 });
  assert.equal(stats.totalCount, 5);
  assert.equal(stats.featuredCount, 3);
});

test('filterMenuSections filters by category, featured picks, multi-slug banners, and search query', () => {
  const featuredOnly = filterMenuSections(sampleSections, 'featured', '');
  assert.equal(featuredOnly.length, 3);
  assert.deepEqual(
    featuredOnly.map((s) => s.items.map((i) => i.name)),
    [['Normal Tea'], ['Paneer Paratha'], ['Paneer Corn Pizza']]
  );

  const teaOnly = filterMenuSections(sampleSections, 'tea', '');
  assert.equal(teaOnly.length, 1);
  assert.equal(teaOnly[0].items.length, 2);

  const burgerAndPizza = filterMenuSections(sampleSections, 'burgers,pizza', '');
  assert.deepEqual(
    burgerAndPizza.map((s) => s.slug),
    ['burgers', 'pizza']
  );

  assert.deepEqual(parseCategorySlugs('all'), []);
  assert.deepEqual(parseCategorySlugs('featured'), []);
  assert.deepEqual(parseCategorySlugs('burgers, pizza'), ['burgers', 'pizza']);

  const searchInFeatured = filterMenuSections(sampleSections, 'featured', 'Green');
  assert.equal(searchInFeatured.length, 1);
  assert.equal(searchInFeatured[0].items[0].name, 'Green Tea');
});
