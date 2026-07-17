import { Resend } from "resend";
import { env } from "../config/env";
import { logger } from "../lib/logger";

let client: Resend | null = null;
function getClient(): Resend | null {
  if (!env.RESEND_API_KEY) return null;
  client ??= new Resend(env.RESEND_API_KEY);
  return client;
}

interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
}

export const emailService = {
  // Without RESEND_API_KEY configured, this logs the email instead of
  // sending it — the same graceful-degradation pattern as Cloudinary/OpenAI
  // elsewhere in this codebase. The app is fully usable without it; you
  // just won't get real emails until a key is added.
  async send({ to, subject, html }: SendEmailInput): Promise<boolean> {
    const resend = getClient();
    if (!resend) {
      logger.info({ to, subject }, "[email] RESEND_API_KEY not set — email not actually sent, logging instead");
      return false;
    }

    try {
      await resend.emails.send({ from: env.RESEND_FROM_EMAIL, to, subject, html });
      return true;
    } catch (err: any) {
      logger.error({ err, to, subject }, "[email] failed to send");
      return false;
    }
  },

  invitationEmail(businessName: string, inviteUrl: string) {
    return {
      subject: `You've been invited to join ${businessName} on BizPilot AI`,
      html: `
        <p>You've been invited to join <strong>${businessName}</strong> on BizPilot AI.</p>
        <p><a href="${inviteUrl}">Click here to accept the invitation</a></p>
        <p style="color:#888;font-size:12px">This link expires in 7 days. If you weren't expecting this, you can ignore this email.</p>
      `,
    };
  },

  passwordResetEmail(resetUrl: string) {
    return {
      subject: "Reset your BizPilot AI password",
      html: `
        <p>Someone requested a password reset for your BizPilot AI account.</p>
        <p><a href="${resetUrl}">Click here to reset your password</a></p>
        <p style="color:#888;font-size:12px">This link expires in 30 minutes. If you didn't request this, you can ignore this email.</p>
      `,
    };
  },
};
