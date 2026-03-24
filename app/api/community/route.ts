import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/utils/auth";
import {
  successResponse,
  errorResponse,
  paginatedResponse,
} from "@/lib/utils/api-response";
import { communityPostCreateSchema } from "@/lib/validators/community";

export async function GET(request: Request) {
  const { error } = await requireAuth();
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") ?? "1");
    const pageSize = parseInt(searchParams.get("pageSize") ?? "20");

    const [posts, total] = await Promise.all([
      prisma.communityPost.findMany({
        where: { status: "approved" },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              profilePhotoUrl: true,
              currentTier: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.communityPost.count({ where: { status: "approved" } }),
    ]);

    return paginatedResponse(posts, total, page, pageSize);
  } catch (err) {
    console.error("Community feed error:", err);
    return errorResponse("Failed to load community feed", 500);
  }
}

export async function POST(request: Request) {
  const { error, profile } = await requireAuth();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = communityPostCreateSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0].message, 422);
    }

    const post = await prisma.communityPost.create({
      data: {
        authorId: profile!.id,
        ...parsed.data,
      },
    });

    return successResponse(post, 201);
  } catch (err) {
    console.error("Create post error:", err);
    return errorResponse("Failed to create post", 500);
  }
}
