import { prisma } from "@/lib/db/prisma";
import { createSupabaseServerClient } from "@/lib/db/supabase-server";
import { successResponse, errorResponse } from "@/lib/utils/api-response";

// Auth callback - called after Supabase Auth completes OTP verification
// Creates/updates the distributor profile in our database
export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return errorResponse("Unauthorized", 401);
    }

    const body = await request.json();
    const fcmToken = body.fcmToken as string | undefined;

    // Upsert profile
    const profile = await prisma.distributorProfile.upsert({
      where: { id: user.id },
      update: {
        ...(fcmToken && { fcmToken }),
      },
      create: {
        id: user.id,
        name: user.user_metadata?.name ?? "Distributor",
        phone: user.phone ?? "",
        fcmToken,
      },
      include: {
        region: true,
        branch: true,
      },
    });

    return successResponse(profile);
  } catch (err) {
    console.error("Auth callback error:", err);
    return errorResponse("Failed to sync profile", 500);
  }
}

// Get current user profile
export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return errorResponse("Unauthorized", 401);
    }

    const profile = await prisma.distributorProfile.findUnique({
      where: { id: user.id },
      include: {
        region: true,
        branch: true,
        documents: true,
      },
    });

    if (!profile) {
      return errorResponse("Profile not found", 404);
    }

    return successResponse(profile);
  } catch (err) {
    console.error("Get profile error:", err);
    return errorResponse("Failed to get profile", 500);
  }
}
