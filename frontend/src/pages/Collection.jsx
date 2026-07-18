import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import ProductCard from '../components/ProductCard.jsx';
import ProductGridSkeleton from '../components/skeletons/ProductGridSkeleton.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';

const CATEGORY_TITLES = {
  unstitched: 'Unstitched',
  stitched: 'Stitched',
  'ready-to-wear': 'Ready to Wear',
  essentials: 'Essentials',
};

export default function Collection() {
  const { categorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const page = Number(searchParams.get('page')) || 1;
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';

  usePageTitle(`${CATEGORY_TITLES[categorySlug] || categorySlug} — IRIS`);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({ category: categorySlug, page: String(page), limit: '12' });
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);

    api
      .get(`/products?${params.toString()}`)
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
  }, [categorySlug, page, minPrice, maxPrice]);

  function applyPriceFilter(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    const next = new URLSearchParams(searchParams);
    next.set('page', '1');
    if (form.get('minPrice')) next.set('minPrice', form.get('minPrice'));
    else next.delete('minPrice');
    if (form.get('maxPrice')) next.set('maxPrice', form.get('maxPrice'));
    else next.delete('maxPrice');
    setSearchParams(next);
  }

  const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.limit));

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="font-display text-3xl mb-6">{CATEGORY_TITLES[categorySlug] || categorySlug}</h1>

      <form onSubmit={applyPriceFilter} className="flex flex-wrap gap-3 items-end mb-8 text-sm">
        <label className="flex flex-col gap-1">
          Min price (Rs.)
          <input name="minPrice" type="number" min="0" defaultValue={minPrice} className="border border-espresso/20 px-2 py-1 w-32 focus-ring" />
        </label>
        <label className="flex flex-col gap-1">
          Max price (Rs.)
          <input name="maxPrice" type="number" min="0" defaultValue={maxPrice} className="border border-espresso/20 px-2 py-1 w-32 focus-ring" />
        </label>
        <button type="submit" className="bg-espresso text-ivory px-4 py-1.5 focus-ring">
          Apply
        </button>
      </form>

      {loading && <ProductGridSkeleton />}
      {error && <p className="text-red-700">{error}</p>}

      {!loading && !error && products.length === 0 && (
        <p className="text-taupe">No products match these filters.</p>
      )}

      {!loading && !error && (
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
