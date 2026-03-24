import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/utils/auth";
import { errorResponse } from "@/lib/utils/api-response";
import ExcelJS from "exceljs";

export async function GET(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const reportType = searchParams.get("type") ?? "distributors";
    const cycleId = searchParams.get("cycleId");

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Tecno Pioneer Club";
    workbook.created = new Date();

    if (reportType === "distributors") {
      const sheet = workbook.addWorksheet("Distributors");
      sheet.columns = [
        { header: "Name", key: "name", width: 25 },
        { header: "Phone", key: "phone", width: 15 },
        { header: "Code", key: "distributorCode", width: 15 },
        { header: "Firm", key: "firmName", width: 25 },
        { header: "Region", key: "region", width: 15 },
        { header: "Branch", key: "branch", width: 15 },
        { header: "Tier", key: "tier", width: 10 },
        { header: "Active", key: "isActive", width: 10 },
      ];

      const distributors = await prisma.distributorProfile.findMany({
        include: { region: true, branch: true },
        orderBy: { name: "asc" },
      });

      distributors.forEach((d) => {
        sheet.addRow({
          name: d.name,
          phone: d.phone,
          distributorCode: d.distributorCode,
          firmName: d.firmName,
          region: d.region?.name,
          branch: d.branch?.name,
          tier: d.currentTier,
          isActive: d.isActive ? "Yes" : "No",
        });
      });
    } else if (reportType === "scores" && cycleId) {
      const sheet = workbook.addWorksheet("Scores");
      sheet.columns = [
        { header: "Name", key: "name", width: 25 },
        { header: "Code", key: "code", width: 15 },
        { header: "Total Score", key: "totalScore", width: 12 },
        { header: "Tier", key: "tier", width: 10 },
        { header: "National Rank", key: "nationalRank", width: 14 },
        { header: "Regional Rank", key: "regionalRank", width: 14 },
        { header: "DBR Category", key: "dbrCategory", width: 14 },
      ];

      const scores = await prisma.compositeScore.findMany({
        where: { cycleId },
        include: { distributor: true },
        orderBy: { nationalRank: "asc" },
      });

      scores.forEach((s) => {
        sheet.addRow({
          name: s.distributor.name,
          code: s.distributor.distributorCode,
          totalScore: Number(s.totalScore),
          tier: s.tier,
          nationalRank: s.nationalRank,
          regionalRank: s.regionalRank,
          dbrCategory: s.dbrCategory,
        });
      });
    }

    const buffer = await workbook.xlsx.writeBuffer();

    return new Response(buffer, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${reportType}-report-${Date.now()}.xlsx"`,
      },
    });
  } catch (err) {
    console.error("Report generation error:", err);
    return errorResponse("Failed to generate report", 500);
  }
}
