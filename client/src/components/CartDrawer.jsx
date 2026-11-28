import { useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../services/CartContext';
import { formatINR } from '../services/cartStorage';

export default function CartDrawer() {
  const navigate = useNavigate();
  const { items, subtotal, drawerOpen, closeDrawer, updateQuantity, removeItem, clearCart } =
    useCart();

  if (!drawerOpen) return null;

  const handleGoToCheckout = () => {
    closeDrawer();
    navigate('/checkout');
  };

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeDrawer();
      }}
    >
      <aside className="cart-drawer">
        <div className="cart-drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <ShoppingBag size={20} color="var(--cc-espresso)" />
            <h2>Your Chai Chaska Cart</h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--cc-espresso)',
              cursor: 'pointer',
            }}
          >
            <X size={22} />
          </button>
        </div>

        <div className="cart-drawer-body">
          {items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
              <p style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                Your tray is empty!
              </p>
              <p style={{ color: 'var(--cc-text-muted)', marginBottom: '1.25rem' }}>
                Add piping hot adrak chai, stuffed parathas, thalis, or shakes from our menu.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  closeDrawer();
                  navigate('/menu');
                }}
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <>
              {items.map((item) => (
                <div key={item.id} className="cart-item-row">
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700 }}>{item.name}</div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--cc-text-muted)' }}>
                      {formatINR(item.price)} each
                    </div>
                  </div>

                  <div className="qty-stepper">
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      aria-label={`Decrease quantity for ${item.name}`}
                    >
                      <Minus size={13} />
                    </button>
                    <span className="qty-value">{item.quantity}</span>
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      aria-label={`Increase quantity for ${item.name}`}
                    >
                      <Plus size={13} />
                    </button>
                  </div>

                  <div style={{ textAlign: 'right', minWidth: '64px' }}>
                    <div style={{ fontWeight: 700 }}>
                      {formatINR(Number(item.price) * item.quantity)}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--cc-danger)',
                        cursor: 'pointer',
                        padding: '0.15rem',
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}

              <div style={{ marginTop: '1rem', textAlign: 'right' }}>
                <button
                  type="button"
                  onClick={clearCart}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--cc-danger)',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    textDecoration: 'underline',
                  }}
                >
                  Clear Cart
                </button>
              </div>
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="cart-drawer-footer">
            <div className="summary-line">
              <span>Estimated Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            <div className="summary-line total">
              <span>Total</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            <p style={{ fontSize: '0.78rem', color: 'var(--cc-text-muted)', margin: '0.25rem 0 0.85rem' }}>
              Final prices are verified on the server. The café confirms your order via WhatsApp.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={handleGoToCheckout}
            >
              Proceed to Checkout &amp; WhatsApp
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
