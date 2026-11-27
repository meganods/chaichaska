import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, MessageCircle, Minus, Plus, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useCart } from '../services/CartContext';
import { formatINR } from '../services/cartStorage';
import { BRAND } from '../data/brandInfo';

export default function CheckoutPage() {
  const { items, subtotal, updateQuantity, removeItem, clearCart } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [instructions, setInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState(null);

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (items.length === 0) return;

    setSubmitting(true);
    setError('');

    try {
      const payload = {
        customer_name: customerName,
        customer_phone: customerPhone,
        instructions,
        items: items.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
        })),
      };

      const res = await api.createOrder(payload);
      const { order, whatsapp } = res.data;

      setSubmittedOrder({ order, whatsapp });
      clearCart();

      if (whatsapp?.url) {
        window.open(whatsapp.url, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedOrder) {
    const { order, whatsapp } = submittedOrder;
    return (
      <>
        <section className="page-banner">
          <div className="container">
            <p className="hero-script" style={{ marginBottom: 0 }}>
              Order Request Saved
            </p>
            <h1>Reference: {order.order_reference}</h1>
          </div>
        </section>

        <section className="section">
          <div className="container" style={{ maxWidth: '760px' }}>
            <div className="form-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                <CheckCircle2 size={30} color="var(--cc-amber)" />
                <div>
                  <h2 style={{ fontFamily: 'var(--font-display)', margin: 0 }}>
                    Order Submitted — Pending Café Confirmation
                  </h2>
                  <div style={{ fontSize: '0.9rem', color: 'var(--cc-text-muted)' }}>
                    Reference Number: <strong>{order.order_reference}</strong>
                  </div>
                </div>
              </div>

              <div className="alert alert-warning">
                <strong>Important:</strong> Submitting this form records your order in our system,
                but your order is <strong>not confirmed yet</strong>. Please send the pre-filled
                WhatsApp message below so our café team at {BRAND.phoneDisplay} can confirm item
                availability and preparation time.
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '0.5rem' }}>
                  Verified Order Summary
                </h3>
                {(order.items || []).map((item) => (
                  <div key={item.id} className="summary-line">
                    <span>
                      {item.product_name} × {item.quantity} ({formatINR(item.unit_price)} each)
                    </span>
                    <strong>{formatINR(item.line_total)}</strong>
                  </div>
                ))}
                <div className="summary-line total">
                  <span>Server-Verified Total</span>
                  <span>{formatINR(order.total_amount)}</span>
                </div>
                {order.instructions && (
                  <p style={{ fontSize: '0.9rem', color: 'var(--cc-text-muted)' }}>
                    <strong>Instructions:</strong> {order.instructions}
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem' }}>
                <a
                  href={whatsapp.url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-whatsapp"
                >
                  <MessageCircle size={18} /> Open WhatsApp with Order Summary
                </a>
                <Link to="/menu" className="btn btn-outline">
                  Back to Menu
                </Link>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <p className="hero-script" style={{ marginBottom: 0 }}>
            Cart &amp; WhatsApp Ordering
          </p>
          <h1>Order Checkout</h1>
          <p>
            Review your items, enter your contact details, and submit to generate your order
            reference and pre-filled WhatsApp message.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {items.length === 0 ? (
            <div className="form-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', marginTop: 0 }}>
                Your Cart Is Empty
              </h2>
              <p style={{ color: 'var(--cc-text-muted)' }}>
                Pick your favourite chai, snacks, parathas, or shakes from the menu first.
              </p>
              <Link to="/menu" className="btn btn-primary">
                Browse Menu
              </Link>
            </div>
          ) : (
            <div className="grid-2" style={{ alignItems: 'start' }}>
              <div className="form-card">
                <h2 style={{ fontFamily: 'var(--font-display)', marginTop: 0 }}>Your Tray</h2>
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
                        aria-label={`Decrease ${item.name}`}
                      >
                        <Minus size={13} />
                      </button>
                      <span className="qty-value">{item.quantity}</span>
                      <button
                        type="button"
                        className="qty-btn"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        aria-label={`Increase ${item.name}`}
                      >
                        <Plus size={13} />
                      </button>
                    </div>

                    <div style={{ textAlign: 'right', minWidth: '75px' }}>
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
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}

                <div style={{ marginTop: '1rem' }}>
                  <div className="summary-line total">
                    <span>Estimated Subtotal</span>
                    <span>{formatINR(subtotal)}</span>
                  </div>
                </div>
              </div>

              <div className="form-card">
                <h2 style={{ fontFamily: 'var(--font-display)', marginTop: 0 }}>
                  Customer &amp; WhatsApp Details
                </h2>

                <div className="alert alert-warning">
                  No online payment is taken here. Submitting saves your order in our database and
                  opens WhatsApp ({BRAND.phoneDisplay}) so the café can confirm your order.
                </div>

                {error && <div className="alert alert-error">{error}</div>}

                <form className="form-grid" onSubmit={handleSubmitOrder}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="checkout-name">
                      Your Name *
                    </label>
                    <input
                      id="checkout-name"
                      className="form-control"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      required
                      placeholder="Enter your name"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="checkout-phone">
                      Phone / WhatsApp Number *
                    </label>
                    <input
                      id="checkout-phone"
                      className="form-control"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      required
                      placeholder="e.g. 9876543210"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="checkout-notes">
                      Order Instructions (Optional)
                    </label>
                    <textarea
                      id="checkout-notes"
                      rows={3}
                      className="form-control"
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      placeholder="Less sugar in chai, extra chutney, dine-in / takeaway..."
                    />
                  </div>

                  <button type="submit" className="btn btn-whatsapp" disabled={submitting}>
                    <MessageCircle size={18} />
                    {submitting ? 'Submitting Order...' : 'Submit Order & Open WhatsApp'}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
