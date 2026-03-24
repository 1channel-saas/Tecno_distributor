import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { successResponse, errorResponse } from "@/lib/utils/api-response";

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return errorResponse("Unauthorized", 401);
  }

  try {
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

    // Clean up old notifications
    const deletedNotifications = await prisma.notification.deleteMany({
      where: {
        createdAt: { lt: ninetyDaysAgo },
      },
    });

    // Clean up failed uploads older than 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const deletedUploads = await prisma.excelUpload.deleteMany({
      where: {
        status: "failed",
        createdAt: { lt: thirtyDaysAgo },
      },
    });

    return successResponse({
      message: "Cleanup completed",
      deletedNotifications: deletedNotifications.count,
      deletedFailedUploads: deletedUploads.count,
    });
  } catch (err) {
    console.error("Cleanup error:", err);
    return errorResponse("Cleanup failed", 500);
  }
}
