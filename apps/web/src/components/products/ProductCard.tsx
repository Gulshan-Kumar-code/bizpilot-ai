import { Link } from "react-router-dom";
import type { Product } from "../../services/product.service";

export function ProductCard({ businessSlug, product }: { businessSlug: string; product: Product }) {
  const isLowStock = product.stock <= product.minStock && product.stock > 0;
  const isOutOfStock = product.stock === 0;

  return (
    <Link
      to={`/b/${businessSlug}/products/${product.id}`}
      className="rounded-xl border border-base-700 bg-base-800 overflow-hidden hover:border-gold-600 transition-colors group"
    >
      <div className="aspect-square bg-base-700 relative overflow-hidden">
        {product.images[0] ? (
          <img
            src={product.images[0]}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-base-500 text-xs">No image</div>
        )}
        {isOutOfStock && (
          <span className="absolute top-2 left-2 bg-red-900/80 text-red-200 text-[10px] px-2 py-0.5 rounded-full">
            Out of stock
          </span>
        )}
        {isLowStock && (
          <span className="absolute top-2 left-2 bg-amber-900/80 text-amber-200 text-[10px] px-2 py-0.5 rounded-full">
            Low stock
          </span>
        )}
      </div>
      <div className="p-3">
        <div className="text-sm font-medium truncate">{product.name}</div>
        <div className="flex justify-between items-baseline mt-1">
          <span className="text-sm text-base-200">Rs {Number(product.price).toLocaleString()}</span>
          <span className="text-xs text-base-400">{product.stock} in stock</span>
        </div>
        {product.category && <div className="text-xs text-base-400 mt-1">{product.category.name}</div>}
      </div>
    </Link>
  );
}
