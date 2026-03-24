import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/utils/auth";
import { successResponse, errorResponse } from "@/lib/utils/api-response";

export async function GET() {
  const { error, profile } = await requireAuth();
  if (error) return error;

  try {
    // Get active score cycle
    const activeCycle = await prisma.scoreCycle.findFirst({
      where: { isActive: true },
      orderBy: { endDate: "desc" },
    });

    if (!activeCycle) {
      return successResponse({
        totalScore: 0,
        tier: profile!.currentTier,
        rank: null,
        kpis: [],
        trend: [],
      });
    }

    // Get composite score
    const compositeScore = await prisma.compositeScore.findUnique({
      where: {
        distributorId_cycleId: {
          distributorId: profile!.id,
          cycleId: activeCycle.id,
        },
      },
    });

    // Get dimension scores
    const dimensionScores = await prisma.score.findMany({
      where: {
        distributorId: profile!.id,
        cycleId: activeCycle.id,
      },
      include: { dimension: true },
      orderBy: { dimension: { weight: "desc" } },
    });

    // Get score trend (last 6 cycles)
    const recentCycles = await prisma.scoreCycle.findMany({
      orderBy: { endDate: "desc" },
      take: 6,
    });

    const trendScores = await prisma.compositeScore.findMany({
      where: {
        distributorId: profile!.id,
        cycleId: { in: recentCycles.map((c) => c.id) },
      },
      include: { cycle: true },
      orderBy: { cycle: { endDate: "asc" } },
    });

    return successResponse({
      totalScore: compositeScore?.totalScore ?? 0,
      tier: compositeScore?.tier ?? profile!.currentTier,
      nationalRank: compositeScore?.nationalRank,
      regionalRank: compositeScore?.regionalRank,
      branchRank: compositeScore?.branchRank,
      dbrCategory: compositeScore?.dbrCategory,
      kpis: dimensionScores.map((s) => ({
        dimension: s.dimension.name,
        weight: s.dimension.weight,
        rawValue: s.rawValue,
        normalizedScore: s.normalizedScore,
        weightedScore: s.weightedScore,
      })),
      trend: trendScores.map((t) => ({
        cycle: t.cycle.name,
        score: t.totalScore,
        tier: t.tier,
      })),
    });
  } catch (err) {
    console.error("Dashboard error:", err);
    return errorResponse("Failed to load dashboard data", 500);
  }
}
