import { Link } from 'react-router-dom';
import { Award, Heart, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import { BRAND } from '../data/brandInfo';

export default function AboutPage() {
  return (
    <>
      <section className="page-banner">
        <div className="container">
          <p className="hero-script" style={{ marginBottom: 0 }}>
            Har Sip Mein Chaska ♡
          </p>
          <h1>About Chai Chaska</h1>
          <p>
            A cozy, hygienic neighborhood café bringing together authentic Indian chai, homestyle
            thalis, crisp tawa parathas, and modern café favourites.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container grid-2" style={{ alignItems: 'center' }}>
          <div>
            <p className="section-eyebrow">Our Story</p>
            <h2 className="section-title">Freshly Made With Love Every Single Day</h2>
            <p>
              Born out of a simple love for honest, steaming-hot adrak-elaichi chai and comforting
              street-to-home food, <strong>{BRAND.name}</strong> at Gaur City Centre is built on
              three pillars: <strong>Fresh, Healthy, and Hygienic</strong>.
            </p>
            <p style={{ color: 'var(--cc-text-muted)' }}>
              Whether it is a quick ₹20 cup of Adrak Elaichi Tea with Malai Bun, a wholesome Special
              Thali with Gulab Jamun, freshly griddled Paneer Paratha with Dahi &amp; Green Chutney,
              or evening Oreo Shakes and Paneer Corn Pizza with friends — everything is prepared
              fresh when you order.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1.25rem' }}>
              <Link to="/menu" className="btn btn-primary">
                Explore Our Menu
              </Link>
              <Link to="/contact" className="btn btn-outline">
                Visit &amp; Contact Us
              </Link>
            </div>
          </div>

          <div className="vintage-card" style={{ padding: '2rem', textAlign: 'center' }}>
            <img
              src="/images/chai-chaska-logo.jpg"
              alt="Chai Chaska Brand Seal"
              style={{
                width: '220px',
                height: '220px',
                borderRadius: '50%',
                margin: '0 auto 1rem',
                border: '4px solid var(--cc-espresso)',
                boxShadow: '0 0 0 4px var(--cc-parchment), 0 12px 26px rgba(65, 31, 6, 0.14)',
              }}
            />
            <h3 style={{ fontFamily: 'var(--font-display)', margin: '0 0 0.35rem' }}>
              {BRAND.subTagline} ♡
            </h3>
            <p style={{ margin: 0, color: 'var(--cc-text-muted)', fontSize: '0.92rem' }}>
              <MapPin size={15} style={{ display: 'inline', verticalAlign: 'middle' }} />{' '}
              {BRAND.address}
            </p>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="section-eyebrow">Why Guests Love Us</p>
              <h2 className="section-title">The Chai Chaska Standard</h2>
            </div>
          </div>

          <div className="grid-4">
            <div className="vintage-card" style={{ padding: '1.35rem' }}>
              <Sparkles size={26} color="var(--cc-amber)" />
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '0.4rem' }}>Freshly Brewed</h3>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--cc-text-muted)' }}>
                Tea brewed in small batches with real ginger &amp; cardamom — never reheated.
              </p>
            </div>
            <div className="vintage-card" style={{ padding: '1.35rem' }}>
              <ShieldCheck size={26} color="var(--cc-leaf)" />
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '0.4rem' }}>Hygienic Kitchen</h3>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--cc-text-muted)' }}>
                Clean prep stations, quality dairy, and fresh vegetables every morning.
              </p>
            </div>
            <div className="vintage-card" style={{ padding: '1.35rem' }}>
              <Heart size={26} color="var(--cc-terracotta)" />
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '0.4rem' }}>Pocket-Friendly</h3>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--cc-text-muted)' }}>
                Honest café pricing starting at ₹20 for Chai, Toast, and Malai Bun.
              </p>
            </div>
            <div className="vintage-card" style={{ padding: '1.35rem' }}>
              <Award size={26} color="var(--cc-amber)" />
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '0.4rem' }}>All-Day Cravings</h3>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--cc-text-muted)' }}>
                From morning Parathas and lunch Thalis to evening Burgers, Pizza, and Shakes.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
