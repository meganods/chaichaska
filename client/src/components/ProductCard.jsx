import { useState } from 'react';
import { Plus, Minus } from 'lucide-react';
import { resolveAssetUrl } from '../services/api';
import { formatINR } from '../services/cartStorage';
import { useCart } from '../services/CartContext';

export default function ProductCard({ product }) {
  const { items, addItem, updateQuantity } = useCart();
  const [imgFailed, setImgFailed] = useState(false);

  const cartEntry = items.find((i) => i.id === product.id);
  const qty = cartEntry?.quantity || 0;

  const fallbackImg = `/images/categories/${product.category_slug || 'tea'}.svg`;
  const primaryImg = resolveAssetUrl(product.image_url);
  const currentSrc = !imgFailed && primaryImg ? primaryImg : fallbackImg;
  const isIllustration = currentSrc.endsWith('.svg');

  return (
    <article className="vintage-card product-card">
      <div className="product-media">
        <img
          src={currentSrc}
          alt={product.name}
          loading="lazy"
          className={isIllustration ? 'is-illustration' : 'is-photo'}
          onError={() => setImgFailed(true)}
        />
        {product.badge && <span className="product-badge">{product.badge}</span>}
        <span className="veg-mark" title="Pure Vegetarian" aria-label="Vegetarian" />
      </div>

      <div className="product-body">
        <div className="product-cat">{product.category_name}</div>
        <h3 className="product-name">{product.name}</h3>
        <p className="product-desc">
          {product.description || 'Prepared fresh to order at Chai Chaska.'}
        </p>

        <div className="product-footer">
          <span className="price-tag">{formatINR(product.price)}</span>

          {product.is_available === false ? (
            <span
              style={{
                fontSize: '0.8rem',
                fontWeight: 700,
                color: 'var(--cc-danger)',
                padding: '0.3rem 0.65rem',
                borderRadius: '999px',
                background: 'var(--cc-danger-soft)',
              }}
            >
              Unavailable
            </span>
          ) : qty > 0 ? (
            <div className="qty-stepper" aria-label={`Quantity controls for ${product.name}`}>
              <button
                type="button"
                className="qty-btn"
                onClick={() => updateQuantity(product.id, qty - 1)}
                aria-label={`Decrease ${product.name}`}
              >
                <Minus size={14} />
              </button>
              <span className="qty-value">{qty}</span>
              <button
                type="button"
                className="qty-btn"
                onClick={() => updateQuantity(product.id, qty + 1)}
                aria-label={`Increase ${product.name}`}
              >
                <Plus size={14} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => addItem(product, 1)}
            >
              <Plus size={15} /> Add
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
