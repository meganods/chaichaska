import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { BRAND } from '../data/brandInfo';
import { useCart } from '../services/CartContext';

export default function Navbar() {
  const { itemCount, openDrawer } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMenu = () => setMobileOpen(false);

  return (
    <>
      <div className="top-announcement">
        <span>Fresh • Healthy • Hygienic</span> — Freshly Made With Love at Gaur City Centre, Greater Noida West
      </div>
      <header className="navbar">
        <div className="container navbar-inner">
          <Link to="/" className="brand-lockup" onClick={closeMenu}>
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

          <nav className={`nav-links ${mobileOpen ? 'open' : ''}`} aria-label="Main navigation">
            <NavLink to="/" end className="nav-link" onClick={closeMenu}>
              Home
            </NavLink>
            <NavLink to="/menu" className="nav-link" onClick={closeMenu}>
              Menu
            </NavLink>
            <NavLink to="/about" className="nav-link" onClick={closeMenu}>
              About
            </NavLink>
            <NavLink to="/gallery" className="nav-link" onClick={closeMenu}>
              Gallery
            </NavLink>
            <NavLink to="/contact" className="nav-link" onClick={closeMenu}>
              Contact
            </NavLink>
            <NavLink to="/checkout" className="nav-link" onClick={closeMenu}>
              Order Checkout
            </NavLink>
            <NavLink to="/admin/login" className="nav-link" onClick={closeMenu}>
              Admin
            </NavLink>
          </nav>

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

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
