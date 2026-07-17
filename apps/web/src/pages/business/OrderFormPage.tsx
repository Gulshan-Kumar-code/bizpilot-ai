import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useBusiness } from "../../context/BusinessContext";
import { customerApi, orderApi } from "../../services/order.service";
import { productApi } from "../../services/product.service";

interface LineItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

export function OrderFormPage() {
  const { businessSlug } = useParams();
  const navigate = useNavigate();
  const { activeMembership } = useBusiness();
  const businessId = activeMembership?.businessId;

  const [customerId, setCustomerId] = useState("");
  const [items, setItems] = useState<LineItem[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data: customers } = useQuery({
    queryKey: ["customers", businessId],
    queryFn: () => customerApi.list(businessId!),
    enabled: !!businessId,
  });

  const { data: productResults } = useQuery({
    queryKey: ["products", businessId, "search", productSearch],
    queryFn: () => productApi.list(businessId!, { search: productSearch || undefined, inStock: true, limit: 10 }),
    enabled: !!businessId && productSearch.length > 0,
  });

  function addItem(productId: string, name: string, price: number) {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        return prev.map((i) => (i.productId === productId ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { productId, name, price, quantity: 1 }];
    });
    setProductSearch("");
  }

  function updateQuantity(productId: string, quantity: number) {
    setItems((prev) => prev.map((i) => (i.productId === productId ? { ...i, quantity } : i)));
  }

  function removeItem(productId: string) {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  async function handleSubmit() {
    setError(null);
    if (!customerId) return setError("Select a customer first.");
    if (items.length === 0) return setError("Add at least one product.");

    setSubmitting(true);
    try {
      const order = await orderApi.create(businessId!, {
        customerId,
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      });
      navigate(`/b/${businessSlug}/orders/${order.id}`);
    } catch (err: any) {
      setError(err?.response?.data?.error?.message ?? "Couldn't create the order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!businessId) return null;

  return (
    <div className="min-h-screen bg-base-900 text-base-100 p-8">
      <button onClick={() => navigate(`/b/${businessSlug}/orders`)} className="text-xs text-base-400 hover:text-base-200 mb-4">
        ← Orders
      </button>
      <h1 className="text-xl font-semibold mb-6">New order</h1>

      <div className="max-w-xl space-y-6">
        <div>
          <label className="block text-sm mb-1 text-base-200">Customer</label>
          <select
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
          >
            <option value="">Select a customer</option>
            {customers?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.phone ? `(${c.phone})` : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm mb-1 text-base-200">Add products</label>
          <input
            placeholder="Search products by name or SKU..."
            value={productSearch}
            onChange={(e) => setProductSearch(e.target.value)}
            className="w-full rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
          />
          {productResults && productResults.items.length > 0 && (
            <div className="mt-2 rounded-lg border border-base-700 divide-y divide-base-700 overflow-hidden">
              {productResults.items.map((p) => (
                <button
                  key={p.id}
                  onClick={() => addItem(p.id, p.name, Number(p.price))}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-base-800 flex justify-between"
                >
                  <span>{p.name}</span>
                  <span className="text-base-400">Rs {Number(p.price).toLocaleString()} · {p.stock} in stock</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="rounded-xl border border-base-700 divide-y divide-base-700">
            {items.map((item) => (
              <div key={item.productId} className="flex items-center justify-between px-4 py-3">
                <div>
                  <div className="text-sm">{item.name}</div>
                  <div className="text-xs text-base-400">Rs {item.price.toLocaleString()} each</div>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) => updateQuantity(item.productId, Math.max(1, Number(e.target.value)))}
                    className="w-16 rounded-lg bg-base-800 border border-base-700 px-2 py-1 text-sm text-center"
                  />
                  <button onClick={() => removeItem(item.productId)} className="text-red-400 text-xs hover:text-red-300">
                    Remove
                  </button>
                </div>
              </div>
            ))}
            <div className="px-4 py-3 flex justify-between text-sm font-medium">
              <span>Subtotal</span>
              <span>Rs {subtotal.toLocaleString()}</span>
            </div>
          </div>
        )}

        {error && <p className="text-red-400 text-sm">{error}</p>}

        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="rounded-lg bg-gold-600 hover:bg-gold disabled:opacity-60 px-4 py-2 text-sm font-medium transition-colors"
        >
          {submitting ? "Creating order..." : "Create order"}
        </button>
        <p className="text-xs text-base-400">Tax and delivery fee are applied automatically from your business settings.</p>
      </div>
    </div>
  );
}
