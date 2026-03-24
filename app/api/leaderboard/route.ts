import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/utils/auth";
import { successResponse, errorResponse } from "@/lib/utils/api-response";

export async function GET(request: Request) {
  const { error, profile } = await requireAuth();
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope") ?? "national";
    const limit = parseInt(searchParams.get("limit") ?? "10");

    const activeCycle = await prisma.scoreCycle.findFirst({
      where: { isActive: true },
      orderBy: { endDate: "desc" },
    });

    if (!activeCycle) {
      return successResponse({ entries: [], userRank: null });
    }

    const where: Record<string, unknown> = { cycleId: activeCycle.id };

    if (scope === "regional" && profile!.regionId) {
      where.distributor = { regionId: profile!.regionId };
    } else if (scope === "branch" && profile!.branchId) {
      where.distributor = { branchId: profile!.branchId };
    }

    const rankField =
      scope === "branch"
        ? "branchRank"
        : scope === "regional"
          ? "regionalRank"
          : "nationalRank";

    const entries = await prisma.compositeScore.findMany({
      where,
      include: {
        distributor: {
          select: {
            id: true,
            name: true,
            profilePhotoUrl: true,
            region: { select: { name: true } },
            branch: { select: { name: true } },
          },
        },
      },
      orderBy: { [rankField]: "asc" },
      take: limit,
    });

    // Get user's own rank
    const userRank = await prisma.compositeScore.findUnique({
      where: {
        distributorId_cycleId: {
          distributorId: profile!.id,
          cycleId: activeCycle.id,
        },
      },
    });

    return successResponse({
      entries: entries.map((e) => ({
        rank:
          scope === "branch"
            ? e.branchRank
            : scope === "regional"
              ? e.regionalRank
              : e.nationalRank,
        distributorId: e.distributor.id,
        distributorName: e.distributor.name,
        profilePhotoUrl: e.distributor.profilePhotoUrl,
        totalScore: e.totalScore,
        tier: e.tier,
        regionName: e.distributor.region?.name,
        branchName: e.distributor.branch?.name,
      })),
      userRank: userRank
        ? {
            national: userRank.nationalRank,
            regional: userRank.regionalRank,
            branch: userRank.branchRank,
            score: userRank.totalScore,
          }
        : null,
    });
  } catch (err) {
    console.error("Leaderboard error:", err);
    return errorResponse("Failed to load leaderboard", 500);
  }
}
