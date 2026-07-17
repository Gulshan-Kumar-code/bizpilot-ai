import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useBusiness } from "../../context/BusinessContext";
import { orderApi, OrderStatus } from "../../services/order.service";
import { invoiceApi } from "../../services/inventory.service";

const STATUS_FLOW: OrderStatus[] = ["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"];

export function OrderDetailPage() {
  const { businessSlug, orderId } = useParams();
  const navigate = useNavigate();
  const { activeMembership } = useBusiness();
  const businessId = activeMembership?.businessId;
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);
  const [invoiceLoading, setInvoiceLoading] = useState(false);

  const { data: order, isLoading } = useQuery({
    queryKey: ["order", businessId, orderId],
    queryFn: () => orderApi.getOne(businessId!, orderId!),
    enabled: !!businessId && !!orderId,
  });

  async function advanceStatus(next: OrderStatus) {
    setActionError(null);
    try {
      await orderApi.updateStatus(businessId!, orderId!, next);
      queryClient.invalidateQueries({ queryKey: ["order", businessId, orderId] });
      queryClient.invalidateQueries({ queryKey: ["orders", businessId] });
    } catch (err: any) {
      setActionError(err?.response?.data?.error?.message ?? "Couldn't update the order status.");
    }
  }

  async function cancelOrder() {
    setActionError(null);
    try {
      await orderApi.cancel(businessId!, orderId!);
      queryClient.invalidateQueries({ queryKey: ["order", businessId, orderId] });
      queryClient.invalidateQueries({ queryKey: ["orders", businessId] });
    } catch (err: any) {
      setActionError(err?.response?.data?.error?.message ?? "Couldn't cancel the order.");
    }
  }

  async function downloadInvoice() {
    setActionError(null);
    setInvoiceLoading(true);
    try {
      const invoice = await invoiceApi.generateForOrder(businessId!, orderId!);
      await invoiceApi.download(businessId!, invoice.id, invoice.invoiceNo);
    } catch (err: any) {
      setActionError(err?.response?.data?.error?.message ?? "Couldn't generate the invoice.");
    } finally {
      setInvoiceLoading(false);
    }
  }

  if (!businessId || isLoading || !order) {
    return <div className="min-h-screen flex items-center justify-center text-base-400 text-sm bg-base-900">Loading order...</div>;
  }

  const currentIndex = STATUS_FLOW.indexOf(order.status);
  const nextStatus = currentIndex >= 0 && currentIndex < STATUS_FLOW.length - 1 ? STATUS_FLOW[currentIndex + 1] : null;
  const isTerminal = order.status === "CANCELLED" || order.status === "DELIVERED" || order.status === "RETURNED";

  return (
    <div className="min-h-screen bg-base-900 text-base-100 p-8">
      <button onClick={() => navigate(`/b/${businessSlug}/orders`)} className="text-xs text-base-400 hover:text-base-200 mb-4">
        ← Orders
      </button>

      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-xl font-semibold">Order for {order.customer.name}</h1>
          <p className="text-xs text-base-400 mt-1">{new Date(order.createdAt).toLocaleString()}</p>
        </div>
        <span className="text-xs px-3 py-1 rounded-full bg-base-700 text-base-100">{order.status}</span>
      </div>

      <div className="max-w-xl space-y-6">
        <div className="rounded-xl border border-base-700 divide-y divide-base-700">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between px-4 py-3 text-sm">
              <span>
                {item.product.name} × {item.quantity}
              </span>
              <span>Rs {(Number(item.unitPrice) * item.quantity).toLocaleString()}</span>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-base-700 p-4 text-sm space-y-1">
          <div className="flex justify-between text-base-300">
            <span>Subtotal</span>
            <span>Rs {Number(order.subtotal).toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-base-300">
            <span>Tax</span>
            <span>Rs {Number(order.taxAmount).toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-base-300">
            <span>Delivery</span>
            <span>Rs {Number(order.deliveryFee).toLocaleString()}</span>
          </div>
          {Number(order.discount) > 0 && (
            <div className="flex justify-between text-base-300">
              <span>Discount</span>
              <span>-Rs {Number(order.discount).toLocaleString()}</span>
            </div>
          )}
          <div className="flex justify-between font-medium pt-2 border-t border-base-700 mt-2">
            <span>Total</span>
            <span>Rs {Number(order.total).toLocaleString()}</span>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          {!isTerminal && nextStatus && (
            <button
              onClick={() => advanceStatus(nextStatus)}
              className="rounded-lg bg-gold-600 hover:bg-gold px-4 py-2 text-sm font-medium transition-colors"
            >
              Mark as {nextStatus}
            </button>
          )}
          {!isTerminal && (
            <button
              onClick={cancelOrder}
              className="rounded-lg border border-red-900 text-red-400 hover:bg-red-950 px-4 py-2 text-sm transition-colors"
            >
              Cancel order
            </button>
          )}
          <button
            onClick={downloadInvoice}
            disabled={invoiceLoading}
            className="rounded-lg border border-base-700 hover:bg-base-700 disabled:opacity-60 px-4 py-2 text-sm transition-colors"
          >
            {invoiceLoading ? "Preparing invoice..." : "Download invoice"}
          </button>
        </div>

        {actionError && <p className="text-red-400 text-sm">{actionError}</p>}

        {order.timeline && order.timeline.length > 0 && (
          <div>
            <h2 className="text-sm font-medium text-base-200 mb-2">Timeline</h2>
            <div className="space-y-1">
              {order.timeline.map((event) => (
                <div key={event.id} className="text-xs text-base-400 flex justify-between">
                  <span>{event.status}</span>
                  <span>{new Date(event.createdAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
