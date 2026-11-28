import { Link } from 'react-router-dom';
import { Instagram, MapPin, MessageCircle, Phone } from 'lucide-react';
import { BRAND } from '../data/brandInfo';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="brand-lockup" style={{ marginBottom: '0.9rem' }}>
              <img
                src="/images/chai-chaska-logo.jpg"
                alt="Chai Chaska Seal"
                className="brand-seal"
              />
              <div>
                <div className="brand-title">{BRAND.name}</div>
                <div className="brand-tagline">{BRAND.tagline} ♡</div>
              </div>
            </div>
            <p style={{ margin: '0 0 0.75rem', maxWidth: '38ch' }}>
              Freshly Made With Love. Authentic adrak-elaichi chai, homestyle thalis, crisp tawa
              parathas, burgers, pizzas, and chilled shakes served fresh every day.
            </p>
            <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: 'var(--cc-chai-brown)' }}>
              {BRAND.values.join(' • ')}
            </p>
          </div>

          <div>
            <h3 className="footer-heading">Explore</h3>
            <ul className="footer-list">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/menu">Full Food &amp; Drinks Menu</Link></li>
              <li><Link to="/about">Our Story</Link></li>
              <li><Link to="/gallery">Café Gallery</Link></li>
              <li><Link to="/contact">Contact &amp; Feedback</Link></li>
              <li><Link to="/checkout">Cart &amp; WhatsApp Order</Link></li>
              <li><Link to="/admin/login">Admin Dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="footer-heading">Visit &amp; Order</h3>
            <ul className="footer-list">
              <li style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                <MapPin size={18} style={{ flexShrink: 0, marginTop: '3px', color: 'var(--cc-espresso)' }} />
                <span>{BRAND.address}</span>
              </li>
              <li style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <Phone size={17} style={{ color: 'var(--cc-espresso)' }} />
                <a href={`tel:${BRAND.phoneRaw}`}>{BRAND.phoneDisplay}</a>
              </li>
              <li style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <MessageCircle size={17} style={{ color: '#1f8a4c' }} />
                <a
                  href={`https://wa.me/${BRAND.whatsappNumber}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp Orders: {BRAND.phoneDisplay}
                </a>
              </li>
              <li style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <Instagram size={17} style={{ color: 'var(--cc-espresso)' }} />
                <a href={BRAND.instagramUrl} target="_blank" rel="noreferrer">
                  {BRAND.instagramHandle}
                </a>
              </li>
              <li>{BRAND.hours}</li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} {BRAND.name} ({BRAND.website}). All rights reserved.</span>
          <span>Good Food, Good Mood ♡</span>
        </div>
      </div>
    </footer>
  );
}
