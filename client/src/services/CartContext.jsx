import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  calculateCartSummary,
  loadCart,
  reconcileCartWithProducts,
  saveCart,
} from './cartStorage';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => loadCart());
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    saveCart(items);
  }, [items]);

  const addItem = useCallback((product, qty = 1) => {
    if (!product || product.is_available === false) return;
    setItems((prev) => {
      const existing = prev.find(
        (i) => i.id === product.id || (product.slug && i.slug === product.slug)
      );
      if (existing) {
        return prev.map((i) =>
          i.id === existing.id
            ? {
                ...i,
                id: product.id,
                slug: product.slug || i.slug || '',
                name: product.name,
                price: Number(product.price),
                unavailable: false,
                quantity: Math.min(50, i.quantity + qty),
              }
            : i
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          slug: product.slug || '',
          name: product.name,
          price: Number(product.price),
          image_url: product.image_url || '',
          category_name: product.category_name || '',
          quantity: qty,
          unavailable: false,
        },
      ];
    });
  }, []);

  const syncWithProducts = useCallback((liveProducts) => {
    setItems((prev) => {
      const reconciled = reconcileCartWithProducts(prev, liveProducts);
      return reconciled.changed ? reconciled.items : prev;
    });
  }, []);

  const updateQuantity = useCallback((productId, nextQty) => {
    if (nextQty <= 0) {
      setItems((prev) => prev.filter((i) => i.id !== productId));
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.id === productId ? { ...i, quantity: Math.min(50, nextQty) } : i))
    );
  }, []);

  const removeItem = useCallback((productId) => {
    setItems((prev) => prev.filter((i) => i.id !== productId));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const summary = useMemo(() => calculateCartSummary(items), [items]);

  const value = {
    items,
    itemCount: summary.itemCount,
    subtotal: summary.subtotal,
    drawerOpen,
    openDrawer: () => setDrawerOpen(true),
    closeDrawer: () => setDrawerOpen(false),
    addItem,
    syncWithProducts,
    updateQuantity,
    removeItem,
    clearCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
