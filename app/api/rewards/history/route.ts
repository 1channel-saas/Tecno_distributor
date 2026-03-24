import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/utils/auth";
import { successResponse, errorResponse } from "@/lib/utils/api-response";

export async function GET() {
  const { error, profile } = await requireAuth();
  if (error) return error;

  try {
    const claims = await prisma.rewardClaim.findMany({
      where: { distributorId: profile!.id },
      include: {
        milestone: true,
        cycle: true,
      },
      orderBy: { claimedAt: "desc" },
    });

    return successResponse(claims);
  } catch (err) {
    console.error("Reward history error:", err);
    return errorResponse("Failed to load reward history", 500);
  }
}
