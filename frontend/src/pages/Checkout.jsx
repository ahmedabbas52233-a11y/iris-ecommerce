import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { api, ApiError } from '../api/client.js';
import { formatPKR } from '../utils/money.js';

export default function Checkout() {
  const { token } = useAuth();
  const { items, subtotalCents, refresh } = useCart();
  const navigate = useNavigate();

  const [form, setForm] = useState({ fullName: '', phone: '', addressLine1: '', city: '', postalCode: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const { order } = await api.post('/orders/checkout', form, token);
      await refresh();
      navigate(`/orders/${order.id}`);
    } catch (err) {
      // A 409 here specifically means stock ran out between adding to cart
      // and checking out -- worth telling the customer exactly that.
      setError(err instanceof ApiError ? err.message : 'Could not place order.');
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <p className="text-taupe">Your cart is empty. Add something before checking out.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 grid md:grid-cols-2 gap-10">
      <div>
        <h1 className="font-display text-3xl mb-6">Shipping Details</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm">
            Full name
            <input required value={form.fullName} onChange={update('fullName')} className="w-full mt-1 border border-espresso/20 px-3 py-2 focus-ring" />
          </label>
          <label className="block text-sm">
            Phone
            <input required value={form.phone} onChange={update('phone')} className="w-full mt-1 border border-espresso/20 px-3 py-2 focus-ring" />
          </label>
          <label className="block text-sm">
            Address
            <input required value={form.addressLine1} onChange={update('addressLine1')} className="w-full mt-1 border border-espresso/20 px-3 py-2 focus-ring" />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label className="block text-sm">
              City
              <input required value={form.city} onChange={update('city')} className="w-full mt-1 border border-espresso/20 px-3 py-2 focus-ring" />
            </label>
            <label className="block text-sm">
              Postal code
              <input value={form.postalCode} onChange={update('postalCode')} className="w-full mt-1 border border-espresso/20 px-3 py-2 focus-ring" />
            </label>
          </div>
          {error && <p className="text-sm text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-oxblood text-ivory py-3 tracking-wide hover:bg-oxbloodDark transition-colors disabled:opacity-60 focus-ring"
          >
            {submitting ? 'Placing order…' : 'Place Order'}
          </button>
          <p className="text-xs text-taupe">Cash on delivery only in this demo -- no payment gateway is wired up.</p>
        </form>
      </div>

      <div>
        <h2 className="font-display text-xl mb-4">Order Summary</h2>
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.cart_item_id} className="flex justify-between text-sm">
              <span>
                {item.product_name} ({item.size}) × {item.quantity}
              </span>
              <span>{formatPKR(item.line_total_cents)}</span>
            </div>
          ))}
        </div>
        <div className="thread-divider my-4" />
        <div className="flex justify-between text-sm font-medium">
          <span>Subtotal</span>
          <span>{formatPKR(subtotalCents)}</span>
        </div>
        <p className="text-xs text-taupe mt-2">
          Free shipping over Rs. 5,000. Otherwise a flat Rs. 250 is added at checkout.
        </p>
      </div>
    </div>
  );
}
