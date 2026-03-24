import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/utils/auth";
import { successResponse, errorResponse } from "@/lib/utils/api-response";

export async function GET(request: Request) {
  const { error, profile } = await requireAuth();
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const cycleId = searchParams.get("cycleId");

    const cycle = cycleId
      ? await prisma.scoreCycle.findUnique({ where: { id: cycleId } })
      : await prisma.scoreCycle.findFirst({
          where: { isActive: true },
          orderBy: { endDate: "desc" },
        });

    if (!cycle) {
      return successResponse({ cycle: null, scores: [], composite: null });
    }

    const [scores, composite] = await Promise.all([
      prisma.score.findMany({
        where: {
          distributorId: profile!.id,
          cycleId: cycle.id,
        },
        include: { dimension: true },
        orderBy: { dimension: { weight: "desc" } },
      }),
      prisma.compositeScore.findUnique({
        where: {
          distributorId_cycleId: {
            distributorId: profile!.id,
            cycleId: cycle.id,
          },
        },
      }),
    ]);

    return successResponse({ cycle, scores, composite });
  } catch (err) {
    console.error("Scores error:", err);
    return errorResponse("Failed to load scores", 500);
  }
}
