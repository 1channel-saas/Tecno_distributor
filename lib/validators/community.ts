import { z } from "zod";

export const communityPostCreateSchema = z.object({
  content: z.string().max(2000).optional().nullable(),
  imageUrl: z.string().url().optional().nullable(),
  videoUrl: z.string().url().optional().nullable(),
});

export const communityPostReviewSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  rejectionReason: z.string().optional().nullable(),
});

export type CommunityPostCreate = z.infer<typeof communityPostCreateSchema>;
export type CommunityPostReview = z.infer<typeof communityPostReviewSchema>;
