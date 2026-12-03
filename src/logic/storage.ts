import { createInitialDemoState } from '../data/demoData.ts';
import type { ChildAttempt, ChildProfile, HukaAppState } from '../types/huka.ts';
import { determineNextChildStage } from './progress.ts';

const STORAGE_KEY = 'huka_app_state_v1';

function hasLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function createFreshChildState(): HukaAppState {
  return {
    child: {
      id: `child-${Date.now()}`,
      name: '',
      age: 9,
      currentStage: 1,
      createdAt: new Date().toISOString(),
    },
    attempts: [],
  };
}

export function loadHukaState(): HukaAppState {
  if (!hasLocalStorage()) {
    return createFreshChildState();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createFreshChildState();
      saveHukaState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<HukaAppState>;
    if (!parsed.child || !Array.isArray(parsed.attempts)) {
      const fresh = createFreshChildState();
      saveHukaState(fresh);
      return fresh;
    }
    return {
      child: parsed.child,
      attempts: parsed.attempts,
    };
  } catch {
    return createFreshChildState();
  }
}

export function saveHukaState(state: HukaAppState): void {
  if (!hasLocalStorage()) {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota/storage errors in restricted environments
  }
}

export function updateChildProfileInState(
  state: HukaAppState,
  updates: Pick<ChildProfile, 'name' | 'age'>,
): HukaAppState {
  const nextState: HukaAppState = {
    ...state,
    child: {
      ...state.child,
      name: updates.name.trim(),
      age: updates.age,
    },
  };
  saveHukaState(nextState);
  return nextState;
}

export function appendAttemptToState(
  state: HukaAppState,
  attempt: ChildAttempt,
): HukaAppState {
  const nextAttempts = [...state.attempts, attempt];
  const completedSceneIds = Array.from(new Set(nextAttempts.map((a) => a.sceneId)));
  const nextStage = determineNextChildStage(state.child.currentStage, completedSceneIds);

  const nextState: HukaAppState = {
    child: {
      ...state.child,
      currentStage: nextStage,
    },
    attempts: nextAttempts,
  };

  saveHukaState(nextState);
  return nextState;
}

export function mergeRemoteAttemptsIntoState(
  state: HukaAppState,
  remoteAttempts: ChildAttempt[],
): HukaAppState {
  if (remoteAttempts.length === 0) {
    return state;
  }

  const seenIds = new Set(state.attempts.map((a) => a.id));
  const seenFingerprints = new Set(
    state.attempts.map((a) => `${a.sceneId}::${a.text.trim()}`),
  );

  const additions: ChildAttempt[] = [];
  for (const remote of remoteAttempts) {
    const fingerprint = `${remote.sceneId}::${remote.text.trim()}`;
    if (seenIds.has(remote.id) || seenFingerprints.has(fingerprint)) {
      continue;
    }
    seenIds.add(remote.id);
    seenFingerprints.add(fingerprint);
    additions.push(remote);
  }

  if (additions.length === 0) {
    return state;
  }

  const mergedAttempts = [...state.attempts, ...additions].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
  const completedSceneIds = Array.from(new Set(mergedAttempts.map((a) => a.sceneId)));
  const nextStage = determineNextChildStage(state.child.currentStage, completedSceneIds);

  const nextState: HukaAppState = {
    child: {
      ...state.child,
      currentStage: nextStage,
    },
    attempts: mergedAttempts,
  };

  saveHukaState(nextState);
  return nextState;
}

export function resetToDemoState(): HukaAppState {
  const seeded = createInitialDemoState();
  saveHukaState(seeded);
  return seeded;
}
