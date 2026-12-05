import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";

import {
  startInstallation,
  completeInstallation,
  getInstallations,
  getRepositories,
} from "./github.controller.js";

const router = Router();

router.get("/install", authenticate, startInstallation);

// GitHub redirects here; the signed state verifies the initiating user.
router.get("/setup", completeInstallation);

router.get("/installations", authenticate, getInstallations);

router.get("/repositories", authenticate, getRepositories);

export default router;