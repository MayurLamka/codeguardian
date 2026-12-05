
import type { Request, Response } from "express";
import { createHmac, timingSafeEqual } from "node:crypto";
import { prisma } from "../../config/prisma.js";

const verifyWebhookSignature = (
  payload: Buffer,
  signature: string | undefined
): boolean => {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;

  if (!secret || !signature) {
    return false;
  }

  const expectedSignature =
    "sha256=" +
    createHmac("sha256", secret)
      .update(payload)
      .digest("hex");

  const expected = Buffer.from(expectedSignature);
  const received = Buffer.from(signature);

  if (expected.length !== received.length) {
    return false;
  }

  return timingSafeEqual(expected, received);
};

export const handleGitHubWebhook = async (
  req: Request,
  res: Response
) => {
  try {
    // 1. Get the original request body.
    const rawBody = req.body;

    if (!Buffer.isBuffer(rawBody)) {
      return res.status(400).json({
        success: false,
        message: "Invalid webhook payload"
      });
    }

    // 2. Verify that the request came from GitHub.
    const signature = req.get("x-hub-signature-256");

    const isValid = verifyWebhookSignature(rawBody, signature);

    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid webhook signature"
      });
    }

    // 3. Identify the GitHub event.
    const event = req.get("x-github-event");

    if (event !== "installation") {
      return res.status(200).json({
        success: true,
        message: "Event ignored"
      });
    }

    // 4. Parse the verified payload.
    const payload = JSON.parse(rawBody.toString("utf8"));

    const action = payload.action;
    const installationId = payload.installation?.id;

    if (
      installationId === undefined ||
      !/^\d+$/.test(String(installationId)) ||
      (typeof installationId === "number" &&
        !Number.isSafeInteger(installationId))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid installation ID"
      });
    }

    // 5. Handle installation deletion.
    if (action === "deleted") {
      await prisma.gitHubInstallation.deleteMany({
        where: {
          installationId: BigInt(String(installationId))
        }
      });

      return res.status(200).json({
        success: true,
        message: "GitHub installation removed"
      });
    }

    // Other installation actions are not handled yet.
    return res.status(200).json({
      success: true,
      message: `Installation event received: ${action}`
    });

  } catch (error) {
    console.error("GitHub webhook error:", error);

    return res.status(500).json({
      success: false,
      message: "Webhook processing failed"
    });
  }
};
