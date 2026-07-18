import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../api/client.js';
import { formatPKR } from '../../utils/money.js';

export default function AdminDashboard() {
  const { token } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get('/admin/stats', token).then(setStats);
  }, [token]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display text-3xl">Admin</h1>
        <nav className="flex gap-4 text-sm">
          <Link to="/admin" className="hover:text-oxblood">Dashboard</Link>
          <Link to="/admin/products" className="hover:text-oxblood">Products</Link>
          <Link to="/admin/orders" className="hover:text-oxblood">Orders</Link>
        </nav>
      </div>

      {!stats ? (
        <p className="text-taupe">Loading…</p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-4 mb-10">
            <div className="border border-espresso/10 p-5">
              <p className="text-xs uppercase text-taupe">Total Orders</p>
              <p className="font-display text-3xl">{stats.totalOrders}</p>
            </div>
            <div className="border border-espresso/10 p-5">
              <p className="text-xs uppercase text-taupe">Revenue</p>
              <p className="font-display text-3xl">{formatPKR(stats.revenueCents)}</p>
            </div>
            <div className="border border-espresso/10 p-5">
              <p className="text-xs uppercase text-taupe">Pending Orders</p>
              <p className="font-display text-3xl">{stats.pendingOrders}</p>
            </div>
          </div>

          <h2 className="font-display text-xl mb-4">Low Stock (≤ 5 units)</h2>
          {stats.lowStock.length === 0 ? (
            <p className="text-taupe text-sm">Nothing low on stock.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b border-espresso/10">
                  <th className="py-2">Product</th>
                  <th className="py-2">Size</th>
                  <th className="py-2">Stock</th>
                </tr>
              </thead>
              <tbody>
                {stats.lowStock.map((row, i) => (
                  <tr key={i} className="border-b border-espresso/5">
                    <td className="py-2">{row.product_name}</td>
                    <td className="py-2">{row.size}</td>
                    <td className={`py-2 ${row.stock_quantity === 0 ? 'text-red-700' : 'text-oxblood'}`}>
                      {row.stock_quantity}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  );
}
