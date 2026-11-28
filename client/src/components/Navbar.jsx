import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { BRAND } from '../data/brandInfo';
import { useCart } from '../services/CartContext';

export default function Navbar() {
  const { itemCount, openDrawer } = useCart();

  return (
    <>
      <div className="top-announcement">
        <span>Fresh • Healthy • Hygienic</span> — Freshly Made With Love at Gaur City Centre, Greater Noida West
      </div>
      <header className="navbar">
        <div className="container navbar-inner">
          <Link to="/" className="brand-lockup">
            <img
              src="/images/chai-chaska-logo.jpg"
              alt="Chai Chaska Logo"
              className="brand-seal"
            />
            <div>
              <div className="brand-title">{BRAND.name}</div>
              <div className="brand-tagline">{BRAND.tagline}</div>
            </div>
          </Link>

          <div className="nav-actions">
            <button
              type="button"
              className="cart-pill-btn"
              onClick={openDrawer}
              aria-label={`Open cart with ${itemCount} items`}
            >
              <ShoppingBag size={18} />
              <span>Cart</span>
              <span className="cart-count-badge">{itemCount}</span>
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
