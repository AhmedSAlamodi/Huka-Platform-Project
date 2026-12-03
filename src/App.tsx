import { useEffect, useMemo, useRef, useState } from 'react';
import { BackendTestPanel } from './components/BackendTestPanel.tsx';
import { FeedbackView } from './components/FeedbackView.tsx';
import { InteractiveBackground } from './components/InteractiveBackground.tsx';
import { OnboardingView } from './components/OnboardingView.tsx';
import { ParentDashboardView } from './components/ParentDashboardView.tsx';
import { PracticeView } from './components/PracticeView.tsx';
import {
  OfflineIndicator,
  PWAEngagementBanner,
} from './components/PWAEngagementBanner.tsx';
import { ScenesLibraryView } from './components/ScenesLibraryView.tsx';
import { TopBar, type HukaScreen } from './components/TopBar.tsx';
import { SCENES_LIBRARY } from './data/scenes.ts';
import { buildProgressSummary } from './logic/progress.ts';
import {
  loadHukaState,
  mergeRemoteAttemptsIntoState,
  resetToDemoState,
  saveHukaState,
  updateChildProfileInState,
} from './logic/storage.ts';
import { fetchRemoteAttempts } from './services/analysisService.ts';
import type { ChildAttempt, HukaAppState, SceneActivity } from './types/huka.ts';

