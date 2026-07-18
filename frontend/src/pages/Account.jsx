import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api/client.js';
import { formatPKR } from '../utils/money.js';

export default function Account() {
  const { user, token, logout } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/orders', token)
      .then((data) => setOrders(data.orders))
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display text-3xl">My Account</h1>
        <button type="button" onClick={logout} className="text-sm text-taupe hover:text-oxblood focus-ring">
          Log out
        </button>
      </div>

      <p className="text-sm text-taupe mb-8">
        {user?.name} · {user?.email}
      </p>

      <h2 className="font-display text-xl mb-4">Order History</h2>
      {loading && <p className="text-taupe text-sm">Loading…</p>}
      {!loading && orders.length === 0 && <p className="text-taupe text-sm">No orders yet.</p>}

      <div className="space-y-4">
        {orders.map((order) => (
          <div key={order.id} className="border border-espresso/10 p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Order #{order.id}</p>
              <p className="text-xs text-taupe">{new Date(order.created_at).toLocaleDateString()}</p>
            </div>
            <div className="text-right">
              <p className="text-sm">{formatPKR(order.total_cents)}</p>
              <span className="text-xs uppercase tracking-wide text-oxblood">{order.status}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
