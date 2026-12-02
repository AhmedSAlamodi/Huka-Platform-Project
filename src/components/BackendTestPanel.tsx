import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Loader2,
  Play,
  Server,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { SCENES_LIBRARY } from '../data/scenes.ts';
import { runLogicSelfTests } from '../logic/selfTests.ts';
import { countWords } from '../logic/validation.ts';
import { analyzeAndSaveAttempt } from '../services/analysisService.ts';
import type { AnalyzeAttemptApiResponse, HukaAppState } from '../types/huka.ts';

interface BackendTestPanelProps {
  appState: HukaAppState;
  onUpdateState: (nextState: HukaAppState) => void;
}

interface TestRunResult {
  status: 'idle' | 'running' | 'passed' | 'failed';
  headline: string;
  details: string[];
}

const INITIAL_RESULT: TestRunResult = {
  status: 'idle',
  headline: 'جاهز للاختبار',
  details: [],
};

const SHORT_SAMPLE = 'أطفال تحت شجرة خضراء';
const VALID_SAMPLE =
  'يجلس طفلان تحت شجرة خضراء كبيرة في حديقة مشمسة يقرآن كتاباً مصوراً، وبجانبهما عصفور يغرد وقط صغير يراقب فراشة ملونة.';

export function BackendTestPanel({ appState, onUpdateState }: BackendTestPanelProps) {
  const [health, setHealth] = useState<{
    checked: boolean;
    ok: boolean;
    model?: string;
    aiConfigured?: boolean;
  }>({ checked: false, ok: false });

  const [shortTest, setShortTest] = useState<TestRunResult>(INITIAL_RESULT);
  const [validTest, setValidTest] = useState<TestRunResult>(INITIAL_RESULT);
  const [fallbackTest, setFallbackTest] = useState<TestRunResult>(INITIAL_RESULT);
  const [logicResults] = useState(() => runLogicSelfTests());

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => res.json())
      .then((data: { ok?: boolean; model?: string; aiConfigured?: boolean }) => {
        if (!active) return;
        setHealth({
          checked: true,
          ok: Boolean(data.ok),
          model: data.model,
          aiConfigured: Boolean(data.aiConfigured),
        });
      })
      .catch(() => {
        if (!active) return;
        setHealth({ checked: true, ok: false });
      });
    return () => {
      active = false;
    };
  }, []);

  const targetScene = SCENES_LIBRARY[0];
  const effectiveState: HukaAppState = appState.child.name.trim()
    ? appState
    : {
        ...appState,
        child: {
          ...appState.child,
          name: 'مختبر',
          age: 10,
        },
      };

  async function runShortAnswerBackendTest() {
    setShortTest({ status: 'running', headline: 'جاري إرسال نص قصير إلى /api/analyze...', details: [] });
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          age: effectiveState.child.age,
          sceneId: targetScene.id,
          sceneTitle: targetScene.title,
          scenePrompt: targetScene.promptQuestion,
          text: SHORT_SAMPLE,
          childName: effectiveState.child.name,
        }),
      });
      const payload = (await response.json()) as AnalyzeAttemptApiResponse;
      const rejectedCleanly = response.status === 400 && !payload.ok && payload.errorCode === 'VALIDATION_ERROR';

      setShortTest({
        status: rejectedCleanly ? 'passed' : 'failed',
        headline: rejectedCleanly
          ? `نجح الرفض من الخادم (HTTP ${response.status})`
          : `استجابة غير متوقعة (HTTP ${response.status})`,
        details: [
          `النص المرسل: «${SHORT_SAMPLE}» (${countWords(SHORT_SAMPLE)} كلمات)`,
          `رسالة الخادم: ${!payload.ok ? payload.message : 'تم القبول بالخطأ'}`,
        ],
      });
    } catch {
      setShortTest({
        status: 'failed',
        headline: 'تعذر الوصول إلى /api/analyze',
        details: ['تأكد من تشغيل خادم Express على المنفذ 3000.'],
      });
    }
  }

  async function runValidAnswerBackendTest() {
    setValidTest({ status: 'running', headline: 'جاري اختبار /api/analyze وحفظ النتيجة...', details: [] });
    const outcome = await analyzeAndSaveAttempt({
      state: effectiveState,
      sceneId: targetScene.id,
      answerText: VALID_SAMPLE,
      inputMethod: 'text',
    });

    if (!outcome.ok || !outcome.attempt || !outcome.nextState) {
      setValidTest({
        status: 'failed',
        headline: 'فشل الاختبار',
        details: [outcome.validationError ?? 'خطأ غير متوقع'],
      });
      return;
    }

    onUpdateState(outcome.nextState);
    const { analysis } = outcome.attempt;
    const sourceLabel = analysis.usedFallback
      ? `البديل الآمن (${analysis.fallbackReason ?? 'تعذر الاتصال'})`
      : 'Gemini AI على الخادم';

    setValidTest({
      status: 'passed',
      headline: `تم التحليل والحفظ (${analysis.usedFallback ? 'Fallback' : 'Gemini'})`,
      details: [
        `المصدر: ${sourceLabel}`,
        `clarityRating: ${analysis.clarityRating}`,
        `strengths: ${analysis.strengths}`,
        `improvementTip: ${analysis.improvementTip}`,
        `nextActivityId: ${analysis.nextActivityId} · earnedPoints: +${analysis.earnedPoints}`,
        `إجمالي المحاولات المحفوظة الآن: ${outcome.nextState.attempts.length}`,
      ],
    });
  }

  async function runSimulatedFailureTest() {
    setFallbackTest({ status: 'running', headline: 'جاري محاكاة تعطل الذكاء الاصطناعي...', details: [] });
    const outcome = await analyzeAndSaveAttempt({
      state: effectiveState,
      sceneId: targetScene.id,
      answerText: VALID_SAMPLE,
      inputMethod: 'text',
      simulateFailure: true,
    });

    if (!outcome.ok || !outcome.attempt || !outcome.nextState) {
      setFallbackTest({
        status: 'failed',
        headline: 'فشل تفعيل البديل الآمن',
        details: [outcome.validationError ?? 'خطأ غير متوقع'],
      });
      return;
    }

    onUpdateState(outcome.nextState);
    const { analysis } = outcome.attempt;

    setFallbackTest({
      status: analysis.usedFallback ? 'passed' : 'failed',
      headline: 'نجح البديل الآمن وحفظ المحاولة دون ضياع',
      details: [
        `سبب التبديل: ${analysis.fallbackReason ?? 'محاكاة تعطل'}`,
        `clarityRating: ${analysis.clarityRating}`,
        `nextActivityId: ${analysis.nextActivityId} · earnedPoints: +${analysis.earnedPoints}`,
        `إجمالي المحاولات المحفوظة الآن: ${outcome.nextState.attempts.length}`,
      ],
    });
  }

  async function runAllTests() {
    await runShortAnswerBackendTest();
    await runValidAnswerBackendTest();
  }

  const logicPassedCount = logicResults.filter((r) => r.passed).length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-7 space-y-6">
      {/* Header & Server Health */}
      <section className="bg-white/92 ring-1 ring-slate-900/[0.05] shadow-[0_6px_26px_rgba(15,23,42,0.04)] rounded-[28px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-slate-900">
            اختبار الباك اند والمنطق
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Server className="w-4 h-4 text-[#0EA5E9]" aria-hidden="true" />
              <span>
                الخادم:{' '}
                {!health.checked
                  ? 'جاري الفحص...'
                  : health.ok
                    ? `متصل (${health.model ?? 'gemini-4-hydrogen'})`
                    : 'غير متصل'}
              </span>
            </span>
            <span className="text-slate-300" aria-hidden="true">|</span>
            <span>
              مفتاح Gemini على الخادم:{' '}
              {health.aiConfigured ? 'مضبوط' : 'غير مضبوط (سيعمل البديل الآمن)'}
            </span>
            <span className="text-slate-300" aria-hidden="true">|</span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Database className="w-4 h-4 text-[#10B981]" aria-hidden="true" />
              <span>المحاولات المحفوظة: {appState.attempts.length}</span>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={runAllTests}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold transition-colors cursor-pointer shrink-0"
        >
          <Play className="w-4 h-4" aria-hidden="true" />
          <span>تشغيل اختبار المسار الكامل</span>
        </button>
      </section>

      {/* 3 Direct Backend Tests */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Test 1: Short Answer (<10 words) */}
        <TestCard
          title="1. إجابة قصيرة (< 10 كلمات)"
          buttonLabel="اختبار الرفض (HTTP 400)"
          icon={<XCircle className="w-4 h-4 text-[#F97316]" aria-hidden="true" />}
          buttonClass="bg-[#F97316] hover:bg-orange-600 text-white"
          result={shortTest}
          onRun={runShortAnswerBackendTest}
        />

        {/* Test 2: Valid Answer (>=10 words) */}
        <TestCard
          title="2. إجابة صالحة (≥ 10 كلمات)"
          buttonLabel="اختبار /api/analyze"
          icon={<Sparkles className="w-4 h-4 text-[#0EA5E9]" aria-hidden="true" />}
          buttonClass="bg-[#0EA5E9] hover:bg-sky-600 text-white"
          result={validTest}
          onRun={runValidAnswerBackendTest}
        />

        {/* Test 3: Simulated AI Failure */}
        <TestCard
          title="3. محاكاة تعطل الذكاء الاصطناعي"
          buttonLabel="اختبار البديل الآمن + الحفظ"
          icon={<ShieldAlert className="w-4 h-4 text-[#10B981]" aria-hidden="true" />}
          buttonClass="bg-[#10B981] hover:bg-emerald-600 text-white"
          result={fallbackTest}
          onRun={runSimulatedFailureTest}
        />
      </section>

      {/* Automated Logic Unit Checks Summary */}
      <section className="bg-white/92 ring-1 ring-slate-900/[0.05] shadow-[0_6px_26px_rgba(15,23,42,0.04)] rounded-[28px] p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">
            فحوصات قواعد التحقق والمنطق
          </h2>
          <span className="text-xs font-bold text-[#10B981] tabular-nums">
            {logicPassedCount} / {logicResults.length} ناجحة
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {logicResults.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200/80 bg-[#FFFDF9] px-3.5 py-2.5 flex items-start gap-2 text-xs"
            >
              {item.passed ? (
                <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <div className="font-bold text-slate-800">{item.name}</div>
                <div className="text-slate-500 mt-0.5 truncate">{item.details}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function TestCard({
  title,
  buttonLabel,
  icon,
  buttonClass,
  result,
  onRun,
}: {
  title: string;
  buttonLabel: string;
  icon: React.ReactNode;
  buttonClass: string;
  result: TestRunResult;
  onRun: () => void;
}) {
  const statusStyle =
    result.status === 'passed'
      ? 'border-emerald-200 bg-emerald-50/60 text-emerald-950'
      : result.status === 'failed'
        ? 'border-rose-200 bg-rose-50/70 text-rose-950'
        : 'border-slate-200/80 bg-[#FFFDF9] text-slate-700';

  return (
    <div className="bg-white/92 ring-1 ring-slate-900/[0.05] shadow-[0_6px_26px_rgba(15,23,42,0.04)] rounded-[24px] p-5 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          {icon}
          <span>{title}</span>
        </div>

        <button
          type="button"
          onClick={onRun}
          disabled={result.status === 'running'}
          className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-60 ${buttonClass}`}
        >
          {result.status === 'running' ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : null}
          <span>{buttonLabel}</span>
        </button>
      </div>

      <div className={`rounded-xl border p-3 text-xs space-y-1.5 ${statusStyle}`}>
        <div className="font-bold">{result.headline}</div>
        {result.details.length > 0 && (
          <ul className="space-y-1 text-[11px] leading-relaxed opacity-90">
            {result.details.map((line, idx) => (
              <li key={idx} className="break-words">
                • {line}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
