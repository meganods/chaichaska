import { useEffect, useMemo, useRef, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { BRAND, PROMO_BANNERS } from '../data/brandInfo';
import { api } from '../services/api';
import { buildMenuStats, filterMenuSections } from '../services/menuHelpers';
import CategoryFilterSidebar from '../components/CategoryFilterSidebar';
import ProductCard from '../components/ProductCard';
import PromoBannerCarousel from '../components/PromoBannerCarousel';

export default function HomePage() {
  const [menuSections, setMenuSections] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const menuSectionRef = useRef(null);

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

  const { countsBySlug, totalCount } = useMemo(
    () => buildMenuStats(menuSections),
    [menuSections]
  );

  const filteredSections = useMemo(
    () => filterMenuSections(menuSections, activeCategory, searchTerm),
    [menuSections, activeCategory, searchTerm]
  );

  const handleBannerSelect = (banner) => {
    if (!banner?.categorySlug) return;
    setSearchTerm('');
    setActiveCategory(banner.categorySlug);
    menuSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="hero-script">Har Sip Mein Chaska ♡</p>
            <h1 className="hero-title">
              Good Food, Good Mood
              <br />
              — Freshly Made With Love.
            </h1>
          </div>

          <div className="hero-visual-card">
            <img
              src="/images/chai-chaska-spread.jpg"
              alt="Chai Chaska Café Spread — Chai, Shakes, Maggi & Sandwiches"
              className="hero-spread-img"
            />
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.25rem',
                fontWeight: 700,
                marginBottom: '0.5rem',
              }}
            >
              Visit Chai Chaska Café
            </div>
            <div className="hero-location-pill">
              <MapPin size={16} color="var(--cc-espresso)" style={{ flexShrink: 0 }} />
              <span>{BRAND.address}</span>
            </div>
          </div>
        </div>
      </section>

      <PromoBannerCarousel
        banners={PROMO_BANNERS}
        intervalMs={3000}
        onSelectCategory={handleBannerSelect}
      />

      <section id="menu-browser" ref={menuSectionRef} className="section">
        <div className="container">
          <div className="menu-layout">
            <CategoryFilterSidebar
              categories={categories}
              activeCategory={activeCategory}
              onSelect={setActiveCategory}
              countsBySlug={countsBySlug}
              totalCount={totalCount}
            />

            <div className="menu-content">
              <div className="menu-toolbar">
                <div className="search-box">
                  <Search size={18} />
                  <input
                    type="search"
                    className="search-input"
                    placeholder="Search all chai, parathas, thali, pizza, maggi, shakes..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    aria-label="Search menu items"
                  />
                </div>
              </div>

              {error && <div className="alert alert-error">{error}</div>}

              {loading ? (
                <p style={{ color: 'var(--cc-text-muted)', fontWeight: 600 }}>
                  Brewing menu highlights...
                </p>
              ) : filteredSections.length === 0 ? (
                <div className="form-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
                  <h3 style={{ fontFamily: 'var(--font-display)', marginTop: 0 }}>
                    No matching dishes
                  </h3>
                  <p style={{ color: 'var(--cc-text-muted)' }}>
                    Try clearing your search filter or picking another category on the left.
                  </p>
                  <button
                    type="button"
                    className="btn btn-dark"
                    onClick={() => {
                      setSearchTerm('');
                      setActiveCategory('all');
                    }}
                  >
                    Show All Items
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
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="rewards-card">
            <div>
              <p className="section-eyebrow">Druto Loyalty Rewards</p>
              <h3 className="section-title" style={{ marginTop: 0 }}>
                Collect Stamps &amp; Earn Free Rewards
              </h3>
              <p style={{ color: 'var(--cc-text-muted)', margin: '0.45rem 0 0', maxWidth: '52ch' }}>
                Scan the Chai Chaska QR card on every order at Gaur City Centre to collect digital
                stamps and unlock free sips and snacks through Druto.
              </p>
            </div>
            <img
              src="/images/druto-rewards-qr.jpg"
              alt="Chai Chaska Druto Loyalty QR Code"
              className="rewards-qr-img"
            />
          </div>
        </div>
      </section>
    </>
  );
}
