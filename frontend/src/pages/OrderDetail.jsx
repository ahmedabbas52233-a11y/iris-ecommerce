import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api/client.js';
import { formatPKR } from '../utils/money.js';

export default function OrderDetail() {
  const { id } = useParams();
  const { token } = useAuth();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/orders/${id}`, token)
      .then((data) => setOrder(data.order))
      .catch((err) => setError(err.message));
  }, [id, token]);

  if (error) return <p className="max-w-xl mx-auto px-4 py-16 text-red-700">{error}</p>;
  if (!order) return <p className="max-w-xl mx-auto px-4 py-16 text-taupe">Loading…</p>;

  return (
    <div className="max-w-xl mx-auto px-4 py-16 text-center">
      <h1 className="font-display text-3xl mb-2">Thank you</h1>
      <p className="text-taupe mb-8">Order #{order.id} has been placed and is {order.status}.</p>

      <div className="text-left border border-espresso/10 p-5 mb-8">
        {order.items.map((item) => (
          <div key={item.id} className="flex justify-between text-sm py-1">
            <span>
              {item.product_name} ({item.size}) × {item.quantity}
            </span>
            <span>{formatPKR(item.unit_price_cents * item.quantity)}</span>
          </div>
        ))}
        <div className="thread-divider my-3" />
        <div className="flex justify-between text-sm">
          <span>Shipping</span>
          <span>{order.shipping_cents === 0 ? 'Free' : formatPKR(order.shipping_cents)}</span>
        </div>
        <div className="flex justify-between font-medium mt-1">
          <span>Total</span>
          <span>{formatPKR(order.total_cents)}</span>
        </div>
      </div>

      <Link to="/" className="text-oxblood hover:underline text-sm">Continue shopping</Link>
    </div>
  );
}
