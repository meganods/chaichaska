import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { scrollToTopInstant } from '../components/ScrollToTop';
import {
  Check,
  CheckCircle2,
  Copy,
  MessageCircle,
  Minus,
  Plus,
  QrCode,
  Store,
  Trash2,
} from 'lucide-react';
import { api } from '../services/api';
import { useCart } from '../services/CartContext';
import { formatINR } from '../services/cartStorage';
import {
  normalizePhoneInput,
  validateCheckoutForm,
  validateCustomerName,
  validateOfficeNumber,
  validatePhone,
} from '../services/validators';
import { BRAND } from '../data/brandInfo';

export default function CheckoutPage() {
  const { items, subtotal, updateQuantity, removeItem, clearCart, syncWithProducts } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [officeNumber, setOfficeNumber] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('upi_qr');
  const [instructions, setInstructions] = useState('');
  const [upiRef, setUpiRef] = useState('');
  const [showQrOnCounterOrder, setShowQrOnCounterOrder] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const copyTimerRef = useRef(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submittedOrder, setSubmittedOrder] = useState(null);

  const unavailableItems = useMemo(
    () => items.filter((item) => item.unavailable),
    [items]
  );

  useEffect(() => {
    if (submittedOrder || items.length === 0) return undefined;
    let cancelled = false;
    api
      .getProducts({ available: 'all' })
      .then((res) => {
        if (!cancelled && Array.isArray(res.data)) {
          syncWithProducts(res.data);
        }
      })
      .catch(() => {
        // Keep current tray if offline/temporary API error; server validates on submit
      });
    return () => {
      cancelled = true;
    };
  }, [submittedOrder, items.length, syncWithProducts]);

  useLayoutEffect(() => {
    if (submittedOrder) {
      scrollToTopInstant();
    }
  }, [submittedOrder]);

  const validateSingleField = (field, rawValue) => {
    let result = { valid: true, error: '' };
    if (field === 'customerName') result = validateCustomerName(rawValue);
    if (field === 'customerPhone') result = validatePhone(rawValue);
    if (field === 'officeNumber') result = validateOfficeNumber(rawValue);
    setFieldErrors((prev) => {
      if (result.valid) {
        if (!prev[field]) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      }
      return { ...prev, [field]: result.error };
    });
  };

  const focusField = (fieldName) => {
    const idMap = {
      customerName: 'checkout-name',
      customerPhone: 'checkout-phone',
      officeNumber: 'checkout-office',
    };
    const el = document.getElementById(idMap[fieldName]);
    if (el) {
      el.focus();
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (items.length === 0) return;

    if (unavailableItems.length > 0) {
      setError(
        `Please remove unavailable item(s) from your tray first: ${unavailableItems
          .map((item) => item.name)
          .join(', ')}.`
      );
      return;
    }

    const validation = validateCheckoutForm({
      customerName,
      customerPhone,
      officeNumber,
    });

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setError('Please fix the highlighted customer details before submitting your order.');
      const firstInvalid = ['customerName', 'customerPhone', 'officeNumber'].find(
        (key) => validation.errors[key]
      );
      if (firstInvalid) focusField(firstInvalid);
      return;
    }

    setSubmitting(true);
    setError('');
    setFieldErrors({});

    try {
      const payload = {
        customer_name: validation.values.customerName,
        customer_phone: validation.values.customerPhone,
        office_number: validation.values.officeNumber,
        payment_method: paymentMethod,
        instructions,
        items: items.map((item) => ({
          productId: item.id,
          slug: item.slug || '',
          name: item.name,
          quantity: item.quantity,
        })),
      };

      const res = await api.createOrder(payload);
      const { order, whatsapp } = res.data;

      setSubmittedOrder({ order, whatsapp });
      setUpiRef('');
      setShowQrOnCounterOrder(false);
      setCopiedUpi(false);
      clearCart();

      if (paymentMethod === 'pay_at_cafe' && whatsapp?.url) {
        window.open(whatsapp.url, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappUrlWithUpiRef = useMemo(() => {
    if (!submittedOrder?.whatsapp?.url) return '';
    const trimmedRef = upiRef.trim();
    if (!trimmedRef) return submittedOrder.whatsapp.url;
    const messageWithRef = `${submittedOrder.whatsapp.message}\nUPI Transaction Ref: ${trimmedRef}`;
    return `https://wa.me/${BRAND.whatsappNumber}?text=${encodeURIComponent(messageWithRef)}`;
  }, [submittedOrder, upiRef]);

  const upiIntentUrl = useMemo(() => {
    if (!submittedOrder?.order) return '';
    const { total_amount: totalAmount, order_reference: orderRef } = submittedOrder.order;
    const amount = Number(totalAmount).toFixed(2);
    return `upi://pay?pa=${encodeURIComponent(BRAND.upiId)}&pn=${encodeURIComponent(BRAND.upiPayeeName)}&am=${encodeURIComponent(amount)}&cu=INR&tn=${encodeURIComponent(orderRef)}`;
  }, [submittedOrder]);

  const handleCopyUpiId = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(BRAND.upiId);
      } else {
        const tempInput = document.createElement('textarea');
        tempInput.value = BRAND.upiId;
        tempInput.setAttribute('readonly', '');
        tempInput.style.position = 'absolute';
        tempInput.style.left = '-9999px';
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      setCopiedUpi(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      setCopiedUpi(false);
    }
  };

  if (submittedOrder) {
    const { order } = submittedOrder;
    const isUpiSelected = order.payment_method === 'upi_qr';
    const showQrCard = isUpiSelected || showQrOnCounterOrder;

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
          <div className="container">
            <div className={showQrCard ? 'grid-2' : ''} style={{ alignItems: 'start', maxWidth: showQrCard ? 'none' : '760px', marginInline: 'auto' }}>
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
                  but your order is <strong>not confirmed yet</strong>.{' '}
                  {isUpiSelected
                    ? `Scan the UPI QR to pay ${formatINR(order.total_amount)}, then send your order & payment screenshot on WhatsApp (${BRAND.phoneDisplay}).`
                    : `Please send the pre-filled WhatsApp message below so our café team at ${BRAND.phoneDisplay} can confirm item availability and preparation time.`}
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
                  <p style={{ fontSize: '0.9rem', color: 'var(--cc-text-muted)', marginBottom: '0.35rem' }}>
                    <strong>Payment Mode:</strong>{' '}
                    {isUpiSelected ? 'UPI QR Payment (Paytm / GPay / PhonePe)' : 'Pay at Café (Cash / Counter UPI)'}
                  </p>
                  {order.office_number && (
                    <p style={{ fontSize: '0.9rem', color: 'var(--cc-text-muted)', margin: '0 0 0.35rem' }}>
                      <strong>Office Number:</strong> {order.office_number}
                    </p>
                  )}
                  {order.instructions && (
                    <p style={{ fontSize: '0.9rem', color: 'var(--cc-text-muted)', marginTop: 0 }}>
                      <strong>Instructions:</strong> {order.instructions}
                    </p>
                  )}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem' }}>
                  <a
                    href={whatsappUrlWithUpiRef}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-whatsapp"
                  >
                    <MessageCircle size={18} />{' '}
                    {isUpiSelected
                      ? 'Send Order & Screenshot on WhatsApp'
                      : 'Open WhatsApp with Order Summary'}
                  </a>
                  {!isUpiSelected && !showQrOnCounterOrder && (
                    <button
                      type="button"
                      className="btn btn-dark"
                      onClick={() => setShowQrOnCounterOrder(true)}
                    >
                      <QrCode size={17} /> Pay Now via UPI QR
                    </button>
                  )}
                  <Link to="/menu" className="btn btn-outline">
                    Back to Menu
                  </Link>
                </div>
              </div>

              {showQrCard && (
                <div className="form-card upi-qr-panel">
                  <div className="upi-qr-header">
                    <div>
                      <p className="section-eyebrow" style={{ marginBottom: '0.2rem' }}>
                        Step 2 · Instant UPI Payment
                      </p>
                      <h2 style={{ fontFamily: 'var(--font-display)', margin: 0 }}>
                        Scan &amp; Pay via UPI
                      </h2>
                    </div>
                    <span className="upi-amount-pill">{formatINR(order.total_amount)}</span>
                  </div>

                  <div className="upi-qr-box">
                    <img
                      src="/images/payment-upi-qr.png"
                      alt={`Chai Chaska UPI Payment QR Code (${BRAND.upiId})`}
                      className="upi-qr-img"
                    />
                  </div>

                  <div className="upi-id-row">
                    <span className="upi-id-text">
                      UPI ID: <strong>{BRAND.upiId}</strong>
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm upi-copy-btn"
                      onClick={handleCopyUpiId}
                    >
                      {copiedUpi ? (
                        <>
                          <Check size={14} /> Copied
                        </>
                      ) : (
                        <>
                          <Copy size={14} /> Copy
                        </>
                      )}
                    </button>
                  </div>

                  <p className="upi-apps-label">
                    Accepted on Paytm • GPay • PhonePe • BHIM • Any UPI App
                  </p>

                  {upiIntentUrl && (
                    <div className="upi-mobile-action">
                      <a href={upiIntentUrl} className="btn btn-outline btn-sm">
                        Open UPI App on Mobile
                      </a>
                    </div>
                  )}

                  <ol className="upi-steps-list">
                    <li>
                      Scan this QR code and pay <strong>{formatINR(order.total_amount)}</strong>.
                    </li>
                    <li>
                      Enter your UPI Ref / UTR below (optional) or attach your payment screenshot
                      in WhatsApp for Order <strong>{order.order_reference}</strong>.
                    </li>
                  </ol>

                  <div className="form-group" style={{ marginBottom: '1rem' }}>
                    <label className="form-label" htmlFor="upi-ref">
                      UPI Transaction Ref / UTR (Optional)
                    </label>
                    <input
                      id="upi-ref"
                      name="upiRef"
                      className="form-control"
                      value={upiRef}
                      onChange={(e) => setUpiRef(e.target.value)}
                      placeholder="e.g. 412345678901 (included in WhatsApp message)"
                    />
                  </div>

                  <a
                    href={whatsappUrlWithUpiRef}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-whatsapp"
                    style={{ width: '100%' }}
                  >
                    <MessageCircle size={18} /> I&apos;ve Paid — Send on WhatsApp
                  </a>
                </div>
              )}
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
            Review your items, pick how you would like to pay, and submit to get your order
            reference and WhatsApp confirmation link.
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
                {unavailableItems.length > 0 && (
                  <div className="alert alert-error">
                    Please remove unavailable item(s) marked below before placing your order.
                  </div>
                )}
                {items.map((item) => (
                  <div key={item.id} className="cart-item-row">
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700 }}>
                        {item.name}
                        {item.unavailable && <span className="unavailable-pill">Unavailable</span>}
                      </div>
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
                  Customer &amp; Payment Details
                </h2>

                <div className="alert alert-warning">
                  {paymentMethod === 'upi_qr'
                    ? 'Your UPI payment QR will appear immediately after you submit your order with your verified total and Order Reference.'
                    : `Submitting saves your order and opens WhatsApp (${BRAND.phoneDisplay}) so you can pay when picking up at the café.`}
                </div>

                {error && <div className="alert alert-error">{error}</div>}

                <form className="form-grid" onSubmit={handleSubmitOrder} noValidate>
                  <div className="form-group">
                    <label className="form-label" htmlFor="checkout-name">
                      Your Name *
                    </label>
                    <input
                      id="checkout-name"
                      name="customerName"
                      type="text"
                      autoComplete="name"
                      maxLength={80}
                      className={`form-control${fieldErrors.customerName ? ' is-invalid' : ''}`}
                      value={customerName}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        setCustomerName(nextVal);
                        if (fieldErrors.customerName) validateSingleField('customerName', nextVal);
                      }}
                      onBlur={(e) => validateSingleField('customerName', e.target.value)}
                      required
                      aria-invalid={Boolean(fieldErrors.customerName)}
                      placeholder="Enter your name"
                    />
                    {fieldErrors.customerName && (
                      <div className="field-error" role="alert">
                        {fieldErrors.customerName}
                      </div>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="checkout-phone">
                      Phone / WhatsApp Number *
                    </label>
                    <input
                      id="checkout-phone"
                      name="customerPhone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      maxLength={16}
                      className={`form-control${fieldErrors.customerPhone ? ' is-invalid' : ''}`}
                      value={customerPhone}
                      onChange={(e) => {
                        const cleaned = normalizePhoneInput(e.target.value);
                        setCustomerPhone(cleaned);
                        if (fieldErrors.customerPhone) validateSingleField('customerPhone', cleaned);
                      }}
                      onBlur={(e) => validateSingleField('customerPhone', e.target.value)}
                      required
                      aria-invalid={Boolean(fieldErrors.customerPhone)}
                      placeholder="10-digit mobile number (e.g. 9876543210)"
                    />
                    {fieldErrors.customerPhone && (
                      <div className="field-error" role="alert">
                        {fieldErrors.customerPhone}
                      </div>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="checkout-office">
                      Office Number (Optional)
                    </label>
                    <input
                      id="checkout-office"
                      name="officeNumber"
                      type="text"
                      className={`form-control${fieldErrors.officeNumber ? ' is-invalid' : ''}`}
                      value={officeNumber}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        setOfficeNumber(nextVal);
                        if (fieldErrors.officeNumber) validateSingleField('officeNumber', nextVal);
                      }}
                      onBlur={(e) => validateSingleField('officeNumber', e.target.value)}
                      maxLength={80}
                      aria-invalid={Boolean(fieldErrors.officeNumber)}
                      placeholder="e.g. TF-42, 3rd Floor (for office delivery)"
                    />
                    {fieldErrors.officeNumber && (
                      <div className="field-error" role="alert">
                        {fieldErrors.officeNumber}
                      </div>
                    )}
                  </div>

                  <div className="form-group">
                    <span className="form-label">Payment Method *</span>
                    <div className="payment-methods" role="radiogroup" aria-label="Payment method">
                      <button
                        type="button"
                        role="radio"
                        aria-checked={paymentMethod === 'upi_qr'}
                        className={`payment-method-option ${paymentMethod === 'upi_qr' ? 'active' : ''}`}
                        onClick={() => setPaymentMethod('upi_qr')}
                      >
                        <QrCode size={18} />
                        <div>
                          <strong>UPI QR Payment</strong>
                          <span>Paytm, GPay, PhonePe or any UPI app</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={paymentMethod === 'pay_at_cafe'}
                        className={`payment-method-option ${paymentMethod === 'pay_at_cafe' ? 'active' : ''}`}
                        onClick={() => setPaymentMethod('pay_at_cafe')}
                      >
                        <Store size={18} />
                        <div>
                          <strong>Pay at Café</strong>
                          <span>Cash or Counter UPI on pickup</span>
                        </div>
                      </button>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="checkout-notes">
                      Order Instructions (Optional)
                    </label>
                    <textarea
                      id="checkout-notes"
                      name="instructions"
                      rows={3}
                      className="form-control"
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      placeholder="Less sugar in chai, extra chutney, dine-in / takeaway..."
                    />
                  </div>

                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {paymentMethod === 'upi_qr' ? <QrCode size={18} /> : <MessageCircle size={18} />}
                    {submitting
                      ? 'Creating Order...'
                      : paymentMethod === 'upi_qr'
                        ? 'Submit Order & Show UPI QR'
                        : 'Submit Order & Open WhatsApp'}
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
