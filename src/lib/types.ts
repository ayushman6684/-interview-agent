// ---------------------------------------------------------------------------
// Curriculum
// ---------------------------------------------------------------------------

export interface CurriculumDay {
  day: number;
  title: string;
  type: string;
  tools: string[];
  objectives: string[];
}

export interface CurriculumModule {
  n: number;
  title: string;
  days: [number, number];
}

export interface Curriculum {
  cohort: string;
  modules: CurriculumModule[];
  days: CurriculumDay[];
}

// ---------------------------------------------------------------------------
// Candidate
// ---------------------------------------------------------------------------

export interface CandidateMission {
  day: number;
  title: string;
  passed?: boolean;
  skipped?: boolean;
  attempts?: number;
}

export interface CandidateMember {
  id: string;
  name: string;
  jobRole: string;
  yearsExperience: number;
  education: string;
  status: string;
}

export interface CandidateSignals {
  commitDays: number;
  missionsCompleted: number;
  missionsFirstTry: number;
}

export interface Candidate {
  member: CandidateMember;
  missions: CandidateMission[];
  signals: CandidateSignals;
}

// ---------------------------------------------------------------------------
// Interview domain model
// ---------------------------------------------------------------------------

export type Difficulty = "easy" | "medium" | "hard";

export type NextAction =
  | "FOLLOW_UP"
  | "CLARIFY"
  | "CHALLENGE"
  | "CONTRAST"
  | "MOVE_TOPIC"
  | "DIFFICULTY_UP"
  | "DIFFICULTY_DOWN"
  | "CONCLUDE";

export type QuestionType =
  | "conceptual"
  | "architecture"
  | "engineering_decision"
  | "debugging"
  | "trade_off"
  | "production"
  | "scenario"
  | "reflection"
  | "warmup";

export interface QuestionRecord {
  index: number;
  day: number | null;
  topic: string;
  type: QuestionType;
  action: NextAction;
  text: string;
}

export interface AnswerEvaluation {
  correctness: number;
  depth: number;
  clarity: number;
  practicalUnderstanding: number;
  engineeringReasoning: number;
  missingConcepts: string[];
  misconceptions: string[];
  strengths: string[];
  recommendedFollowUp: NextAction;
  difficultyAdjustment: "increase" | "maintain" | "decrease";
}

export interface AnswerRecord {
  questionIndex: number;
  text: string;
}

export interface QuestionBreakdownItem {
  question: string;
  topic: string;
  day: number | null;
  assessment: string;
}

export interface FinalFeedback {
  summary: string;
  strengths: string[];
  gaps: string[];
  next: string[];
  // extended internal fields (not required by the spec but useful for the UI)
  overallScore: number;
  technicalDepth: number;
  conceptualUnderstanding: number;
  engineeringReasoning: number;
  communication: number;
  topicsStrong: string[];
  topicsToImprove: string[];
  questionBreakdown: QuestionBreakdownItem[];
}

export interface InterviewState {
  sessionId: string;
  candidateId: string;
  candidateName: string;
  startedAt: string;

  questionNumber: number;
  questionsAsked: QuestionRecord[];
  answers: AnswerRecord[];
  evaluations: AnswerEvaluation[];

  topicsCovered: string[];
  daysCovered: number[];

  currentTopic: string | null;
  currentDay: number | null;
  difficulty: Difficulty;

  weakAreas: string[];
  strongAreas: string[];

  followUpsOnCurrentTopic: number;

  interviewComplete: boolean;
  feedback: FinalFeedback | null;

  // remaining curriculum days available for this candidate, in planned order
  candidatePlan: PlannedTopic[];
  planPointer: number;

  updatedAt: string;
}

export interface PlannedTopic {
  day: number;
  title: string;
  status: "strong" | "weak" | "skipped" | "attempted";
  objectives: string[];
  tools: string[];
}
