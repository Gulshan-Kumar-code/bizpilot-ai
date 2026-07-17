import { api } from "./api";

export interface Member {
  userId: string;
  name: string;
  email: string;
  role: "OWNER" | "MANAGER" | "EMPLOYEE";
}

export interface Invitation {
  id: string;
  email: string;
  role: "OWNER" | "MANAGER" | "EMPLOYEE";
  expiresAt: string;
}

export interface ActivityLogEntry {
  id: string;
  action: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  user?: { name: string; email: string } | null;
}

export interface NotificationEntry {
  id: string;
  type: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export const teamApi = {
  listMembers: (businessId: string) =>
    api.get(`/businesses/${businessId}/members`).then((res) => res.data.members as Member[]),

  listInvitations: (businessId: string) =>
    api.get(`/businesses/${businessId}/invitations`).then((res) => res.data.invitations as Invitation[]),

  invite: (businessId: string, email: string, role: string) =>
    api.post(`/businesses/${businessId}/invitations`, { email, role }).then((res) => res.data.invitation as Invitation),

  revokeInvitation: (businessId: string, invitationId: string) =>
    api.delete(`/businesses/${businessId}/invitations/${invitationId}`),

  acceptInvitation: (token: string) =>
    api.post(`/invitations/accept`, { token }).then((res) => res.data as { businessId: string }),
};

export const activityLogApi = {
  list: (businessId: string) =>
    api.get(`/businesses/${businessId}/activity-logs`).then((res) => res.data.logs as ActivityLogEntry[]),
};

export const notificationApi = {
  list: (businessId: string) =>
    api.get(`/businesses/${businessId}/notifications`).then((res) => res.data.notifications as NotificationEntry[]),

  markRead: (businessId: string, notificationId: string) =>
    api.patch(`/businesses/${businessId}/notifications/${notificationId}/read`),

  markAllRead: (businessId: string) => api.patch(`/businesses/${businessId}/notifications/read-all`),
};
