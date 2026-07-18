import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../api/client.js';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatPKR } from '../utils/money.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import ProductDetailSkeleton from '../components/skeletons/ProductDetailSkeleton.jsx';

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { addItem } = useCart();
  const { notify } = useToast();

  const [product, setProduct] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);

  usePageTitle(product ? `${product.name} — IRIS` : 'IRIS');

  useEffect(() => {
    setLoading(true);
    setLoadError('');
    api
      .get(`/products/${slug}`)
      .then((data) => {
        setProduct(data.product);
        const firstInStock = data.product.variants.find((v) => v.stock_quantity > 0);
        setSelectedVariantId(firstInStock ? firstInStock.id : data.product.variants[0]?.id ?? null);
      })
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  async function handleAddToCart() {
    if (!token) {
      navigate('/login', { state: { from: `/products/${slug}` } });
      return;
    }
    if (!selectedVariantId) return;

    setAdding(true);
    try {
      await addItem(selectedVariantId, 1);
      notify('Added to cart.', { type: 'success' });
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Could not add to cart.', { type: 'error' });
    } finally {
      setAdding(false);
    }
  }

  if (loading) return <ProductDetailSkeleton />;
  if (!product) return <p className="max-w-6xl mx-auto px-4 py-16 text-red-700">{loadError || 'Product not found.'}</p>;

  const selectedVariant = product.variants.find((v) => v.id === selectedVariantId);

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 grid md:grid-cols-2 gap-10">
      <div>
        <div className="aspect-[3/4] bg-espresso/5 overflow-hidden">
          <img
            src={product.images[activeImage]?.url}
            alt={product.images[activeImage]?.alt_text || product.name}
            className="w-full h-full object-cover"
          />
        </div>
        {product.images.length > 1 && (
          <div className="flex gap-2 mt-3">
            {product.images.map((img, i) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveImage(i)}
                className={`w-16 h-20 overflow-hidden border-2 focus-ring ${
                  i === activeImage ? 'border-oxblood' : 'border-transparent'
                }`}
              >
                <img src={img.url} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        <p className="text-xs uppercase tracking-wide text-taupe">{product.category_name}</p>
        <h1 className="font-display text-3xl mt-1">{product.name}</h1>
        <p className="text-xl text-oxblood mt-3">{formatPKR(product.price_cents)}</p>
        <div className="thread-divider my-6" />
        <p className="text-sm text-espresso/80 leading-relaxed">{product.description}</p>

        <fieldset className="mt-8">
          <legend className="text-sm uppercase tracking-wide mb-2">Size</legend>
          <div className="flex flex-wrap gap-2">
            {product.variants.map((v) => (
              <button
                key={v.id}
                type="button"
                disabled={v.stock_quantity === 0}
                onClick={() => setSelectedVariantId(v.id)}
                className={`px-4 py-2 border text-sm focus-ring ${
                  v.id === selectedVariantId
                    ? 'border-oxblood text-oxblood'
                    : 'border-espresso/20 hover:border-espresso'
                } ${v.stock_quantity === 0 ? 'opacity-30 cursor-not-allowed line-through' : ''}`}
              >
                {v.size}
              </button>
            ))}
          </div>
          {selectedVariant && selectedVariant.stock_quantity > 0 && selectedVariant.stock_quantity <= 5 && (
            <p className="text-xs text-oxblood mt-2">Only {selectedVariant.stock_quantity} left.</p>
          )}
        </fieldset>

        <button
          type="button"
          onClick={handleAddToCart}
          disabled={!selectedVariant || selectedVariant.stock_quantity === 0 || adding}
          className="mt-6 w-full md:w-auto px-8 py-3 bg-oxblood text-ivory tracking-wide hover:bg-oxbloodDark transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-ring"
        >
          {!selectedVariant || selectedVariant.stock_quantity === 0
            ? 'Out of stock'
            : adding
              ? 'Adding…'
              : 'Add to cart'}
        </button>
      </div>
    </div>
  );
}
