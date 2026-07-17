import { Request, Response, NextFunction } from "express";
import { randomUUID } from "crypto";
import { agentService } from "../ai/agent.service";
import { prisma } from "../lib/prisma";
import { ValidationError } from "../utils/errors";

export const aiController = {
  async chat(req: Request, res: Response, next: NextFunction) {
    try {
      const { message } = req.body;
      if (!message || typeof message !== "string" || !message.trim()) {
        throw new ValidationError("message is required");
      }
      const conversationId = req.body.conversationId || randomUUID();

      const business = await prisma.business.findUnique({ where: { id: req.membership!.businessId } });
      const result = await agentService.chat(
        req.membership!.businessId,
        business?.name ?? "Business",
        conversationId,
        message
      );

      res.status(200).json({ conversationId, ...result });
    } catch (err) {
      next(err);
    }
  },

  async confirm(req: Request, res: Response, next: NextFunction) {
    try {
      const { conversationId, toolCallId, approve } = req.body;
      if (!conversationId || !toolCallId || typeof approve !== "boolean") {
        throw new ValidationError("conversationId, toolCallId, and approve are required");
      }

      const result = await agentService.confirmAction(req.membership!.businessId, conversationId, toolCallId, approve);
      res.status(200).json({ conversationId, ...result });
    } catch (err) {
      next(err);
    }
  },
};
