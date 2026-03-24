import { createSupabaseServerClient } from "@/lib/db/supabase-server";
import { prisma } from "@/lib/db/prisma";
import { errorResponse } from "@/lib/utils/api-response";

export async function getAuthenticatedUser() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { user: null, profile: null };
  }

  const profile = await prisma.distributorProfile.findUnique({
    where: { id: user.id },
  });

  return { user, profile };
}

export async function requireAuth() {
  const { user, profile } = await getAuthenticatedUser();

  if (!user || !profile) {
    return { error: errorResponse("Unauthorized", 401), user: null, profile: null };
  }

  return { error: null, user, profile };
}

export async function requireAdmin() {
  const { user, profile } = await getAuthenticatedUser();

  if (!user || !profile) {
    return { error: errorResponse("Unauthorized", 401), user: null, profile: null };
  }

  if (profile.role !== "admin" && profile.role !== "super_admin") {
    return { error: errorResponse("Forbidden", 403), user: null, profile: null };
  }

  return { error: null, user, profile };
}
