import type {
  AchievementBadge,
  ActivityStage,
  AttemptComparison,
  ChildAttempt,
  ChildProfile,
  ProgressSummary,
} from '../types/huka.ts';

export function computeAchievements(attempts: ChildAttempt[]): AchievementBadge[] {
  const sorted = [...attempts].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  const first = sorted[0];
  const richAttempt = sorted.find((a) => a.wordCount >= 25);
  const stage2Attempt = sorted.find((a) => a.stage >= 2);
  const stage3Attempt = sorted.find((a) => a.stage === 3);
  const voiceAttempt = sorted.find((a) => a.inputMethod === 'voice');
  const persistentAttempt = sorted.length >= 3 ? sorted[2] : undefined;

  return [
    {
      id: 'first-spark',
      title: 'بداية مشرقة',
      description: 'إتمام أول نشاط وصف أو سرد بنجاح.',
      unlocked: sorted.length >= 1,
      unlockedAt: first?.createdAt,
    },
    {
      id: 'detail-explorer',
      title: 'مستكشف التفاصيل',
      description: 'كتابة أو تسجيل وصف غني من 25 كلمة فأكثر.',
      unlocked: Boolean(richAttempt),
      unlockedAt: richAttempt?.createdAt,
    },
    {
      id: 'sequence-builder',
      title: 'صانع الجمل المتسلسلة',
      description: 'إتمام نشاط في المرحلة الثانية (بناء جمل متسلسلة).',
      unlocked: Boolean(stage2Attempt),
      unlockedAt: stage2Attempt?.createdAt,
    },
    {
      id: 'creative-author',
      title: 'المؤلف الصغير',
      description: 'تأليف قصة قصيرة في المرحلة الثالثة.',
      unlocked: Boolean(stage3Attempt),
      unlockedAt: stage3Attempt?.createdAt,
    },
    {
      id: 'voice-narrator',
      title: 'الراوي الصوتي',
      description: 'استخدام التعبير الصوتي لسرد وصف أو قصة.',
      unlocked: Boolean(voiceAttempt),
      unlockedAt: voiceAttempt?.createdAt,
    },
    {
      id: 'huka-persistent',
      title: 'مثابر حُكا',
      description: 'إنجاز 3 محاولات أو أكثر في رحلة التعلم.',
      unlocked: Boolean(persistentAttempt),
      unlockedAt: persistentAttempt?.createdAt,
    },
  ];
}

export function compareFirstAndLastAttempts(attempts: ChildAttempt[]): AttemptComparison {
  if (attempts.length === 0) {
    return {
      hasComparison: false,
      firstAttempt: null,
      lastAttempt: null,
      wordCountDelta: 0,
      pointsDelta: 0,
      stageDelta: 0,
      summaryText: 'لا توجد محاولات مسجلة بعد لعرض المقارنة.',
    };
  }

  const sorted = [...attempts].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
  const firstAttempt = sorted[0];
  const lastAttempt = sorted[sorted.length - 1];

  if (sorted.length === 1) {
    return {
      hasComparison: false,
      firstAttempt,
      lastAttempt,
      wordCountDelta: 0,
      pointsDelta: 0,
      stageDelta: 0,
      summaryText:
        'هذه هي المحاولة الأولى للطفل؛ بعد إتمام محاولة ثانية ستظهر مقارنة التطور تلقائياً.',
    };
  }

  const wordCountDelta = lastAttempt.wordCount - firstAttempt.wordCount;
  const pointsDelta = lastAttempt.pointsEarned - firstAttempt.pointsEarned;
  const stageDelta = lastAttempt.stage - firstAttempt.stage;

  const parts: string[] = [];
  if (wordCountDelta > 0) {
    parts.push(`زادت ثروة التعبير بمقدار +${wordCountDelta} كلمة`);
  } else if (wordCountDelta === 0) {
    parts.push('حافظ الطفل على طول وصف متوازن');
  } else {
    parts.push(`أصبح التعبير أكثر تركيزاً (${lastAttempt.wordCount} كلمة)`);
  }

  if (stageDelta > 0) {
    parts.push(`وانتقل من المرحلة ${firstAttempt.stage} إلى المرحلة ${lastAttempt.stage}`);
  }

  if (pointsDelta > 0) {
    parts.push(`مع ارتفاع النقاط بمقدار +${pointsDelta} نقطة`);
  }

  return {
    hasComparison: true,
    firstAttempt,
    lastAttempt,
    wordCountDelta,
    pointsDelta,
    stageDelta,
    summaryText: `${parts.join('، ')}.`,
  };
}

