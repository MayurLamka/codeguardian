
import type { Request, Response } from "express";
import { prisma } from "../../config/prisma.js";

const REVIEW_STATUSES = [
    "QUEUED",
    "PROCESSING",
    "COMPLETED",
    "FAILED",
] as const;

const serializeBigInt = (data: unknown) =>
    JSON.parse(
        JSON.stringify(data, (_key, value) =>
            typeof value === "bigint" ? value.toString() : value
        )
    );

// GET /api/reviews
export const getReviewHistory = async (
    req: Request,
    res: Response
) => {
    try {
        const userId = req.userId;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 10);

        if (
            !Number.isSafeInteger(page) ||
            !Number.isSafeInteger(limit) ||
            page < 1 ||
            limit < 1 ||
            limit > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid pagination parameters",
            });
        }

        const status =
            typeof req.query.status === "string"
                ? req.query.status.toUpperCase()
                : undefined;

        const repositoryId =
            typeof req.query.repositoryId === "string"
                ? req.query.repositoryId
                : undefined;

        if (
            status &&
            !REVIEW_STATUSES.includes(
                status as (typeof REVIEW_STATUSES)[number]
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid review status",
            });
        }

        const where = {
            userId,
            ...(status
                ? {
                    status: status as (typeof REVIEW_STATUSES)[number],
                }
                : {}),
            ...(repositoryId ? { repositoryId } : {}),
        };

        const [reviews, total] = await Promise.all([
            prisma.review.findMany({
                where,
                include: {
                    repository: true,
                },
                orderBy: {
                    createdAt: "desc",
                },
                skip: (page - 1) * limit,
                take: limit,
            }),

            prisma.review.count({ where }),
        ]);

        return res.status(200).json(
            serializeBigInt({
                success: true,
                reviews,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit),
                },
            })
        );
    } catch (error) {
        console.error("Get review history error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch review history",
        });
    }
};

// GET /api/reviews/:reviewId
export const getReviewById = async (
    req: Request,
    res: Response
) => {
    try {
        const userId = req.userId;
        const { reviewId } = req.params;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        if (
            typeof reviewId !== "string" ||
            !reviewId.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid review ID is required",
            });
        }

        // Always scope the query to the authenticated user.
        const review = await prisma.review.findFirst({
            where: {
                id: reviewId,
                userId,
            },
            include: {
                repository: true,
            },
        });

        if (!review) {
            return res.status(404).json({
                success: false,
                message: "Review not found",
            });
        }

        return res.status(200).json(
            serializeBigInt({
                success: true,
                review,
            })
        );
    } catch (error) {
        console.error("Get review details error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch review",
        });
    }
};
