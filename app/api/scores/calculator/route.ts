import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/utils/auth";
import { successResponse, errorResponse } from "@/lib/utils/api-response";
import { scoreSimulationSchema } from "@/lib/validators/score";

export async function POST(request: Request) {
  const { error } = await requireAuth();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = scoreSimulationSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0].message, 422);
    }

    const dimensions = await prisma.scoreDimension.findMany({
      where: { isActive: true },
    });

    let totalScore = 0;
    const breakdown = dimensions.map((dim) => {
      const inputScore = parsed.data.dimensions[dim.id] ?? 0;
      const weighted = inputScore * (Number(dim.weight) / 100);
      totalScore += weighted;
      return {
        dimension: dim.name,
        weight: dim.weight,
        inputScore,
        weightedScore: weighted,
      };
    });

    // Classify tier
    let tier: string;
    if (totalScore >= 90) tier = "diamond";
    else if (totalScore >= 75) tier = "platinum";
    else if (totalScore >= 60) tier = "gold";
    else if (totalScore >= 40) tier = "silver";
    else tier = "bronze";

    return successResponse({
      totalScore: Math.round(totalScore * 100) / 100,
      tier,
      breakdown,
    });
  } catch (err) {
    console.error("Score calculator error:", err);
    return errorResponse("Failed to simulate score", 500);
  }
}
