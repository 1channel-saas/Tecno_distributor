import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { successResponse, errorResponse } from "@/lib/utils/api-response";

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return errorResponse("Unauthorized", 401);
  }

  try {
    // Check if current cycle has ended and activate next one
    const now = new Date();

    const expiredCycle = await prisma.scoreCycle.findFirst({
      where: {
        isActive: true,
        endDate: { lt: now },
      },
    });

    if (expiredCycle) {
      // Deactivate expired cycle
      await prisma.scoreCycle.update({
        where: { id: expiredCycle.id },
        data: { isActive: false },
      });

      // Activate next cycle if available
      const nextCycle = await prisma.scoreCycle.findFirst({
        where: {
          startDate: { lte: now },
          endDate: { gte: now },
        },
      });

      if (nextCycle) {
        await prisma.scoreCycle.update({
          where: { id: nextCycle.id },
          data: { isActive: true },
        });
      }
    }

    // Also expire any pending reward claims from expired cycles
    const expiredRewardCycles = await prisma.rewardCycle.findMany({
      where: {
        endDate: { lt: now },
        isActive: true,
      },
    });

    for (const cycle of expiredRewardCycles) {
      await prisma.rewardClaim.updateMany({
        where: {
          cycleId: cycle.id,
          status: "pending",
        },
        data: { status: "expired" },
      });

      await prisma.rewardCycle.update({
        where: { id: cycle.id },
        data: { isActive: false },
      });
    }

    return successResponse({
      message: "Tier evaluation completed",
      expiredCycles: expiredRewardCycles.length,
    });
  } catch (err) {
    console.error("Tier evaluation error:", err);
    return errorResponse("Tier evaluation failed", 500);
  }
}
