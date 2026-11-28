import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Coffee, MapPin, MessageCircle, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { BRAND } from '../data/brandInfo';
import { api } from '../services/api';
import { buildMenuStats, filterMenuSections } from '../services/menuHelpers';
import CategoryFilterSidebar from '../components/CategoryFilterSidebar';
import ProductCard from '../components/ProductCard';

export default function HomePage() {
  const [menuSections, setMenuSections] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState('featured');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  const { countsBySlug, totalCount, featuredCount } = useMemo(
    () => buildMenuStats(menuSections),
    [menuSections]
  );

  const filteredSections = useMemo(
    () => filterMenuSections(menuSections, activeCategory, searchTerm),
    [menuSections, activeCategory, searchTerm]
  );

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <p className="hero-script">Har Sip Mein Chaska ♡</p>
            <h1 className="hero-title">Good Food, Good Mood — Freshly Made With Love.</h1>
            <p className="hero-subtitle">
              From hand-pounded Adrak Elaichi Chai and frosty Cold Coffee to crisp tawa Parathas,
              wholesome Thalis, loaded Burgers, stone-baked Pizzas, and thick Shakes — crafted
              fresh every day at Gaur City Centre.
            </p>

            <div className="hero-badges">
              <span className="hero-badge">
                <Sparkles size={15} color="var(--cc-espresso)" /> Fresh
              </span>
              <span className="hero-badge">
                <ShieldCheck size={15} color="var(--cc-espresso)" /> Healthy &amp; Hygienic
              </span>
              <span className="hero-badge">
                <Coffee size={15} color="var(--cc-espresso)" /> 100% Pure Veg Kitchen
              </span>
            </div>

            <div className="hero-cta-row">
              <Link to="/menu" className="btn btn-primary">
                Explore Full Menu <ArrowRight size={17} />
              </Link>
              <Link to="/checkout" className="btn btn-outline-light">
                Order &amp; WhatsApp
              </Link>
              <a
                href={`https://wa.me/${BRAND.whatsappNumber}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-whatsapp"
              >
                <MessageCircle size={17} /> Chat on WhatsApp
              </a>
            </div>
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

      <div className="ticker-bar" aria-label="Menu highlights">
        <div className="container ticker-track">
          {BRAND.tickerItems.map((item, idx) => (
            <span key={item} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.9rem' }}>
              <span>{item}</span>
              {idx < BRAND.tickerItems.length - 1 && <span className="ticker-dot">•</span>}
            </span>
          ))}
        </div>
      </div>

      <section id="menu-browser" className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="section-eyebrow">Customer Favourites &amp; Full Menu</p>
              <h2 className="section-title">Signature Sips &amp; Bites</h2>
              <p className="section-subtitle">
                Filter by category on the left or search dishes — live prices and availability
                fetched directly from our kitchen.
              </p>
            </div>
            <Link to="/menu" className="btn btn-dark">
              Open Dedicated Menu <ArrowRight size={16} />
            </Link>
          </div>

          <div className="menu-layout">
            <CategoryFilterSidebar
              categories={categories}
              activeCategory={activeCategory}
              onSelect={setActiveCategory}
              countsBySlug={countsBySlug}
              totalCount={totalCount}
              leadingOptions={[{ slug: 'featured', label: 'Signature Picks', count: featuredCount }]}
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
        <div className="container grid-2" style={{ alignItems: 'center' }}>
          <div className="vintage-card">
            <img
              src="/images/chai-chaska-menu.jpg"
              alt="Chai Chaska Official Menu Poster"
              style={{ width: '100%', objectFit: 'cover' }}
            />
          </div>
          <div>
            <p className="section-eyebrow">Our Craft &amp; Promise</p>
            <h2 className="section-title">More Than Chai — A Warm Adda in Gaur City Centre</h2>
            <p style={{ color: 'var(--cc-text-muted)' }}>
              At Chai Chaska, every cup of Adrak Elaichi Tea and every plate of stuffed Paratha or
              homestyle Thali is made fresh to order with clean, hygienic ingredients. Whether you
              are stopping by between work calls or hanging out with friends over Cold Coffee,
              Maggi, and Oreo Shakes, we bring comfort to every table.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1.25rem' }}>
              <Link to="/about" className="btn btn-dark">
                Read Our Story
              </Link>
              <Link to="/contact" className="btn btn-outline">
                Find Us / Contact
              </Link>
            </div>
          </div>
        </div>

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
