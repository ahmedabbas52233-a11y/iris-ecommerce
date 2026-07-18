import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import ProductCard from '../components/ProductCard.jsx';
import ProductGridSkeleton from '../components/skeletons/ProductGridSkeleton.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const page = Number(searchParams.get('page')) || 1;

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  usePageTitle(q ? `“${q}” — IRIS` : 'Search — IRIS');

  useEffect(() => {
    if (!q) {
      setProducts([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);

    api
      .get(`/products?q=${encodeURIComponent(q)}&page=${page}&limit=12`)
      .then((data) => {
        if (cancelled) return;
        setProducts(data.products);
        setPagination(data.pagination);
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [q, page]);

  const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.limit));

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="font-display text-3xl mb-6">
        {q ? (
          <>
            Results for <span className="text-oxblood">&ldquo;{q}&rdquo;</span>
          </>
        ) : (
          'Search'
        )}
      </h1>

      {!q && <p className="text-taupe">Use the search box in the header to find something.</p>}
      {loading && <ProductGridSkeleton />}
      {error && <p className="text-red-700">{error}</p>}
      {q && !loading && !error && products.length === 0 && (
        <p className="text-taupe">No products matched &ldquo;{q}&rdquo;.</p>
      )}

      {!loading && !error && products.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex gap-2 justify-center mt-10">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                next.set('page', String(p));
                setSearchParams(next);
              }}
              className={`w-9 h-9 border focus-ring ${
                p === page ? 'bg-espresso text-ivory border-espresso' : 'border-espresso/20 hover:border-espresso'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
