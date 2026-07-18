import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { api } from '../api/client.js';
import { useAuth } from './AuthContext.jsx';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { token } = useAuth();
  const [items, setItems] = useState([]);
  const [subtotalCents, setSubtotalCents] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    if (!token) {
      setItems([]);
      setSubtotalCents(0);
      return;
    }
    setLoading(true);
    try {
      const data = await api.get('/cart', token);
      setItems(data.items);
      setSubtotalCents(data.subtotalCents);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addItem = useCallback(
    async (variantId, quantity = 1) => {
      if (!token) {
        throw new Error('Please log in to add items to your cart.');
      }
      setError(null);
      const data = await api.post('/cart', { variantId, quantity }, token);
      setItems(data.items);
      setSubtotalCents(data.subtotalCents);
      setIsOpen(true);
    },
    [token]
  );

  const updateQuantity = useCallback(
    async (cartItemId, quantity) => {
      const data = await api.put(`/cart/${cartItemId}`, { quantity }, token);
      setItems(data.items);
      setSubtotalCents(data.subtotalCents);
    },
    [token]
  );

  const removeItem = useCallback(
    async (cartItemId) => {
      const data = await api.del(`/cart/${cartItemId}`, token);
      setItems(data.items);
      setSubtotalCents(data.subtotalCents);
    },
    [token]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        subtotalCents,
        loading,
        error,
        isOpen,
        setIsOpen,
        addItem,
        updateQuantity,
        removeItem,
        refresh,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
