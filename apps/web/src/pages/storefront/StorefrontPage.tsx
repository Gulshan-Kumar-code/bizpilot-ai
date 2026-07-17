import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ShoppingCart, X, Store } from "lucide-react";
import { storefrontApi, StorefrontProduct } from "../../services/storefront.service";

interface CartLine {
  product: StorefrontProduct;
  quantity: number;
}

export function StorefrontPage() {
  const { businessSlug } = useParams();
  const slug = businessSlug!;

  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<{ id: string; total: string } | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data: storefront } = useQuery({
    queryKey: ["storefront", slug],
    queryFn: () => storefrontApi.getStorefront(slug),
  });

  const { data: products, isLoading } = useQuery({
    queryKey: ["storefront-products", slug, search],
    queryFn: () => storefrontApi.listProducts(slug, { search: search || undefined }),
  });

  function addToCart(product: StorefrontProduct) {
    setCart((prev) => {
      const existing = prev.find((l) => l.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((l) => (l.product.id === product.id ? { ...l, quantity: l.quantity + 1 } : l));
      }
      return [...prev, { product, quantity: 1 }];
    });
    setCartOpen(true);
  }

  function updateQuantity(productId: string, quantity: number) {
    setCart((prev) => prev.map((l) => (l.product.id === productId ? { ...l, quantity } : l)).filter((l) => l.quantity > 0));
  }

  const cartTotal = cart.reduce(
    (sum, l) => sum + Number(l.product.price) * (1 - Number(l.product.discountPct) / 100) * l.quantity,
    0
  );
  const cartCount = cart.reduce((sum, l) => sum + l.quantity, 0);
  const currency = storefront?.currency === "PKR" || !storefront ? "Rs" : storefront.currency;

  async function submitOrder(formData: { name: string; phone: string; email: string; address: string }) {
    setSubmitting(true);
    setCheckoutError(null);
    try {
      const order = await storefrontApi.createOrder(slug, {
        customer: formData,
        items: cart.map((l) => ({ productId: l.product.id, quantity: l.quantity })),
      });
      setConfirmedOrder({ id: order.id, total: order.total });
      setCart([]);
      setCheckingOut(false);
      setCartOpen(false);
    } catch (err: any) {
      setCheckoutError(err?.response?.data?.error?.message ?? "Couldn't place your order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmedOrder) {
    return (
      <div className="min-h-screen bg-base-900 text-base-100 flex items-center justify-center p-6">
        <div className="max-w-sm text-center">
          <div className="w-12 h-12 rounded-full bg-good/20 text-good flex items-center justify-center mx-auto mb-4 text-2xl">
            ✓
          </div>
          <h1 className="font-display text-xl font-semibold mb-2">Order placed!</h1>
          <p className="text-base-400 text-sm mb-1">
            Total: {currency} {Number(confirmedOrder.total).toLocaleString()}
          </p>
          <p className="text-base-500 text-xs mb-6">{storefront?.name} will contact you to confirm delivery details.</p>
          <button
            onClick={() => setConfirmedOrder(null)}
            className="rounded-lg bg-gold-600 hover:brightness-95 text-white px-4 py-2 text-sm font-medium transition"
          >
            Continue shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base-900 text-base-100">
      <header className="border-b border-base-800 px-6 py-4 flex justify-between items-center sticky top-0 bg-base-900/95 backdrop-blur z-20">
        <div className="flex items-center gap-2">
          <Store size={18} className="text-gold-400" />
          <span className="font-display font-semibold">{storefront?.name ?? "Store"}</span>
        </div>
        <button onClick={() => setCartOpen(true)} className="relative rounded-lg border border-base-700 hover:bg-base-800 p-2">
          <ShoppingCart size={18} />
          {cartCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-gold text-base-950 text-[10px] font-medium rounded-full w-4 h-4 flex items-center justify-center">
              {cartCount}
            </span>
          )}
        </button>
      </header>

      <div className="p-6 max-w-5xl mx-auto">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products..."
          className="w-full max-w-sm mb-6 rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm placeholder:text-base-500 focus:outline-none focus:ring-2 focus:ring-gold"
        />

        {isLoading ? (
          <p className="text-base-400 text-sm">Loading products...</p>
        ) : !products || products.items.length === 0 ? (
          <p className="text-base-400 text-sm">No products found.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.items.map((product) => (
              <div key={product.id} className="rounded-xl border border-base-700 bg-base-800/40 overflow-hidden">
                <div className="aspect-square bg-base-700">
                  {product.images[0] ? (
                    <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-base-500 text-xs">No image</div>
                  )}
                </div>
                <div className="p-3">
                  <div className="text-sm text-base-100 truncate">{product.name}</div>
                  <div className="tabular text-sm text-gold-400 mt-1">
                    {currency} {Number(product.price).toLocaleString()}
                  </div>
                  <button
                    onClick={() => addToCart(product)}
                    disabled={product.stock === 0}
                    className="w-full mt-2 rounded-lg bg-gold-600 hover:brightness-95 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-medium py-1.5 transition"
                  >
                    {product.stock === 0 ? "Out of stock" : "Add to cart"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {cartOpen && (
        <div className="fixed inset-0 z-30 flex justify-end">
          <div className="absolute inset-0 bg-black/50" onClick={() => setCartOpen(false)} />
          <div className="relative w-full max-w-sm bg-base-900 border-l border-base-800 h-full flex flex-col">
            <div className="flex justify-between items-center px-4 py-4 border-b border-base-800">
              <h2 className="font-display font-semibold">Your cart</h2>
              <button onClick={() => setCartOpen(false)} className="text-base-400 hover:text-base-100">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {cart.length === 0 ? (
                <p className="text-base-400 text-sm">Your cart is empty.</p>
              ) : (
                cart.map((line) => (
                  <div key={line.product.id} className="flex justify-between items-center text-sm">
                    <div>
                      <div className="text-base-100">{line.product.name}</div>
                      <div className="text-xs text-base-500">
                        {currency} {Number(line.product.price).toLocaleString()} each
                      </div>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={line.product.stock}
                      value={line.quantity}
                      onChange={(e) => updateQuantity(line.product.id, Math.min(line.product.stock, Number(e.target.value)))}
                      className="w-14 rounded-lg bg-base-800 border border-base-700 px-2 py-1 text-center text-sm"
                    />
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && !checkingOut && (
              <div className="p-4 border-t border-base-800">
                <div className="flex justify-between text-sm mb-3">
                  <span className="text-base-400">Total</span>
                  <span className="tabular text-base-100 font-medium">
                    {currency} {cartTotal.toLocaleString()}
                  </span>
                </div>
                <button
                  onClick={() => setCheckingOut(true)}
                  className="w-full rounded-lg bg-gold-600 hover:brightness-95 text-white font-medium py-2 text-sm transition"
                >
                  Checkout
                </button>
              </div>
            )}

            {checkingOut && (
              <CheckoutForm submitting={submitting} error={checkoutError} onCancel={() => setCheckingOut(false)} onSubmit={submitOrder} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function CheckoutForm({
  onSubmit,
  onCancel,
  submitting,
  error,
}: {
  onSubmit: (data: { name: string; phone: string; email: string; address: string }) => void;
  onCancel: () => void;
  submitting: boolean;
  error: string | null;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");

  return (
    <div className="p-4 border-t border-base-800 space-y-3">
      <input
        placeholder="Full name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm placeholder:text-base-500 focus:outline-none focus:ring-2 focus:ring-gold"
      />
      <input
        placeholder="Phone number"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm placeholder:text-base-500 focus:outline-none focus:ring-2 focus:ring-gold"
      />
      <input
        placeholder="Email (optional)"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm placeholder:text-base-500 focus:outline-none focus:ring-2 focus:ring-gold"
      />
      <textarea
        placeholder="Delivery address"
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        rows={2}
        className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm placeholder:text-base-500 focus:outline-none focus:ring-2 focus:ring-gold"
      />
      {error && <p className="text-bad text-xs">{error}</p>}
      <div className="flex gap-2">
        <button onClick={onCancel} className="flex-1 rounded-lg border border-base-700 hover:bg-base-800 py-2 text-sm">
          Back
        </button>
        <button
          onClick={() => onSubmit({ name, phone, email, address })}
          disabled={submitting || !name || !phone}
          className="flex-1 rounded-lg bg-gold-600 hover:brightness-95 disabled:opacity-50 text-white font-medium py-2 text-sm transition"
        >
          {submitting ? "Placing order..." : "Place order"}
        </button>
      </div>
    </div>
  );
}
