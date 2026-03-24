import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/utils/auth";
import { successResponse, errorResponse } from "@/lib/utils/api-response";
import ExcelJS from "exceljs";

export async function POST(request: Request) {
  const { error, profile } = await requireAdmin();
  if (error) return error;

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return errorResponse("No file provided", 400);
    }

    const upload = await prisma.excelUpload.create({
      data: {
        uploadedBy: profile!.id,
        fileName: file.name,
        fileUrl: "",
        uploadType: "master_data",
        status: "processing",
      },
    });

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);

    const worksheet = workbook.getWorksheet(1);
    if (!worksheet) {
      await prisma.excelUpload.update({
        where: { id: upload.id },
        data: { status: "failed", errorDetails: { message: "No worksheet found" } },
      });
      return errorResponse("No worksheet found in file", 400);
    }

    const totalRows = worksheet.rowCount - 1;
    let processedRows = 0;
    let errorRows = 0;
    const errors: Array<{ row: number; error: string }> = [];

    for (let i = 2; i <= worksheet.rowCount; i++) {
      const row = worksheet.getRow(i);
      try {
        const name = row.getCell(1).value?.toString();
        const phone = row.getCell(2).value?.toString();
        const distributorCode = row.getCell(3).value?.toString();
        const firmName = row.getCell(4).value?.toString();
        const regionName = row.getCell(5).value?.toString();
        const branchName = row.getCell(6).value?.toString();

        if (!name || !phone) {
          errorRows++;
          errors.push({ row: i, error: "Missing name or phone" });
          continue;
        }

        // Find or create region
        let regionId: string | undefined;
        if (regionName) {
          const region = await prisma.region.upsert({
            where: { name: regionName },
            update: {},
            create: { name: regionName },
          });
          regionId = region.id;
        }

        // Find or create branch
        let branchId: string | undefined;
        if (branchName && regionId) {
          const branch = await prisma.branch.upsert({
            where: { name_regionId: { name: branchName, regionId } },
            update: {},
            create: { name: branchName, regionId },
          });
          branchId = branch.id;
        }

        // Upsert distributor
        await prisma.distributorProfile.upsert({
          where: { phone },
          update: {
            name,
            distributorCode,
            firmName,
            regionId,
            branchId,
          },
          create: {
            id: crypto.randomUUID(),
            name,
            phone,
            distributorCode,
            firmName,
            regionId,
            branchId,
          },
        });

        processedRows++;
      } catch (rowErr) {
        errorRows++;
        errors.push({ row: i, error: String(rowErr) });
      }
    }

    await prisma.excelUpload.update({
      where: { id: upload.id },
      data: {
        status: "completed",
        totalRows,
        processedRows,
        errorRows,
        errorDetails: errors.length > 0 ? errors : undefined,
        completedAt: new Date(),
      },
    });

    return successResponse({
      uploadId: upload.id,
      totalRows,
      processedRows,
      errorRows,
      errors: errors.slice(0, 50),
    });
  } catch (err) {
    console.error("Master data upload error:", err);
    return errorResponse("Failed to process upload", 500);
  }
}
