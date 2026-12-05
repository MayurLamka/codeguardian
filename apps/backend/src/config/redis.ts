
import dotenv from "dotenv";
import { Redis } from "ioredis";

dotenv.config();

export function createRedisConnection() {
  const redis = new Redis({
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT || 6379),
    maxRetriesPerRequest: null,
  });

  redis.on("connect", () => {
    console.log("Redis connected successfully");
  });

  redis.on("error", (error: Error) => {
    console.error("Redis connection error:", error.message);
  });

  return redis;
}