export default function App() {
  const [appState, setAppState] = useState<HukaAppState>(() => loadHukaState());
  const [currentScreen, setCurrentScreen] = useState<HukaScreen>('onboarding');
  const [hasStarted, setHasStarted] = useState<boolean>(false);
  const [selectedScene, setSelectedScene] = useState<SceneActivity>(SCENES_LIBRARY[0]);
  const [practiceDraftText, setPracticeDraftText] = useState<string>('');
  const [practiceSessionKey, setPracticeSessionKey] = useState<number>(0);
  const [latestAttempt, setLatestAttempt] = useState<ChildAttempt | null>(null);
  const [isParentUnlocked, setIsParentUnlocked] = useState<boolean>(false);
  const skipRemoteSyncRef = useRef<boolean>(false);

  useEffect(() => {
    let active = true;
    if (skipRemoteSyncRef.current) {
      return () => {
        active = false;
      };
    }

    fetchRemoteAttempts().then((res) => {
      if (!active || !res.ok || !res.supabaseConfigured || res.attempts.length === 0) {
        return;
      }
      setAppState((prev) => mergeRemoteAttemptsIntoState(prev, res.attempts));
    });

    return () => {
      active = false;
    };
  }, [currentScreen, isParentUnlocked]);

  const progressSummary = useMemo(
    () => buildProgressSummary(appState.child, appState.attempts),
    [appState.child, appState.attempts],
  );

  const unlockedAchievementsCount = useMemo(
    () => progressSummary.achievements.filter((a) => a.unlocked).length,
    [progressSummary.achievements],
  );

  function goToScreen(screen: HukaScreen) {
    setCurrentScreen(screen);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function handleStartChildJourney(name: string, age: number) {
    const isSameChild = appState.child.name === name && appState.child.age === age;
    const isSwitchingFromDemoChild =
      appState.child.id === 'child-demo-1' && name !== appState.child.name;

    if (isSameChild) {
      setHasStarted(true);
      goToScreen('library');
      return;
    }

    if (isSwitchingFromDemoChild) {
      skipRemoteSyncRef.current = true;
      const newChildState: HukaAppState = {
        child: {
          id: `child-${Date.now()}`,
          name,
          age,
          currentStage: 1,
          createdAt: new Date().toISOString(),
        },
        attempts: [],
      };
      saveHukaState(newChildState);
      setAppState(newChildState);
      setLatestAttempt(null);
      setHasStarted(true);
      goToScreen('library');
      return;
    }

    const updated = updateChildProfileInState(appState, { name, age });
    setAppState(updated);
    setHasStarted(true);
    goToScreen('library');
  }

  function handleSelectScene(scene: SceneActivity, initialText = '') {
    setSelectedScene(scene);
    setPracticeDraftText(initialText);
    setPracticeSessionKey((prev) => prev + 1);
    setHasStarted(true);
    goToScreen('practice');
  }

  function handleImproveAttempt(attempt: ChildAttempt) {
    const scene =
      SCENES_LIBRARY.find((s) => s.id === attempt.sceneId) ?? selectedScene;
    handleSelectScene(scene, attempt.text);
  }

  function handleCompleteAttempt(nextState: HukaAppState, attempt: ChildAttempt) {
    skipRemoteSyncRef.current = false;
    setAppState(nextState);
    setLatestAttempt(attempt);
    goToScreen('feedback');
  }

  function handleStartNewChild() {
    skipRemoteSyncRef.current = true;
    const freshState: HukaAppState = {
      child: {
        id: `child-${Date.now()}`,
        name: '',
        age: 9,
        currentStage: 1,
        createdAt: new Date().toISOString(),
      },
      attempts: [],
    };
    saveHukaState(freshState);
    setAppState(freshState);
    setHasStarted(false);
    setLatestAttempt(null);
    goToScreen('onboarding');
  }

  function handleTopBarNavigate(screen: HukaScreen) {
    if (screen === 'library' && !appState.child.name.trim()) {
      goToScreen('onboarding');
      return;
    }
    if (screen === 'library') {
      setHasStarted(true);
    }
    goToScreen(screen);
  }

  async function handleRefreshFromDatabase(): Promise<boolean> {
    const res = await fetchRemoteAttempts();
    if (!res.ok || !res.supabaseConfigured) {
      return false;
    }
    if (res.attempts.length > 0) {
      skipRemoteSyncRef.current = false;
      setAppState((prev) => mergeRemoteAttemptsIntoState(prev, res.attempts));
    }
    return true;
  }

  return (
    <div dir="rtl" className="relative min-h-screen text-[#182230] flex flex-col">
      <InteractiveBackground />

      <div className="relative z-10 flex-1 flex flex-col">
        <TopBar
          currentScreen={currentScreen}
          child={appState.child}
          totalPoints={progressSummary.totalPoints}
          unlockedAchievementsCount={unlockedAchievementsCount}
          hasStarted={hasStarted && Boolean(appState.child.name.trim())}
          onNavigate={handleTopBarNavigate}
        />

        <main className="flex-1">
          <PWAEngagementBanner />

          {currentScreen === 'onboarding' && (
          <OnboardingView
            initialChild={appState.child}
            onStartChildJourney={handleStartChildJourney}
          />
        )}

        {currentScreen === 'library' && (
          <ScenesLibraryView
            child={appState.child}
            attempts={appState.attempts}
            completedSceneIds={progressSummary.completedSceneIds}
            onSelectScene={(scene) => handleSelectScene(scene, '')}
          />
        )}

        {currentScreen === 'practice' && (
          <PracticeView
            key={`${selectedScene.id}-${practiceSessionKey}`}
            appState={appState}
            scene={selectedScene}
            initialText={practiceDraftText}
            onBackToLibrary={() => goToScreen('library')}
            onCompleteAttempt={handleCompleteAttempt}
          />
        )}

        {currentScreen === 'feedback' && latestAttempt && (
          <FeedbackView
            attempt={latestAttempt}
            childName={appState.child.name}
            onImproveAttempt={() => handleImproveAttempt(latestAttempt)}
            onOpenNextScene={(scene) => handleSelectScene(scene, '')}
            onBackToLibrary={() => goToScreen('library')}
            onOpenParentDashboard={() => goToScreen('parent')}
          />
        )}

        {currentScreen === 'parent' && (
          <ParentDashboardView
            appState={appState}
            isUnlocked={isParentUnlocked}
            onUnlock={() => setIsParentUnlocked(true)}
            onResetToDemo={() => {
              const demoState = resetToDemoState();
              setAppState(demoState);
              setHasStarted(true);
            }}
            onStartNewChild={handleStartNewChild}
            onRefreshFromDatabase={handleRefreshFromDatabase}
          />
        )}

        {currentScreen === 'tester' && (
          <BackendTestPanel
            appState={appState}
            onUpdateState={(nextState) => {
              setAppState(nextState);
              setHasStarted(true);
            }}
          />
        )}
        </main>
      </div>

      <OfflineIndicator />
    </div>
  );
}
