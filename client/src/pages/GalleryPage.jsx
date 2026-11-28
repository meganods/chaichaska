import { useState } from 'react';
import { X } from 'lucide-react';
import { GALLERY_ITEMS } from '../data/brandInfo';

export default function GalleryPage() {
  const [selected, setSelected] = useState(null);

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <p className="hero-script" style={{ marginBottom: 0 }}>
            Visual Showcase
          </p>
          <h1>Chai Chaska Gallery</h1>
          <p>
            Explore our vintage menu board, official café seal, and signature kitchen offerings.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="grid-3">
            {GALLERY_ITEMS.map((item) => (
              <article
                key={item.id}
                className="vintage-card"
                style={{ cursor: 'pointer' }}
                onClick={() => setSelected(item)}
              >
                <img
                  src={item.image}
                  alt={item.title}
                  className={`gallery-card-img ${item.fit === 'contain' ? 'is-contain' : ''}`}
                />
                <div style={{ padding: '1.1rem' }}>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.07em',
                      color: 'var(--cc-terracotta)',
                    }}
                  >
                    {item.tag}
                  </span>
                  <h2
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '1.18rem',
                      margin: '0.25rem 0 0.4rem',
                    }}
                  >
                    {item.title}
                  </h2>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--cc-text-muted)' }}>
                    {item.caption}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {selected && (
        <div
          className="drawer-backdrop"
          style={{ justifyContent: 'center', alignItems: 'center', padding: '1.25rem' }}
          onClick={() => setSelected(null)}
        >
          <div
            className="vintage-card"
            style={{ maxWidth: '780px', width: '100%', background: 'var(--cc-ivory)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.9rem 1.15rem',
                background: 'var(--cc-espresso)',
                color: 'var(--cc-cream)',
              }}
            >
              <strong style={{ fontFamily: 'var(--font-display)' }}>{selected.title}</strong>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close lightbox"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--cc-cream)',
                  cursor: 'pointer',
                }}
              >
                <X size={20} />
              </button>
            </div>
            <img
              src={selected.image}
              alt={selected.title}
              style={{ width: '100%', maxHeight: '72vh', objectFit: 'contain', background: 'var(--cc-espresso-deep)' }}
            />
            <div style={{ padding: '0.95rem 1.15rem', color: 'var(--cc-text-muted)' }}>
              {selected.caption}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
