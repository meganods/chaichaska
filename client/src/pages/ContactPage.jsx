import { useState } from 'react';
import { Clock, Instagram, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { BRAND } from '../data/brandInfo';
import { api } from '../services/api';

export default function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const res = await api.submitContact(form);
      setSuccessMsg(res.message || 'Message sent successfully!');
      setForm({ name: '', phone: '', email: '', subject: '', message: '' });
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <p className="hero-script" style={{ marginBottom: 0 }}>
            Visit Us or Say Hello
          </p>
          <h1>Contact Chai Chaska</h1>
          <p>
            Questions about group orders, party thalis, feedback, or table bookings? Send us a
            message or drop by our café.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container grid-2" style={{ alignItems: 'start' }}>
          <div className="form-card">
            <h2 style={{ fontFamily: 'var(--font-display)', marginTop: 0 }}>Café Details</h2>
            <div style={{ display: 'grid', gap: '1.1rem', marginTop: '1rem' }}>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                <MapPin size={20} color="var(--cc-amber)" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong>Address</strong>
                  <div style={{ color: 'var(--cc-text-muted)' }}>{BRAND.address}</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                <Phone size={20} color="var(--cc-amber)" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong>Phone &amp; Orders</strong>
                  <div>
                    <a href={`tel:${BRAND.phoneRaw}`}>{BRAND.phoneDisplay}</a>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                <MessageCircle size={20} color="#1f8a4c" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong>WhatsApp Business</strong>
                  <div>
                    <a
                      href={`https://wa.me/${BRAND.whatsappNumber}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: '#1f8a4c', fontWeight: 700 }}
                    >
                      Message {BRAND.phoneDisplay} on WhatsApp →
                    </a>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                <Instagram size={20} color="var(--cc-terracotta)" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong>Instagram</strong>
                  <div>
                    <a href={BRAND.instagramUrl} target="_blank" rel="noreferrer">
                      {BRAND.instagramHandle}
                    </a>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                <Clock size={20} color="var(--cc-amber)" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong>Hours</strong>
                  <div style={{ color: 'var(--cc-text-muted)' }}>{BRAND.hours}</div>
                  <div style={{ color: 'var(--cc-text-muted)' }}>{BRAND.openDays}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="form-card">
            <h2 style={{ fontFamily: 'var(--font-display)', marginTop: 0 }}>Send Us a Message</h2>

            {successMsg && <div className="alert alert-success">{successMsg}</div>}
            {errorMsg && <div className="alert alert-error">{errorMsg}</div>}

            <form className="form-grid" onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="contact-name">
                  Your Name *
                </label>
                <input
                  id="contact-name"
                  name="name"
                  className="form-control"
                  value={form.name}
                  onChange={handleChange}
                  required
                  placeholder="Enter your full name"
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="contact-phone">
                    Phone Number *
                  </label>
                  <input
                    id="contact-phone"
                    name="phone"
                    className="form-control"
                    value={form.phone}
                    onChange={handleChange}
                    required
                    placeholder="10-digit mobile number"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="contact-email">
                    Email (Optional)
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    className="form-control"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="contact-subject">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  name="subject"
                  className="form-control"
                  value={form.subject}
                  onChange={handleChange}
                  placeholder="Bulk tea order, feedback, event inquiry..."
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="contact-message">
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={4}
                  className="form-control"
                  value={form.message}
                  onChange={handleChange}
                  required
                  placeholder="Tell us how we can help..."
                />
              </div>

              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <Send size={16} /> {submitting ? 'Sending...' : 'Submit Message'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
