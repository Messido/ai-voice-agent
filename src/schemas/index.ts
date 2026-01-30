import { z } from 'zod';

// ===== RESUME SCHEMAS =====
export const ParsedResumeSchema = z.object({
  fullName: z.string(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  summary: z.string().optional(),
  skills: z.array(z.string()),
  experience: z.array(z.object({
    company: z.string(),
    role: z.string(),
    duration: z.string(),
    description: z.string(),
  })),
  education: z.array(z.object({
    institution: z.string(),
    degree: z.string(),
    year: z.string(),
  })),
  projects: z.array(z.object({
    name: z.string(),
    description: z.string(),
    technologies: z.array(z.string()),
  })),
  rawText: z.string(),
});

// ===== INTERVIEW SCHEMAS =====
export const InterviewConfigSchema = z.object({
  resumeId: z.string(),
  targetRole: z.string().min(1, "Target role is required"),
  jobDescription: z.string().optional(),
  questionCount: z.enum(['5', '7', '10']).transform(val => parseInt(val) as 5 | 7 | 10),
  timeLimitMinutes: z.enum(['10', '15', '20', '30']).transform(val => parseInt(val) as 10 | 15 | 20 | 30),
  interviewType: z.enum(['technical', 'behavioral', 'mixed']),
});

// ===== ANALYSIS SCHEMAS =====
export const InterviewAnalysisSchema = z.object({
  overallScore: z.number().min(0).max(100),
  decision: z.enum(['strong_hire', 'hire', 'maybe', 'no_hire']),
  scores: z.object({
    technicalAccuracy: z.number().min(0).max(100),
    communicationClarity: z.number().min(0).max(100),
    relevance: z.number().min(0).max(100),
    depthOfExplanation: z.number().min(0).max(100),
    confidenceDelivery: z.number().min(0).max(100),
  }),
  questionAnalysis: z.array(z.object({
    question: z.string(),
    answer: z.string(),
    score: z.number(),
    feedback: z.string(),
    strengths: z.array(z.string()),
    improvements: z.array(z.string()),
  })),
  topStrengths: z.array(z.string()),
  areasForImprovement: z.array(z.string()),
  actionableNextSteps: z.array(z.string()),
});

// ===== AUTH SCHEMAS =====
export const SignUpSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const SignInSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

// Export types
export type ParsedResumeType = z.infer<typeof ParsedResumeSchema>;
export type InterviewConfigType = z.infer<typeof InterviewConfigSchema>;
export type InterviewAnalysisType = z.infer<typeof InterviewAnalysisSchema>;
export type SignUpType = z.infer<typeof SignUpSchema>;
export type SignInType = z.infer<typeof SignInSchema>;