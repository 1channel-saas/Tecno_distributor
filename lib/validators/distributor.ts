import { z } from "zod";

export const distributorCreateSchema = z.object({
  name: z.string().min(1).max(200),
  phone: z.string().regex(/^\+91\d{10}$/, "Invalid Indian phone number"),
  email: z.string().email().optional().nullable(),
  distributorCode: z.string().max(50).optional().nullable(),
  firmName: z.string().max(200).optional().nullable(),
  regionId: z.string().uuid().optional().nullable(),
  branchId: z.string().uuid().optional().nullable(),
});

export const distributorUpdateSchema = distributorCreateSchema.partial();

export const distributorBulkUploadSchema = z.object({
  distributors: z.array(distributorCreateSchema).min(1).max(5000),
});

export type DistributorCreate = z.infer<typeof distributorCreateSchema>;
export type DistributorUpdate = z.infer<typeof distributorUpdateSchema>;
