import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/utils/auth";
import { successResponse, errorResponse } from "@/lib/utils/api-response";

export async function GET(request: Request) {
  const { error } = await requireAuth();
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");

    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        ...(category && { category }),
      },
      orderBy: { sortOrder: "asc" },
    });

    // Get distinct categories
    const categories = await prisma.product.findMany({
      where: { isActive: true },
      select: { category: true },
      distinct: ["category"],
    });

    return successResponse({
      products,
      categories: categories
        .map((c) => c.category)
        .filter(Boolean),
    });
  } catch (err) {
    console.error("Catalogue error:", err);
    return errorResponse("Failed to load catalogue", 500);
  }
}
