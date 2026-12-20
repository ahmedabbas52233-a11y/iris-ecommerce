
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { api, ApiError } from '../../api/client.js';
import { formatPKR } from '../../utils/money.js';

function emptyVariant() {
  return { size: '', stockQuantity: '' };
}

export default function AdminProducts() {
  const { token } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [expandedSlug, setExpandedSlug] = useState(null);
  const [expandedProduct, setExpandedProduct] = useState(null);
  const [error, setError] = useState('');
  const [reactivatingId, setReactivatingId] = useState(null);

  const [form, setForm] = useState({
    name: '',
    categoryId: '',
    priceCents: '',
    description: '',
    sku: '',
    imageUrl: '',
    variants: [emptyVariant()],
  });

  const [createStatus, setCreateStatus] = useState('idle');
  const [createError, setCreateError] = useState('');

  async function loadProducts() {
    try {
      const data = await api.get('/admin/products', token);
      setProducts(data.products);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load products.');
    }
  }

  useEffect(() => {
    loadProducts();
    api.get('/categories')
      .then((data) => setCategories(data.categories))
      .catch(() => setError('Could not load categories.'));
  }, [token]);

  async function toggleExpand(slug) {
    if (expandedSlug === slug) {
      setExpandedSlug(null);
      setExpandedProduct(null);
      return;
    }

    try {
      const data = await api.get(`/products/${slug}`);
      setExpandedSlug(slug);
      setExpandedProduct(data.product);
      setError('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load product details.');
    }
  }

  async function reactivateProduct(productId) {
    setError('');
    setReactivatingId(productId);

    try {
      await api.put(`/admin/products/${productId}/reactivate`, {}, token);
      await loadProducts();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reactivate product.');
    } finally {
      setReactivatingId(null);
    }
  }

  async function updateStock(variantId, stockQuantity) {
    setError('');

    try {
      await api.put(
        `/products/variants/${variantId}/stock`,
        { stockQuantity: Number(stockQuantity) },
        token
      );

      const data = await api.get(`/products/${expandedSlug}`);
      setExpandedProduct(data.product);
      await loadProducts();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update stock.');
    }
  }

  function updateVariantField(index, field, value) {
    setForm((f) => {
      const variants = [...f.variants];
      variants[index] = { ...variants[index], [field]: value };
      return { ...f, variants };
    });
  }

  function addVariantRow() {
    setForm((f) => ({
      ...f,
      variants: [...f.variants, emptyVariant()],
    }));
  }

  function removeVariantRow(index) {
    setForm((f) => ({
      ...f,
      variants: f.variants.filter((_, i) => i !== index),
    }));
  }

  async function handleCreate(e) {
    e.preventDefault();
    setCreateStatus('submitting');
    setCreateError('');

    try {
      await api.post(
        '/products',
        {
          name: form.name,
          categoryId: form.categoryId || null,
          priceCents: Math.round(Number(form.priceCents) * 100),
          description: form.description,
          sku: form.sku || undefined,
          images: form.imageUrl
            ? [{ url: form.imageUrl, altText: form.name }]
            : [],
          variants: form.variants
            .filter((v) => v.size)
            .map((v) => ({
              size: v.size,
              stockQuantity: Number(v.stockQuantity) || 0,
            })),
        },
        token
      );

      setForm({
        name: '',
        categoryId: '',
        priceCents: '',
        description: '',
        sku: '',
        imageUrl: '',
        variants: [emptyVariant()],
      });

      setCreateStatus('success');
      await loadProducts();
    } catch (err) {
      setCreateStatus('error');
      setCreateError(
        err instanceof ApiError ? err.message : 'Could not create product.'
      );
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display text-3xl">Products</h1>

        <nav className="flex gap-4 text-sm">
          <Link to="/admin" className="hover:text-oxblood">Dashboard</Link>
          <Link to="/admin/products" className="hover:text-oxblood">Products</Link>
          <Link to="/admin/orders" className="hover:text-oxblood">Orders</Link>
        </nav>
      </div>

      <details className="mb-10 border border-espresso/10 p-5">
        <summary className="font-display text-xl cursor-pointer">
          Add a product
        </summary>

        <form onSubmit={handleCreate} className="mt-5 space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              Name
              <input
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full mt-1 border border-espresso/20 px-3 py-2 focus-ring"
              />
            </label>

            <label className="block">
              Category
              <select
                value={form.categoryId}
                onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                className="w-full mt-1 border border-espresso/20 px-3 py-2 focus-ring"
              >
                <option value="">-- none --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>

            <label className="block">
              Price (Rs.)
              <input
                required
                type="number"
                min="0"
                step="1"
                value={form.priceCents}
                onChange={(e) => setForm((f) => ({ ...f, priceCents: e.target.value }))}
                className="w-full mt-1 border border-espresso/20 px-3 py-2 focus-ring"
              />
            </label>

            <label className="block">
              SKU
              <input
                value={form.sku}
                onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                className="w-full mt-1 border border-espresso/20 px-3 py-2 focus-ring"
              />
            </label>
          </div>

          <label className="block">
            Description
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full mt-1 border border-espresso/20 px-3 py-2 focus-ring"
              rows={3}
            />
          </label>

          <label className="block">
            Image URL
            <input
              value={form.imageUrl}
              onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
              className="w-full mt-1 border border-espresso/20 px-3 py-2 focus-ring"
              placeholder="https://..."
            />
          </label>

          <div>
            <p className="mb-2">Sizes &amp; stock</p>

            {form.variants.map((v, i) => (
              <div key={i} className="flex gap-2 mb-2">
                <input
                  placeholder="Size (e.g. M)"
                  value={v.size}
                  onChange={(e) => updateVariantField(i, 'size', e.target.value)}
                  className="border border-espresso/20 px-3 py-2 flex-1 focus-ring"
                />

                <input
                  placeholder="Stock qty"
                  type="number"
                  min="0"
                  value={v.stockQuantity}
                  onChange={(e) => updateVariantField(i, 'stockQuantity', e.target.value)}
                  className="border border-espresso/20 px-3 py-2 w-32 focus-ring"
                />

                {form.variants.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeVariantRow(i)}
                    className="text-taupe hover:text-oxblood focus-ring"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}

            <button
              type="button"
              onClick={addVariantRow}
              className="text-oxblood text-xs hover:underline focus-ring"
            >
              + Add size
            </button>
          </div>

          {createError && <p className="text-red-700">{createError}</p>}
          {createStatus === 'success' && (
            <p className="text-oxblood">Product created.</p>
          )}

          <button
            type="submit"
            disabled={createStatus === 'submitting'}
            className="bg-oxblood text-ivory px-6 py-2 tracking-wide hover:bg-oxbloodDark disabled:opacity-60 focus-ring"
          >
            {createStatus === 'submitting' ? 'Creating...' : 'Create Product'}
          </button>
        </form>
      </details>

      {error && <p className="text-sm text-red-700 mb-4">{error}</p>}

      <div className="space-y-3">
        {products.map((p) => (
          <div key={p.id} className="border border-espresso/10">
            <div className="flex items-center justify-between gap-4 p-4">
              <button
                type="button"
                disabled={!p.is_active}
                onClick={() => toggleExpand(p.slug)}
                className="flex-1 flex items-center justify-between text-left focus-ring disabled:cursor-default"
              >
                <span className="text-sm font-medium">{p.name}</span>
                <span className="text-sm text-oxblood">
                  {formatPKR(p.price_cents)}
                </span>
              </button>

              <div className="flex items-center gap-3">
                {p.is_active ? (
                  <span className="text-xs text-green-700 font-medium">
                    Active
                  </span>
                ) : (
                  <>
                    <span className="text-xs text-red-700 font-medium">
                      Inactive
                    </span>

                    <button
                      type="button"
                      disabled={reactivatingId === p.id}
                      onClick={() => reactivateProduct(p.id)}
                      className="text-xs bg-oxblood text-ivory px-3 py-2 hover:bg-oxbloodDark disabled:opacity-60 focus-ring"
                    >
                      {reactivatingId === p.id ? 'Reactivating...' : 'Reactivate'}
                    </button>
                  </>
                )}
              </div>
            </div>

            {expandedSlug === p.slug && expandedProduct && (
              <div className="border-t border-espresso/10 p-4">
                <p className="text-xs uppercase text-taupe mb-2">
                  Stock by size
                </p>

                <div className="space-y-2">
                  {expandedProduct.variants.map((v) => (
                    <div key={v.id} className="flex items-center gap-3 text-sm">
                      <span className="w-24">{v.size}</span>

                      <input
                        type="number"
                        min="0"
                        defaultValue={v.stock_quantity}
                        onBlur={(e) => {
                          if (Number(e.target.value) !== v.stock_quantity) {
                            updateStock(v.id, e.target.value);
                          }
                        }}
                        className="border border-espresso/20 px-2 py-1 w-24 focus-ring"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
