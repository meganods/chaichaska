import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Full-width promotional hero banner carousel at the top of the storefront.
 * Auto-rotates every 3 seconds, supports touch swipe and keyboard arrows,
 * and filters the menu to the clicked banner's category.
 */
export default function PromoBannerCarousel({
  banners = [],
  intervalMs = 3000,
  onSelectCategory,
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isTouching, setIsTouching] = useState(false);

  const touchStartXRef = useRef(null);
  const swipedRef = useRef(false);
  const totalSlides = banners.length;

  useEffect(() => {
    if (activeIndex >= totalSlides && totalSlides > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, totalSlides]);

  const goToSlide = useCallback(
    (index) => {
      if (totalSlides === 0) return;
      setActiveIndex((index + totalSlides) % totalSlides);
    },
    [totalSlides]
  );

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  useEffect(() => {
    if (totalSlides <= 1 || isTouching) {
      return undefined;
    }
    const timer = window.setTimeout(goNext, intervalMs);
    return () => window.clearTimeout(timer);
  }, [activeIndex, intervalMs, isTouching, totalSlides, goNext]);

  if (totalSlides === 0) {
    return null;
  }

  const activeBanner = banners[activeIndex] || banners[0];

  const handleTouchStart = (e) => {
    swipedRef.current = false;
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
    setIsTouching(true);
  };

  const handleTouchEnd = (e) => {
    const startX = touchStartXRef.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartXRef.current = null;

    if (startX !== null && endX !== null) {
      const deltaX = endX - startX;
      if (Math.abs(deltaX) > 40) {
        swipedRef.current = true;
        if (deltaX < 0) {
          goNext();
        } else {
          goPrev();
        }
      }
    }
    setIsTouching(false);
  };

  const handleBannerClick = (banner) => {
    if (swipedRef.current) {
      swipedRef.current = false;
      return;
    }
    onSelectCategory?.(banner);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    }
  };

  return (
    <section
      className="promo-banner-section"
      aria-roledescription="carousel"
      aria-label="Chai Chaska Specials"
    >
      <div className="container">
        <div
          className="promo-carousel-card"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={() => setIsTouching(false)}
          onKeyDown={handleKeyDown}
        >
          <div className="promo-viewport">
            <div
              className="promo-track"
              style={{ transform: `translateX(-${activeIndex * 100}%)` }}
            >
              {banners.map((banner, idx) => (
                <button
                  key={banner.id}
                  type="button"
                  className="promo-slide-btn"
                  onClick={() => handleBannerClick(banner)}
                  aria-label={`View ${banner.categoryLabel} in menu`}
                  aria-hidden={idx !== activeIndex}
                  tabIndex={idx === activeIndex ? 0 : -1}
                >
                  <img
                    src={banner.image}
                    alt={banner.alt}
                    className="promo-slide-img"
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="promo-bar">
            <button
              type="button"
              className="promo-cta-btn"
              onClick={() => onSelectCategory?.(activeBanner)}
            >
              <span>Explore {activeBanner.categoryLabel}</span>
              <ArrowRight size={15} />
            </button>

            <div className="promo-controls">
              <button
                type="button"
                className="promo-arrow-btn"
                onClick={goPrev}
                aria-label="Previous banner"
              >
                <ChevronLeft size={16} />
              </button>

              <div className="promo-dots" role="tablist" aria-label="Select featured banner">
                {banners.map((banner, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={banner.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Show ${banner.categoryLabel} banner (${idx + 1} of ${totalSlides})`}
                      className={`promo-dot ${isActive ? 'active' : ''}`}
                      onClick={() => goToSlide(idx)}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                className="promo-arrow-btn"
                onClick={goNext}
                aria-label="Next banner"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
