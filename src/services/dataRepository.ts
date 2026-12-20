import { INITIAL_DEMO_STATE } from '../data/mockData';
import { AppDatabaseState, AuditLogEntry, UserRole } from '../types';

export const STORAGE_KEY = 'spenta_discipline_state_v2';
const LEGACY_STORAGE_KEY = 'spenta_discipline_state_v1';

/**
 * DataRepository abstracts persistence so Phase 1 uses localStorage
 * and Phase 2 can swap these methods to REST API / SQL / Firebase calls
 * without rewriting UI components.
 */
export const DataRepository = {
  loadState(): AppDatabaseState {
    try {
      const rawV2 = localStorage.getItem(STORAGE_KEY);
      if (rawV2) {
        const parsed = JSON.parse(rawV2) as Partial<AppDatabaseState>;
        const mergedSettings = {
          ...INITIAL_DEMO_STATE.settings,
          ...(parsed.settings ?? {}),
        };
        if (mergedSettings.address.includes('No. 48')) {
          mergedSettings.address = INITIAL_DEMO_STATE.settings.address;
          mergedSettings.city = INITIAL_DEMO_STATE.settings.city;
        }
        const mergedUsers = (parsed.users ?? INITIAL_DEMO_STATE.users).map((u) => {
          if (u.username === 'walikelas.9a' || u.username === 'walikelas') {
            return { ...u, username: 'walikelas.spenta' };
          }
          if (u.username === 'guru.pelapor') {
            return { ...u, username: 'guru.mapel' };
          }
          return u;
        });
        return {
          ...structuredClone(INITIAL_DEMO_STATE),
          ...parsed,
          users: mergedUsers,
          settings: mergedSettings,
        };
      }

      const rawLegacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (rawLegacy) {
        const parsed = JSON.parse(rawLegacy) as Partial<AppDatabaseState>;
        const mergedSettings = {
          ...INITIAL_DEMO_STATE.settings,
          ...(parsed.settings ?? {}),
        };
        if (mergedSettings.address.includes('No. 48')) {
          mergedSettings.address = INITIAL_DEMO_STATE.settings.address;
          mergedSettings.city = INITIAL_DEMO_STATE.settings.city;
        }
        const mergedUsers = (parsed.users ?? INITIAL_DEMO_STATE.users).map((u) => {
          if (u.username === 'walikelas.9a' || u.username === 'walikelas') {
            return { ...u, username: 'walikelas.spenta' };
          }
          if (u.username === 'guru.pelapor') {
            return { ...u, username: 'guru.mapel' };
          }
          return u;
        });
        const migratedStudents = (parsed.students ?? INITIAL_DEMO_STATE.students).map((s) =>
          s.status === 'Dalam Pembinaan' ? { ...s, status: 'Aktif' as const } : s
        );
        const migrated: AppDatabaseState = {
          ...structuredClone(INITIAL_DEMO_STATE),
          users: mergedUsers,
          students: migratedStudents,
          classes: parsed.classes ?? INITIAL_DEMO_STATE.classes,
          teachers: parsed.teachers ?? INITIAL_DEMO_STATE.teachers,
          rules: parsed.rules ?? INITIAL_DEMO_STATE.rules,
          settings: mergedSettings,
          violations: [],
          positiveRecords: [],
          coachings: [],
          counselings: [],
          summons: [],
          auditLogs: [],
        };
        this.saveState(migrated);
        return migrated;
      }

      return structuredClone(INITIAL_DEMO_STATE);
    } catch {
      return structuredClone(INITIAL_DEMO_STATE);
    }
  },

  saveState(state: AppDatabaseState): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in sandboxed frames
    }
  },

  resetToDemo(): AppDatabaseState {
    const fresh = structuredClone(INITIAL_DEMO_STATE);
    this.saveState(fresh);
    return fresh;
  },

  createAuditEntry(
    actorName: string,
    actorRole: UserRole,
    action: string,
    module: string,
    details: string
  ): AuditLogEntry {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    return {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp,
      actorName,
      actorRole,
      action,
      module,
      details,
    };
  },
};
