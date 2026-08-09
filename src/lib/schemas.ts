import { z } from "zod";

export const nextActionEnum = z.enum([
  "FOLLOW_UP",
  "CLARIFY",
  "CHALLENGE",
  "CONTRAST",
  "MOVE_TOPIC",
  "DIFFICULTY_UP",
  "DIFFICULTY_DOWN",
  "CONCLUDE",
]);

export const questionTypeEnum = z.enum([
  "conceptual",
  "architecture",
  "engineering_decision",
  "debugging",
  "trade_off",
  "production",
  "scenario",
  "reflection",
  "warmup",
]);

/** Output schema for the Answer Evaluator component. */
export const answerEvaluationSchema = z.object({
  correctness: z.number().min(0).max(100),
  depth: z.number().min(0).max(100),
  clarity: z.number().min(0).max(100),
  practicalUnderstanding: z.number().min(0).max(100),
  engineeringReasoning: z.number().min(0).max(100),
  missingConcepts: z.array(z.string()).default([]),
  misconceptions: z.array(z.string()).default([]),
  strengths: z.array(z.string()).default([]),
  recommendedFollowUp: nextActionEnum,
  difficultyAdjustment: z.enum(["increase", "maintain", "decrease"]),
});

/** Output schema for the Question Generator / Follow-up Decision Engine. */
export const nextQuestionSchema = z.object({
  action: nextActionEnum,
  questionType: questionTypeEnum,
  topic: z.string(),
  day: z.number().nullable(),
  question: z.string(),
  transitionNote: z.string().nullable().optional(),
});

/** Output schema for the Feedback Generator. */
export const feedbackSchema = z.object({
  overallScore: z.number().min(0).max(100),
  technicalDepth: z.number().min(0).max(100),
  conceptualUnderstanding: z.number().min(0).max(100),
  engineeringReasoning: z.number().min(0).max(100),
  communication: z.number().min(0).max(100),
  strengths: z.array(z.string()).min(1),
  weaknesses: z.array(z.string()).min(1),
  topicsStrong: z.array(z.string()).default([]),
  topicsToImprove: z.array(z.string()).default([]),
  recommendedStudy: z.array(z.string()).min(1),
  interviewSummary: z.string(),
  questionBreakdown: z
    .array(
      z.object({
        question: z.string(),
        topic: z.string(),
        day: z.number().nullable(),
        assessment: z.string(),
      })
    )
    .default([]),
});

export type AnswerEvaluationOutput = z.infer<typeof answerEvaluationSchema>;
export type NextQuestionOutput = z.infer<typeof nextQuestionSchema>;
export type FeedbackOutput = z.infer<typeof feedbackSchema>;
