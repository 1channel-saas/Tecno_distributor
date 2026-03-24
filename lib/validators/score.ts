import { z } from "zod";

export const scoreSimulationSchema = z.object({
  dimensions: z.record(z.string().uuid(), z.number().min(0).max(100)),
});

export type ScoreSimulation = z.infer<typeof scoreSimulationSchema>;
