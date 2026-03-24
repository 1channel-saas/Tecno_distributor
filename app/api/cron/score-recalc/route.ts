import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { successResponse, errorResponse } from "@/lib/utils/api-response";

export async function GET(request: NextRequest) {
  // Verify cron secret
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return errorResponse("Unauthorized", 401);
  }

  try {
    const activeCycle = await prisma.scoreCycle.findFirst({
      where: { isActive: true },
      orderBy: { endDate: "desc" },
    });

    if (!activeCycle) {
      return successResponse({ message: "No active cycle" });
    }

    // Call PostgreSQL function for bulk recalculation
    const result = await prisma.$queryRaw<[{ recalculate_all_scores: number }]>`
      SELECT recalculate_all_scores(${activeCycle.id}::uuid)
    `;

    return successResponse({
      message: "Score recalculation completed",
      distributorsProcessed: result[0]?.recalculate_all_scores ?? 0,
      cycleId: activeCycle.id,
    });
  } catch (err) {
    console.error("Score recalculation error:", err);
    return errorResponse("Score recalculation failed", 500);
  }
}
