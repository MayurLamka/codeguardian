import type { Request, Response } from "express";

import {
  createInstallationUrl,
  verifyInstallationState,
  saveInstallation,
  getUserInstallations,
  getInstallationRepositories,
} from "./github.service.js";

// Start installation
export const startInstallation = (req: Request, res: Response) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ success: false });
    }

    const url = createInstallationUrl(req.userId);
    return res.status(200).json({
    success: true,
    url,
});
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Could not start GitHub installation",
    });
  }
};

// GitHub redirects here after installation
export const completeInstallation = async (
  req: Request,
  res: Response
) => {
  try {
    const { installation_id, state } = req.query;

    if (
      typeof installation_id !== "string" ||
      typeof state !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing installation_id or state",
      });
    }

    const userId = verifyInstallationState(state);

    const installation = await saveInstallation(
      userId,
      installation_id
    );

    return res.status(200).json({
      success: true,
      message: "GitHub account connected successfully",
      installation: {
        id: installation.id,
        accountLogin: installation.accountLogin,
        accountType: installation.accountType,
      },
    });
  } catch (error) {
    console.error(error);

    if (
      error instanceof Error &&
      error.message === "INSTALLATION_ALREADY_LINKED"
    ) {
      return res.status(409).json({
        success: false,
        message: "This GitHub installation is linked to another user",
      });
    }

    return res.status(400).json({
      success: false,
      message: "Could not verify GitHub installation",
    });
  }
};

// Get connected GitHub accounts
export const getInstallations = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ success: false });
    }

    const installations = await getUserInstallations(req.userId);

    return res.json({
      success: true,
      installations,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Could not fetch installations",
    });
  }
};

// Get repositories
export const getRepositories = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ success: false });
    }

    const installationId = req.query.installationId;

    if (typeof installationId !== "string") {
      return res.status(400).json({
        success: false,
        message: "installationId is required",
      });
    }

    const repositories = await getInstallationRepositories(
      req.userId,
      installationId
    );

    return res.json({
      success: true,
      repositories,
    });
  } catch (error) {
    console.error(error);

    if (
      error instanceof Error &&
      error.message === "INSTALLATION_NOT_FOUND"
    ) {
      return res.status(404).json({
        success: false,
        message: "GitHub installation not found",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Could not fetch repositories",
    });
  }
};