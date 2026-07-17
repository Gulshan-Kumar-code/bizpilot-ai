import { useState } from "react";
import { Bell } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationApi } from "../services/team.service";

export function NotificationBell({ businessId }: { businessId: string }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: notifications } = useQuery({
    queryKey: ["notifications", businessId],
    queryFn: () => notificationApi.list(businessId),
    refetchInterval: 30000,
  });

  const unreadCount = notifications?.filter((n) => !n.isRead).length ?? 0;

  async function markAllRead() {
    await notificationApi.markAllRead(businessId);
    queryClient.invalidateQueries({ queryKey: ["notifications", businessId] });
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative rounded-lg border border-base-700 hover:bg-base-800 p-2 text-base-300 transition-colors"
      >
        <Bell size={16} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-bad text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 rounded-lg bg-base-800 border border-base-700 shadow-xl z-20 max-h-96 overflow-y-auto">
          <div className="flex justify-between items-center px-3 py-2 border-b border-base-700">
            <span className="text-xs text-base-400">Notifications</span>
            {unreadCount > 0 && (
              <button onClick={markAllRead} className="text-xs text-gold-400 hover:brightness-110">
                Mark all read
              </button>
            )}
          </div>
          {!notifications || notifications.length === 0 ? (
            <p className="text-xs text-base-500 px-3 py-4 text-center">No notifications yet.</p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`px-3 py-2 text-xs border-b border-base-700 ${n.isRead ? "text-base-500" : "text-base-200"}`}
              >
                {n.message}
                <div className="text-base-600 mt-0.5">{new Date(n.createdAt).toLocaleString()}</div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
