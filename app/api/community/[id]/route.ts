import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/utils/auth";
import { successResponse, errorResponse } from "@/lib/utils/api-response";
import { communityPostReviewSchema } from "@/lib/validators/community";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { error, profile } = await requireAdmin();
  if (error) return error;

  const { id } = await params;

  try {
    const body = await request.json();
    const parsed = communityPostReviewSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0].message, 422);
    }

    const post = await prisma.communityPost.update({
      where: { id },
      data: {
        status: parsed.data.status,
        rejectionReason: parsed.data.rejectionReason,
        reviewedAt: new Date(),
        reviewedBy: profile!.id,
      },
    });

    return successResponse(post);
  } catch (err) {
    console.error("Review post error:", err);
    return errorResponse("Failed to review post", 500);
  }
}
