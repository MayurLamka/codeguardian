
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { handleGitHubWebhook } from "./modules/github/github.webhook.controller.js";

dotenv.config();

const app = express();
app.use(cors());

import { prisma } from "./config/prisma.js";
import authRoutes from "./modules/auth/auth.routes.js";
import githubRoutes from "./modules/github/github.routes.js";
import { githubApp } from "./config/github.js";
import repositoryRoutes from "./modules/repositories/repository.routes.js";
import reviewRoutes from "./modules/reviews/review.routes.js";

app.post(
  "/api/github/webhook",
  express.raw({ type: "application/json" }),
  handleGitHubWebhook
);


app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/github", githubRoutes);
app.use("/api/repositories", repositoryRoutes);
app.use("/api/reviews", reviewRoutes);


app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "CodeGuardian API is running"
  });
});

// app.get("/api/db-test", async (req, res) => {
//   try {
//     const users = await prisma.user.findMany();

//     res.status(200).json({
//       success: true,
//       message: "Database connected successfully",
//       users,
//     });
//   } catch (error) {
//     console.error("Database Error:", error);

//     res.status(500).json({
//       success: false,
//       message: "Database connection failed",
//     });
//   }
// });

app.get("/api/github/test", async (req, res) => {
  try {
    const response = await githubApp.octokit.request("GET /app");

    const data = response.data;

    if (!data) {
      throw new Error("GitHub App response is empty");
    }

    res.json({
      success: true,
      appName: data.name,
      slug: data.slug,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "GitHub App authentication failed",
    });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
