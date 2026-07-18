import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ApiError } from '../api/client.js';
import { formatPKR } from '../utils/money.js';

export default function CartDrawer() {
  const { items, subtotalCents, isOpen, setIsOpen, updateQuantity, removeItem } = useCart();
  const { notify } = useToast();

  async function handleQuantityChange(cartItemId, quantity) {
    try {
      await updateQuantity(cartItemId, quantity);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Could not update quantity.', { type: 'error' });
    }
  }

  async function handleRemove(cartItemId) {
    try {
      await removeItem(cartItemId);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Could not remove item.', { type: 'error' });
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        className="absolute inset-0 bg-espresso/50"
        onClick={() => setIsOpen(false)}
        aria-label="Close cart"
      />
      <div className="relative bg-ivory w-full max-w-sm h-full flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-espresso/10">
          <h2 className="font-display text-xl">Your Cart</h2>
          <button type="button" onClick={() => setIsOpen(false)} className="focus-ring" aria-label="Close">
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {items.length === 0 && <p className="text-sm text-taupe">Your cart is empty.</p>}
          {items.map((item) => (
            <div key={item.cart_item_id} className="flex gap-3">
              <img src={item.image_url} alt="" className="w-16 h-20 object-cover flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{item.product_name}</p>
                <p className="text-xs text-taupe">Size: {item.size}</p>
                <p className="text-xs text-oxblood">{formatPKR(item.price_cents)}</p>
                <div className="flex items-center gap-2 mt-1">
                  <button
                    type="button"
                    onClick={() => handleQuantityChange(item.cart_item_id, item.quantity - 1)}
                    className="w-6 h-6 border border-espresso/20 focus-ring"
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span className="text-sm w-4 text-center">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => handleQuantityChange(item.cart_item_id, item.quantity + 1)}
                    disabled={item.quantity >= item.stock_quantity}
                    className="w-6 h-6 border border-espresso/20 focus-ring disabled:opacity-30"
                    aria-label="Increase quantity"
                    title={item.quantity >= item.stock_quantity ? 'No more stock available' : ''}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(item.cart_item_id)}
                    className="ml-2 text-xs text-taupe hover:text-oxblood focus-ring"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {items.length > 0 && (
          <div className="border-t border-espresso/10 px-5 py-4">
            <div className="flex justify-between text-sm mb-3">
              <span>Subtotal</span>
              <span className="font-medium">{formatPKR(subtotalCents)}</span>
            </div>
            <Link
              to="/checkout"
              onClick={() => setIsOpen(false)}
              className="block text-center bg-oxblood text-ivory py-3 tracking-wide hover:bg-oxbloodDark transition-colors focus-ring"
            >
              Checkout
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
