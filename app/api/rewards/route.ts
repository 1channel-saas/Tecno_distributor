import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/utils/auth";
import { successResponse, errorResponse } from "@/lib/utils/api-response";
import { rewardClaimSchema } from "@/lib/validators/reward";

export async function GET(request: Request) {
  const { error, profile } = await requireAuth();
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const cycleId = searchParams.get("cycleId");

    // Get active reward cycle if no specific cycle requested
    const cycle = cycleId
      ? await prisma.rewardCycle.findUnique({ where: { id: cycleId } })
      : await prisma.rewardCycle.findFirst({
          where: { isActive: true },
          orderBy: { endDate: "desc" },
        });

    if (!cycle) {
      return successResponse({ cycle: null, milestones: [], claims: [] });
    }

    const [milestones, claims] = await Promise.all([
      prisma.rewardMilestone.findMany({
        where: { cycleId: cycle.id },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.rewardClaim.findMany({
        where: {
          distributorId: profile!.id,
          cycleId: cycle.id,
        },
        include: { milestone: true },
      }),
    ]);

    return successResponse({ cycle, milestones, claims });
  } catch (err) {
    console.error("Rewards error:", err);
    return errorResponse("Failed to load rewards", 500);
  }
}

export async function POST(request: Request) {
  const { error, profile } = await requireAuth();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = rewardClaimSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0].message, 422);
    }

    // Check for existing claim
    const existingClaim = await prisma.rewardClaim.findUnique({
      where: {
        distributorId_milestoneId_cycleId: {
          distributorId: profile!.id,
          milestoneId: parsed.data.milestoneId,
          cycleId: parsed.data.cycleId,
        },
      },
    });

    if (existingClaim && existingClaim.status !== "rejected" && existingClaim.status !== "expired") {
      return errorResponse("Reward already claimed", 409);
    }

    const claim = await prisma.rewardClaim.create({
      data: {
        distributorId: profile!.id,
        milestoneId: parsed.data.milestoneId,
        cycleId: parsed.data.cycleId,
      },
      include: { milestone: true },
    });

    return successResponse(claim, 201);
  } catch (err) {
    console.error("Claim reward error:", err);
    return errorResponse("Failed to claim reward", 500);
  }
}
