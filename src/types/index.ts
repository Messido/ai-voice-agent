// ===== USER TYPES =====
export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

// ===== RESUME SYSTEM TYPES =====
export interface ParsedResume {
  fullName: string;
  email?: string;
  phone?: string;
  summary?: string;
  skills: string[];
  experience: {
    company: string;
    role: string;
    duration: string;
    description: string;
  }[];
  education: {
    institution: string;
    degree: string;
    year: string;
  }[];
  projects: {
    name: string;
    description: string;
    technologies: string[];
  }[];
  rawText: string;
}

export interface Resume {
  id: string;
  userId: string;
  fileName: string;
  fileUrl?: string; // Firebase Storage URL for PDF
  parsedData: ParsedResume;
  rawText: string;
  createdAt: string;
  updatedAt: string;
}

// ===== INTERVIEW CONFIGURATION TYPES =====
export interface InterviewConfig {
  userId: string;
  resumeId: string;
  targetRole: string;
  jobDescription?: string;
  questionCount: 5 | 7 | 10;
  timeLimitMinutes: 10 | 15 | 20 | 30;
  interviewType: 'technical' | 'behavioral' | 'mixed';
  createdAt: string;
}

// ===== INTERVIEW TYPES =====
export interface Interview {
  id: string;
  userId: string;
  resumeId: string;
  config: InterviewConfig;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  vapiCallId?: string;
  startedAt?: string;
  endedAt?: string;
  duration?: number; // in seconds
  createdAt: string;
}

// ===== TRANSCRIPT TYPES =====
export interface TranscriptEntry {
  speaker: 'interviewer' | 'candidate';
  text: string;
  timestamp: number; // seconds from start
}

export interface InterviewTranscript {
  interviewId: string;
  entries: TranscriptEntry[];
  totalDuration: number;
  createdAt: string;
}

// ===== ANALYSIS & SCORING TYPES =====
export interface DimensionScores {
  technicalAccuracy: number; // 0-100
  communicationClarity: number; // 0-100
  relevance: number; // 0-100
  depthOfExplanation: number; // 0-100
  confidenceDelivery: number; // 0-100
}

export interface QuestionAnalysis {
  question: string;
  answer: string;
  score: number; // 0-100
  feedback: string;
  strengths: string[];
  improvements: string[];
}

export interface InterviewAnalysis {
  interviewId: string;
  overallScore: number; // 0-100
  overallFeedback: string;
  decision: 'strong_hire' | 'hire' | 'maybe' | 'no_hire';
  scores: DimensionScores;
  questionAnalysis: QuestionAnalysis[];
  topStrengths: string[];
  areasForImprovement: string[];
  actionableNextSteps: string[];
  createdAt: string;
}

// ===== VAPI TYPES =====
export interface VapiAssistantConfig {
  name: string;
  voice: {
    provider: '11labs' | 'deepgram';
    voiceId: string;
  };
  model: {
    provider: 'custom-llm';
    systemPrompt: string;
  };
  firstMessage: string;
  endCallMessage: string;
  silenceTimeoutSeconds: number;
  maxDurationSeconds: number;
  backgroundSound: 'off';
}

// ===== FORM & COMPONENT TYPES =====
export interface ResumeUploadProps {
  onSuccess: (resume: Resume) => void;
  onError: (error: string) => void;
}

export interface InterviewConfigFormProps {
  resumeId: string;
  onSubmit: (config: InterviewConfig) => void;
}

export interface LiveInterviewRoomProps {
  interviewId: string;
  config: InterviewConfig;
  onComplete: (transcript: InterviewTranscript) => void;
}

// ===== API RESPONSE TYPES =====
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// ===== AUTH TYPES =====
export interface SignUpParams {
  uid: string;
  name: string;
  email: string;
  password: string;
}

export interface SignInParams {
  email: string;
  idToken: string;
}

export type FormType = 'sign-in' | 'sign-up';

// ===== ROUTE PARAMS =====
export interface RouteParams {
  params: Promise<Record<string, string>>;
  searchParams: Promise<Record<string, string>>;
}

// ===== LOGGING DASHBOARD TYPES =====
export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'debug' | 'info' | 'warn' | 'error' | 'critical';
  message: string;
  component?: string;
  userId?: string;
  sessionId: string;
  metadata?: Record<string, any>;
  stack?: string;
  userAgent?: string;
  url?: string;
  source: 'client' | 'server';
  category: 'auth' | 'resume' | 'gemini' | 'vapi' | 'ui' | 'api' | 'database' | 'system';
}

export interface PerformanceMetric {
  id: string;
  timestamp: string;
  name: string;
  duration: number;
  userId?: string;
  sessionId: string;
  metadata?: Record<string, any>;
}

export interface LogEntryWithPerformance extends LogEntry {
  performanceMetrics?: PerformanceMetric[];
}

export interface LogFilterState {
  search: string;
  level: string;
  category: string;
  userId: string;
  component: string;
  dateFrom: string;
  dateTo: string;
  source: string;
}

export interface PerformanceStats {
  averageLoadTime: number;
  totalRequests: number;
  errorRate: number;
  activeUsers: number;
}

export interface LogsApiResponse {
  success: boolean;
  logs: LogEntry[];
  metrics?: PerformanceMetric[];
  count: number;
  totalAvailable: number;
  filters: Partial<LogFilterState>;
  error?: string;
  message?: string;
}