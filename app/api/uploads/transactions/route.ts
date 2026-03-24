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

    // Create upload record
    const upload = await prisma.excelUpload.create({
      data: {
        uploadedBy: profile!.id,
        fileName: file.name,
        fileUrl: "", // Will be updated after storage upload
        uploadType: "transactions",
        status: "processing",
      },
    });

    // Parse Excel file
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

    const totalRows = worksheet.rowCount - 1; // Exclude header
    let processedRows = 0;
    let errorRows = 0;
    const errors: Array<{ row: number; error: string }> = [];

    // Process rows (skip header)
    for (let i = 2; i <= worksheet.rowCount; i++) {
      const row = worksheet.getRow(i);
      try {
        const distributorCode = row.getCell(1).value?.toString();
        const transactionDate = row.getCell(2).value?.toString();
        const quantity = parseInt(row.getCell(3).value?.toString() ?? "0");
        const amount = parseFloat(row.getCell(4).value?.toString() ?? "0");
        const invoiceNumber = row.getCell(5).value?.toString();

        if (!distributorCode || !transactionDate) {
          errorRows++;
          errors.push({ row: i, error: "Missing required fields" });
          continue;
        }

        // Find distributor
        const distributor = await prisma.distributorProfile.findFirst({
          where: { distributorCode },
        });

        if (!distributor) {
          errorRows++;
          errors.push({ row: i, error: `Distributor ${distributorCode} not found` });
          continue;
        }

        await prisma.transaction.create({
          data: {
            distributorId: distributor.id,
            uploadId: upload.id,
            transactionDate: new Date(transactionDate),
            quantity,
            amount,
            invoiceNumber,
          },
        });

        processedRows++;
      } catch (rowErr) {
        errorRows++;
        errors.push({ row: i, error: String(rowErr) });
      }
    }

    // Update upload record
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
      errors: errors.slice(0, 50), // Return first 50 errors
    });
  } catch (err) {
    console.error("Transaction upload error:", err);
    return errorResponse("Failed to process upload", 500);
  }
}
