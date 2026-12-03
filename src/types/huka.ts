export type ActivityStage = 1 | 2 | 3;

export type AdventureUnitId = 1 | 2;

export type LessonNodeStatus = 'completed' | 'current' | 'locked';

export type InputMethod = 'text' | 'voice';

export interface StageDefinition {
  stage: ActivityStage;
  title: string;
  description: string;
}

export interface AdventureUnitDefinition {
  unit: AdventureUnitId;
  title: string;
  shortTitle: string;
  description: string;
  badgeLabel: string;
}

export interface ChildProfile {
  id: string;
  name: string;
  age: number;
  currentStage: ActivityStage;
  createdAt: string;
}

export interface SceneActivity {
  id: string;
  title: string;
  unit: AdventureUnitId;
  unitOrder: number;
  stage: ActivityStage;
  stageLabel: string;
  sceneDescription: string;
  promptQuestion: string;
  helperWords: string[];
  encouragingExamples?: string[];
  vocabularyHint?: string;
  imageAlt: string;
}

export interface AnalysisResult {
  clarityRating: string;
  strengths: string;
  improvementTip: string;
  nextActivityId: string;
  nextActivityReason: string;
  earnedPoints: number;
  // Unified display/compatibility fields
  ideaClarity: string;
  strengthsAndImprovement: string;
  nextSuggestedActivity: string;
  nextSuggestedSceneId?: string;
  pointsAwarded: number;
  usedFallback: boolean;
  fallbackReason?: string;
}

export interface ChildAttempt {
  id: string;
  sceneId: string;
  sceneTitle: string;
  stage: ActivityStage;
  inputMethod: InputMethod;
  text: string;
  wordCount: number;
  createdAt: string;
  pointsEarned: number;
  analysis: AnalysisResult;
}

export type AnswerValidationCode =
  | 'VALID'
  | 'EMPTY'
  | 'TOO_SHORT_UNDER_5'
  | 'TOO_SHORT_UNDER_10'
  | 'TOO_LONG';

export interface AnswerValidationResult {
  isValid: boolean;
  code: AnswerValidationCode;
  wordCount: number;
  message: string;
}

export interface AgeValidationResult {
  isValid: boolean;
  normalizedAge: number | null;
  message: string;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  unlockedAt?: string;
}

export interface AttemptComparison {
  hasComparison: boolean;
  firstAttempt: ChildAttempt | null;
  lastAttempt: ChildAttempt | null;
  wordCountDelta: number;
  pointsDelta: number;
  stageDelta: number;
  summaryText: string;
}

export interface ProgressSummary {
  totalAttempts: number;
  completedSceneIds: string[];
  totalPoints: number;
  highestStageReached: ActivityStage;
  averageWordCount: number;
  achievements: AchievementBadge[];
  comparison: AttemptComparison;
}

export interface HukaAppState {
  child: ChildProfile;
  attempts: ChildAttempt[];
}

export interface AnalyzeAttemptRequest {
  age: number;
  sceneId: string;
  sceneTitle: string;
  scenePrompt: string;
  text: string;
  childName?: string;
  inputMethod?: InputMethod;
  // Optional legacy aliases
  childAge?: number;
  answerText?: string;
}

export interface AnalyzeAttemptApiSuccess {
  ok: true;
  analysis: AnalysisResult;
  wordCount: number;
  promptPreview?: string;
  model?: string;
  savedToDatabase?: boolean;
}

export interface AnalyzeAttemptApiError {
  ok: false;
  errorCode:
    | 'VALIDATION_ERROR'
    | 'SCENE_NOT_FOUND'
    | 'MISSING_API_KEY'
    | 'AI_TIMEOUT'
    | 'AI_RATE_LIMITED'
    | 'AI_RESPONSE_INVALID'
    | 'AI_UPSTREAM_ERROR';
  message: string;
}

export type AnalyzeAttemptApiResponse =
  | AnalyzeAttemptApiSuccess
  | AnalyzeAttemptApiError;

export interface GetAttemptsApiResponse {
  ok: boolean;
  attempts: ChildAttempt[];
  supabaseConfigured: boolean;
  message?: string;
}
