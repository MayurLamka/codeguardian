
import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";

import {
  getReviewHistory,
  getReviewById,
} from "./review.controller.js";

const router = Router();

router.get("/", authenticate, getReviewHistory);

router.get("/:reviewId", authenticate, getReviewById);

export default router;
