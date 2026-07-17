import crypto from "crypto";
import { Role } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { invitationRepository } from "../repositories/invitation.repository";
import { membershipRepository } from "../repositories/membership.repository";
import { userRepository } from "../repositories/user.repository";
import { hashToken } from "../utils/tokens";
import { ConflictError, ForbiddenError, NotFoundError, UnauthorizedError, ValidationError } from "../utils/errors";
import { activityLogService } from "./activity-log.service";
import { emailService } from "./email.service";
import { env } from "../config/env";

const INVITE_TTL_DAYS = 7;

export const invitationService = {
  // A MANAGER can invite EMPLOYEE/MANAGER but not OWNER — only an existing
  // OWNER can grant Owner-level access to someone else.
  async create(businessId: string, inviterRole: Role, email: string, role: Role, inviterUserId?: string) {
    if (role === "OWNER" && inviterRole !== "OWNER") {
      throw new ForbiddenError("Only an Owner can invite another Owner");
    }

    const existingUser = await userRepository.findByEmail(email);
    if (existingUser) {
      const existingMembership = await membershipRepository.findForUserAndBusiness(existingUser.id, businessId);
      if (existingMembership) throw new ConflictError("This person is already a member of this business");
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000);

    const invitation = await invitationRepository.create(businessId, email, role, hashToken(rawToken), expiresAt);

    const inviteUrl = `${env.FRONTEND_URL}/accept-invite?token=${rawToken}`;
    console.log(`[invitation] invite link for ${email}: ${inviteUrl}`);

    const business = await prisma.business.findUnique({ where: { id: businessId } });
    const { subject, html } = emailService.invitationEmail(business?.name ?? "a business", inviteUrl);
    emailService.send({ to: email, subject, html }).catch((err) => console.error("[email] send failed:", err.message));

    activityLogService
      .record(businessId, inviterUserId ?? null, "INVITATION_SENT", { email, role })
      .catch((err) => console.error("[activity-log] failed:", err.message));

    return { invitation, rawToken };
  },

  listPending(businessId: string) {
    return invitationRepository.listPendingForBusiness(businessId);
  },

  async revoke(id: string, businessId: string) {
    const result = await invitationRepository.revokeScoped(id, businessId);
    if (result.count === 0) throw new NotFoundError("Invitation not found or already accepted");
  },

  async accept(rawToken: string, userId: string, userEmail: string) {
    const invitation = await invitationRepository.findByTokenHash(hashToken(rawToken));
    if (!invitation) throw new UnauthorizedError("This invitation link is invalid");
    if (invitation.acceptedAt) throw new ValidationError("This invitation has already been accepted");
    if (invitation.revokedAt) throw new ValidationError("This invitation has been revoked");
    if (invitation.expiresAt < new Date()) throw new ValidationError("This invitation has expired");

    if (invitation.email.toLowerCase() !== userEmail.toLowerCase()) {
      throw new ForbiddenError("This invitation was issued to a different email address");
    }

    const existing = await membershipRepository.findForUserAndBusiness(userId, invitation.businessId);
    if (existing) throw new ConflictError("You're already a member of this business");

    await prisma.$transaction(async (tx) => {
      await tx.membership.create({ data: { userId, businessId: invitation.businessId, role: invitation.role } });
      await tx.invitation.update({ where: { id: invitation.id }, data: { acceptedAt: new Date() } });
    });

    activityLogService
      .record(invitation.businessId, userId, "INVITATION_ACCEPTED", { role: invitation.role })
      .catch((err) => console.error("[activity-log] failed:", err.message));

    return invitation.businessId;
  },
};
