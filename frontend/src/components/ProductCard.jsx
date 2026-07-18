import { Link } from 'react-router-dom';
import { formatPKR } from '../utils/money.js';

export default function ProductCard({ product }) {
  return (
    <Link to={`/products/${product.slug}`} className="group block focus-ring">
      <div className="aspect-[3/4] overflow-hidden bg-espresso/5 relative">
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        {!product.in_stock && (
          <span className="absolute top-3 left-3 bg-espresso text-ivory text-xs px-2 py-1 tracking-wide">
            SOLD OUT
          </span>
        )}
      </div>
      <div className="mt-3">
        <p className="text-xs uppercase tracking-wide text-taupe">{product.category_name}</p>
        <h3 className="font-display text-lg text-espresso leading-snug">{product.name}</h3>
        <p className="font-body text-sm text-oxblood mt-1">{formatPKR(product.price_cents)}</p>
      </div>
    </Link>
  );
}
