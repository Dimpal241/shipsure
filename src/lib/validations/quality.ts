import { z } from "zod";

export const qualitySeverityValues = ["high", "medium", "low"] as const;
export type QualitySeverity = (typeof qualitySeverityValues)[number];

const qualitySeverityField = z.preprocess(
  (value) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  z.enum(qualitySeverityValues)
);

export const qualityRiskSchema = z.object({
  title: z.string().trim().min(1).max(200),
  severity: qualitySeverityField,
  description: z.string().trim().min(1).max(600),
});

export const qualityRecommendationSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(600),
  priority: qualitySeverityField,
});

/**
 * Shape of the AI quality analysis returned by Gemini. Everything here is
 * advisory: the GO/NO-GO decision always comes from the deterministic engine.
 */
export const aiQualityAnalysisSchema = z.object({
  summary: z.string().trim().min(1).max(1500),
  risks: z.array(qualityRiskSchema).max(8).optional().default([]),
  missing_coverage: z
    .array(z.string().trim().min(1).max(400))
    .max(8)
    .optional()
    .default([]),
  recurring_failures: z
    .array(z.string().trim().min(1).max(400))
    .max(8)
    .optional()
    .default([]),
  recommendations: z
    .array(qualityRecommendationSchema)
    .max(8)
    .optional()
    .default([]),
});

export const aiQualityResponseSchema = z.object({
  analysis: aiQualityAnalysisSchema,
});

export type AiQualityAnalysis = z.infer<typeof aiQualityAnalysisSchema>;
export type AiQualityRisk = z.infer<typeof qualityRiskSchema>;
export type AiQualityRecommendation = z.infer<typeof qualityRecommendationSchema>;
