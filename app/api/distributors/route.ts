import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/utils/auth";
import {
  successResponse,
  errorResponse,
  paginatedResponse,
} from "@/lib/utils/api-response";
import { distributorCreateSchema } from "@/lib/validators/distributor";

export async function GET(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") ?? "1");
    const pageSize = parseInt(searchParams.get("pageSize") ?? "20");
    const search = searchParams.get("search") ?? "";
    const tier = searchParams.get("tier");
    const regionId = searchParams.get("regionId");

    const where = {
      ...(search && {
        OR: [
          { name: { contains: search, mode: "insensitive" as const } },
          { phone: { contains: search } },
          { distributorCode: { contains: search, mode: "insensitive" as const } },
        ],
      }),
      ...(tier && { currentTier: tier as never }),
      ...(regionId && { regionId }),
    };

    const [distributors, total] = await Promise.all([
      prisma.distributorProfile.findMany({
        where,
        include: { region: true, branch: true },
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: "desc" },
      }),
      prisma.distributorProfile.count({ where }),
    ]);

    return paginatedResponse(distributors, total, page, pageSize);
  } catch (err) {
    console.error("List distributors error:", err);
    return errorResponse("Failed to list distributors", 500);
  }
}

export async function POST(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = distributorCreateSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0].message, 422);
    }

    const distributor = await prisma.distributorProfile.create({
      data: {
        id: crypto.randomUUID(),
        ...parsed.data,
      },
    });

    return successResponse(distributor, 201);
  } catch (err) {
    console.error("Create distributor error:", err);
    return errorResponse("Failed to create distributor", 500);
  }
}
