import { useCallback, useEffect, useState } from 'react';
import { createSampleSessions, DEFAULT_SETTINGS } from '../data/sampleData';
import { StudySession, StudySettings } from '../types';

const SESSIONS_KEY = 'studysprint_sessions_v1';
const SETTINGS_KEY = 'studysprint_settings_v1';

function loadSessions(): StudySession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) {
      const sample = createSampleSessions();
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(sample));
      return sample;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // Fallback to sample data if storage is unavailable or corrupted
  }
  return createSampleSessions();
}

function loadSettings(): StudySettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(DEFAULT_SETTINGS));
      return DEFAULT_SETTINGS;
    }
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        subjects: Array.isArray(parsed.subjects) && parsed.subjects.length > 0
          ? parsed.subjects
          : DEFAULT_SETTINGS.subjects,
      };
    }
  } catch {
    // Fallback to default settings
  }
  return DEFAULT_SETTINGS;
}

export function useStudyData() {
  const [sessions, setSessions] = useState<StudySession[]>(loadSessions);
  const [settings, setSettings] = useState<StudySettings>(loadSettings);

  useEffect(() => {
    try {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [sessions]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [settings]);

  const addSession = useCallback(
    (input: Omit<StudySession, 'id' | 'createdAt'>) => {
      const newSession: StudySession = {
        ...input,
        id: `session-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
      };
      setSessions((prev) => [newSession, ...prev]);

      // Automatically include newly entered custom subject in settings list
      setSettings((prev) => {
        if (prev.subjects.includes(input.subject)) return prev;
        return { ...prev, subjects: [...prev.subjects, input.subject] };
      });
      return newSession;
    },
    []
  );

  const updateSession = useCallback(
    (id: string, updates: Omit<StudySession, 'id' | 'createdAt'>) => {
      setSessions((prev) =>
        prev.map((session) =>
          session.id === id ? { ...session, ...updates } : session
        )
      );
      setSettings((prev) => {
        if (prev.subjects.includes(updates.subject)) return prev;
        return { ...prev, subjects: [...prev.subjects, updates.subject] };
      });
    },
    []
  );

  const deleteSession = useCallback((id: string) => {
    setSessions((prev) => prev.filter((session) => session.id !== id));
  }, []);

  const updateSettings = useCallback((partial: Partial<StudySettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const addSubject = useCallback((subjectName: string) => {
    const trimmed = subjectName.trim();
    if (!trimmed) return false;
    let added = false;
    setSettings((prev) => {
      const exists = prev.subjects.some(
        (s) => s.toLowerCase() === trimmed.toLowerCase()
      );
      if (exists) return prev;
      added = true;
      return { ...prev, subjects: [...prev.subjects, trimmed] };
    });
    return added;
  }, []);

  const removeSubject = useCallback((subjectName: string) => {
    setSettings((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s !== subjectName),
    }));
  }, []);

  const resetToSampleData = useCallback(() => {
    const sample = createSampleSessions();
    setSessions(sample);
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const clearAllData = useCallback(() => {
    setSessions([]);
  }, []);

  const importBackup = useCallback(
    (data: { sessions: StudySession[]; settings?: Partial<StudySettings> }) => {
      if (!Array.isArray(data.sessions)) {
        throw new Error('Invalid backup format: missing sessions array.');
      }
      const validSessions: StudySession[] = data.sessions.filter(
        (s) =>
          s &&
          typeof s.date === 'string' &&
          typeof s.subject === 'string' &&
          typeof s.durationMinutes === 'number' &&
          s.durationMinutes > 0 &&
          typeof s.confidence === 'number' &&
          s.confidence >= 1 &&
          s.confidence <= 5
      );
      if (validSessions.length === 0 && data.sessions.length > 0) {
        throw new Error('No valid study sessions found in backup file.');
      }
      setSessions(validSessions);
      if (data.settings && typeof data.settings === 'object') {
        setSettings((prev) => ({
          ...prev,
          ...data.settings,
          subjects:
            Array.isArray(data.settings?.subjects) && data.settings.subjects.length > 0
              ? data.settings.subjects
              : prev.subjects,
        }));
      }
      return validSessions.length;
    },
    []
  );

  return {
    sessions,
    settings,
    addSession,
    updateSession,
    deleteSession,
    updateSettings,
    addSubject,
    removeSubject,
    resetToSampleData,
    clearAllData,
    importBackup,
  };
}