export function buildProgressSummary(
  child: ChildProfile,
  attempts: ChildAttempt[],
): ProgressSummary {
  const totalAttempts = attempts.length;
  const completedSceneIds = Array.from(new Set(attempts.map((a) => a.sceneId)));
  const totalPoints = attempts.reduce((sum, item) => sum + item.pointsEarned, 0);

  const highestStageFromAttempts = attempts.reduce<ActivityStage>(
    (maxStage, item) => (item.stage > maxStage ? item.stage : maxStage),
    child.currentStage,
  );

  const averageWordCount =
    totalAttempts > 0
      ? Math.round(attempts.reduce((sum, item) => sum + item.wordCount, 0) / totalAttempts)
      : 0;

  return {
    totalAttempts,
    completedSceneIds,
    totalPoints,
    highestStageReached: highestStageFromAttempts,
    averageWordCount,
    achievements: computeAchievements(attempts),
    comparison: compareFirstAndLastAttempts(attempts),
  };
}

export function determineNextChildStage(
  currentStage: ActivityStage,
  completedSceneIds: string[],
): ActivityStage {
  if (currentStage === 1 && completedSceneIds.length >= 2) {
    return 2;
  }
  if (currentStage === 2 && completedSceneIds.length >= 4) {
    return 3;
  }
  return currentStage;
}

export interface SameSceneComparison {
  sceneId: string | null;
  sceneTitle: string;
  attemptCountForScene: number;
  hasPair: boolean;
  firstAttempt: ChildAttempt | null;
  lastAttempt: ChildAttempt | null;
  wordCountDelta: number;
  pointsDelta: number;
  summaryText: string;
}

export function compareSameSceneFirstAndLast(
  attempts: ChildAttempt[],
  preferredSceneId?: string,
): SameSceneComparison {
  if (attempts.length === 0) {
    return {
      sceneId: null,
      sceneTitle: '',
      attemptCountForScene: 0,
      hasPair: false,
      firstAttempt: null,
      lastAttempt: null,
      wordCountDelta: 0,
      pointsDelta: 0,
      summaryText: 'لا توجد محاولات مسجلة بعد.',
    };
  }

  const byScene = new Map<string, ChildAttempt[]>();
  const sortedAll = [...attempts].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  for (const attempt of sortedAll) {
    const list = byScene.get(attempt.sceneId) ?? [];
    list.push(attempt);
    byScene.set(attempt.sceneId, list);
  }

  let targetSceneId = preferredSceneId && byScene.has(preferredSceneId) ? preferredSceneId : '';
  if (!targetSceneId) {
    // Prefer the most recently attempted scene that has at least 2 attempts
    const multiScene = [...sortedAll]
      .reverse()
      .find((a) => (byScene.get(a.sceneId)?.length ?? 0) >= 2);
    targetSceneId = multiScene
      ? multiScene.sceneId
      : sortedAll[sortedAll.length - 1].sceneId;
  }

  const sceneAttempts = byScene.get(targetSceneId) ?? [];
  const firstAttempt = sceneAttempts[0] ?? null;
  const lastAttempt = sceneAttempts[sceneAttempts.length - 1] ?? null;
  const sceneTitle = firstAttempt?.sceneTitle ?? '';

  if (sceneAttempts.length < 2 || !firstAttempt || !lastAttempt) {
    return {
      sceneId: targetSceneId,
      sceneTitle,
      attemptCountForScene: sceneAttempts.length,
      hasPair: false,
      firstAttempt,
      lastAttempt,
      wordCountDelta: 0,
      pointsDelta: 0,
      summaryText:
        'توجد محاولة واحدة لهذا المشهد؛ اضغط «تحسين المحاولة» في شاشة النتيجة لإضافة محاولة ثانية ومقارنتهما هنا.',
    };
  }

  const wordCountDelta = lastAttempt.wordCount - firstAttempt.wordCount;
  const pointsDelta = lastAttempt.pointsEarned - firstAttempt.pointsEarned;

  const summaryParts: string[] = [];
  if (wordCountDelta > 0) {
    summaryParts.push(`زادت التفاصيل بمقدار +${wordCountDelta} كلمة`);
  } else if (wordCountDelta === 0) {
    summaryParts.push(`ثبات في الطول (${lastAttempt.wordCount} كلمة)`);
  } else {
    summaryParts.push(`تركيز أكبر في الصياغة (${lastAttempt.wordCount} كلمة)`);
  }

  if (pointsDelta > 0) {
    summaryParts.push(`وارتفعت النقاط بمقدار +${pointsDelta}`);
  } else if (pointsDelta === 0) {
    summaryParts.push(`واستقرت النقاط عند ${lastAttempt.pointsEarned}`);
  }

  return {
    sceneId: targetSceneId,
    sceneTitle,
    attemptCountForScene: sceneAttempts.length,
    hasPair: true,
    firstAttempt,
    lastAttempt,
    wordCountDelta,
    pointsDelta,
    summaryText: `${summaryParts.join('، ')}.`,
  };
}
