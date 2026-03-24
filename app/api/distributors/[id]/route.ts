import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/utils/auth";
import { successResponse, errorResponse } from "@/lib/utils/api-response";
import { distributorUpdateSchema } from "@/lib/validators/distributor";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;

  try {
    const distributor = await prisma.distributorProfile.findUnique({
      where: { id },
      include: {
        region: true,
        branch: true,
        documents: true,
        compositeScores: {
          orderBy: { cycle: { endDate: "desc" } },
          take: 1,
          include: { cycle: true },
        },
      },
    });

    if (!distributor) {
      return errorResponse("Distributor not found", 404);
    }

    return successResponse(distributor);
  } catch (err) {
    console.error("Get distributor error:", err);
    return errorResponse("Failed to get distributor", 500);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;

  try {
    const body = await request.json();
    const parsed = distributorUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0].message, 422);
    }

    const distributor = await prisma.distributorProfile.update({
      where: { id },
      data: parsed.data,
    });

    return successResponse(distributor);
  } catch (err) {
    console.error("Update distributor error:", err);
    return errorResponse("Failed to update distributor", 500);
  }
}
