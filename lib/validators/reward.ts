import { z } from "zod";

export const rewardClaimSchema = z.object({
  milestoneId: z.string().uuid(),
  cycleId: z.string().uuid(),
});

export const rewardClaimReviewSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  rejectionReason: z.string().optional().nullable(),
});

export type RewardClaimInput = z.infer<typeof rewardClaimSchema>;
export type RewardClaimReview = z.infer<typeof rewardClaimReviewSchema>;
