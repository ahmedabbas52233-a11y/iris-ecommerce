import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { api, ApiError } from '../../api/client.js';
import { formatPKR } from '../../utils/money.js';

// Mirrors the backend's ALLOWED_TRANSITIONS. This is a UX convenience only --
// the backend re-validates and is the actual authority, so this being wrong
// would just mean a rejected request, not a broken state.
const ALLOWED_TRANSITIONS = {
  pending: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

export default function AdminOrders() {
  const { token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');

  function loadOrders() {
    const query = statusFilter ? `?status=${statusFilter}` : '';
    api.get(`/admin/orders${query}`, token).then((data) => setOrders(data.orders));
  }

  useEffect(loadOrders, [token, statusFilter]);

  async function transition(orderId, nextStatus) {
    setError('');
    try {
      await api.put(`/admin/orders/${orderId}/status`, { status: nextStatus }, token);
      loadOrders();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update order.');
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display text-3xl">Orders</h1>
        <nav className="flex gap-4 text-sm">
          <Link to="/admin" className="hover:text-oxblood">Dashboard</Link>
          <Link to="/admin/products" className="hover:text-oxblood">Products</Link>
          <Link to="/admin/orders" className="hover:text-oxblood">Orders</Link>
        </nav>
      </div>

      <select
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
        className="border border-espresso/20 px-3 py-1.5 text-sm mb-6 focus-ring"
      >
        <option value="">All statuses</option>
        {Object.keys(ALLOWED_TRANSITIONS).map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>

      {error && <p className="text-sm text-red-700 mb-4">{error}</p>}

      <div className="space-y-3">
        {orders.map((order) => (
          <div key={order.id} className="border border-espresso/10 p-4 flex items-center justify-between flex-wrap gap-3">
            <div>
              <p className="text-sm font-medium">Order #{order.id} — {order.customer_name}</p>
              <p className="text-xs text-taupe">{order.customer_email} · {new Date(order.created_at).toLocaleDateString()}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm">{formatPKR(order.total_cents)}</span>
              <span className="text-xs uppercase tracking-wide px-2 py-1 bg-espresso/5">{order.status}</span>
              {ALLOWED_TRANSITIONS[order.status].map((next) => (
                <button
                  key={next}
                  type="button"
                  onClick={() => transition(order.id, next)}
                  className="text-xs border border-espresso/20 px-2 py-1 hover:border-oxblood hover:text-oxblood focus-ring"
                >
                  Mark {next}
                </button>
              ))}
            </div>
          </div>
        ))}
        {orders.length === 0 && <p className="text-taupe text-sm">No orders found.</p>}
      </div>
    </div>
  );
}
