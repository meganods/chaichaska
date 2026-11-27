import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, ShoppingBag } from 'lucide-react';
import { api } from '../services/api';
import { useCart } from '../services/CartContext';
import { formatINR } from '../services/cartStorage';
import ProductCard from '../components/ProductCard';

export default function MenuPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';

  const [menuSections, setMenuSections] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { itemCount, subtotal, openDrawer } = useCart();

  useEffect(() => {
    let cancelled = false;
    api
      .getMenu()
      .then((res) => {
        if (!cancelled) {
          setMenuSections(res.data.sections || []);
          setCategories(res.data.categories || []);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const paramCat = searchParams.get('category') || 'all';
    setActiveCategory(paramCat);
  }, [searchParams]);

  const handleSelectCategory = (slug) => {
    setActiveCategory(slug);
    if (slug === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ category: slug });
    }
  };

  const filteredSections = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return menuSections
      .filter((section) => activeCategory === 'all' || section.slug === activeCategory)
      .map((section) => {
        const matchedItems = (section.items || []).filter((item) => {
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
  }, [menuSections, activeCategory, searchTerm]);

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <p className="hero-script" style={{ marginBottom: 0 }}>
            Fresh • Healthy • Hygienic
          </p>
          <h1>Food &amp; Drinks Menu</h1>
          <p>
            Filter by category or search your craving. Add items to your cart and send your order
            directly to Chai Chaska on WhatsApp.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="menu-toolbar">
            <div className="search-box">
              <Search size={18} />
              <input
                type="search"
                className="search-input"
                placeholder="Search chai, paratha, thali, pizza, maggi, shake..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Search menu items"
              />
            </div>

            {itemCount > 0 && (
              <button type="button" className="btn btn-primary" onClick={openDrawer}>
                <ShoppingBag size={17} />
                View Cart ({itemCount}) • {formatINR(subtotal)}
              </button>
            )}
          </div>

          <div className="category-pills" role="tablist" aria-label="Menu categories">
            <button
              type="button"
              className={`category-pill ${activeCategory === 'all' ? 'active' : ''}`}
              onClick={() => handleSelectCategory('all')}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`category-pill ${activeCategory === cat.slug ? 'active' : ''}`}
                onClick={() => handleSelectCategory(cat.slug)}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {loading ? (
            <p style={{ fontWeight: 600, color: 'var(--cc-text-muted)' }}>
              Loading live menu from Chai Chaska kitchen...
            </p>
          ) : filteredSections.length === 0 ? (
            <div className="form-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', marginTop: 0 }}>No matching dishes</h2>
              <p style={{ color: 'var(--cc-text-muted)' }}>
                Try clearing your search filter or switching to All Categories.
              </p>
              <button
                type="button"
                className="btn btn-dark"
                onClick={() => {
                  setSearchTerm('');
                  handleSelectCategory('all');
                }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            filteredSections.map((section) => (
              <div key={section.id} className="menu-category-block">
                <div className="menu-category-banner">
                  <h2>{section.name}</h2>
                  {section.note && <span className="menu-category-note">{section.note}</span>}
                </div>
                <div className="grid-3">
                  {section.items.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </>
  );
}
