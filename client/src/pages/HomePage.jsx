import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Coffee, MapPin, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { BRAND } from '../data/brandInfo';
import { api } from '../services/api';
import ProductCard from '../components/ProductCard';

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.getProducts({ featured: 'true', available: 'true' }), api.getCategories()])
      .then(([prodRes, catRes]) => {
        if (!cancelled) {
          setFeatured((prodRes.data || []).slice(0, 8));
          setCategories(catRes.data || []);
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
                <Sparkles size={15} color="#E89F40" /> Fresh
              </span>
              <span className="hero-badge">
                <ShieldCheck size={15} color="#E89F40" /> Healthy &amp; Hygienic
              </span>
              <span className="hero-badge">
                <Coffee size={15} color="#E89F40" /> 100% Pure Veg Kitchen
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
              src="/images/chai-chaska-logo.jpg"
              alt="Chai Chaska Emblem"
              className="hero-seal-img"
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
              <MapPin size={16} color="#E89F40" style={{ flexShrink: 0 }} />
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

      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="section-eyebrow">Customer Favourites</p>
              <h2 className="section-title">Signature Sips &amp; Bites</h2>
              <p className="section-subtitle">
                Live prices and availability fetched directly from our kitchen database.
              </p>
            </div>
            <Link to="/menu" className="btn btn-dark">
              View All Categories <ArrowRight size={16} />
            </Link>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {loading ? (
            <p style={{ color: 'var(--cc-text-muted)', fontWeight: 600 }}>
              Brewing menu highlights...
            </p>
          ) : featured.length === 0 ? (
            <div className="alert alert-warning">
              No featured items are currently active. Visit the <Link to="/menu" style={{ textDecoration: 'underline' }}>full menu</Link> to browse all dishes.
            </div>
          ) : (
            <div className="grid-4">
              {featured.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="section-eyebrow">12 Curated Sections</p>
              <h2 className="section-title">Browse by Category</h2>
            </div>
          </div>

          <div className="grid-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/menu?category=${encodeURIComponent(cat.slug)}`}
                className="vintage-card"
                style={{ padding: '1.15rem' }}
              >
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.18rem',
                    fontWeight: 700,
                    marginBottom: '0.35rem',
                  }}
                >
                  {cat.name}
                </div>
                <p style={{ margin: '0 0 0.65rem', fontSize: '0.86rem', color: 'var(--cc-text-muted)' }}>
                  {cat.description}
                </p>
                <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--cc-terracotta)' }}>
                  Explore {cat.name} →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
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
      </section>
    </>
  );
}
