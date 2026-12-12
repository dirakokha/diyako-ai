import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { seedPermissions, type PermissionItem } from '../data/demoData';

export type AutonomyLevel = 'observe' | 'suggest' | 'act';

interface PermissionsContextValue {
  permissions: PermissionItem[];
  setEnabled: (id: string, next: boolean) => void;
  revokeAll: () => void;
  autonomy: AutonomyLevel;
  setAutonomy: (level: AutonomyLevel) => void;
  usageLog: Array<{ id: string; permissionId: string; at: number; granted: boolean }>;
  logUsage: (permissionId: string, granted: boolean) => void;
}

const PermissionsContext = createContext<PermissionsContextValue | null>(null);

export function PermissionsProvider({ children }: { children: ReactNode }) {
  const [permissions, setPermissions] = useState<PermissionItem[]>(seedPermissions);
  const [autonomy, setAutonomy] = useState<AutonomyLevel>('suggest');
  const [usageLog, setUsageLog] = useState<Array<{ id: string; permissionId: string; at: number; granted: boolean }>>([
    { id: 'u1', permissionId: 'p3', at: Date.now() - 40 * 60_000, granted: true },
    { id: 'u2', permissionId: 'p6', at: Date.now() - 18 * 60_000, granted: true },
    { id: 'u3', permissionId: 'p1', at: Date.now() - 2 * 3_600_000, granted: true },
  ]);

  const logUsage = useCallback((permissionId: string, granted: boolean) => {
    setUsageLog((prev) => [
      { id: `u-${Date.now()}`, permissionId, at: Date.now(), granted },
      ...prev.slice(0, 11),
    ]);
  }, []);

  const setEnabled = useCallback(
    (id: string, next: boolean) => {
      setPermissions((prev) =>
        prev.map((perm) =>
          perm.id === id
            ? { ...perm, enabled: next, lastUsed: next ? Date.now() : perm.lastUsed, usage: perm.usage + (next ? 1 : 0) }
            : perm,
        ),
      );
      logUsage(id, next);
    },
    [logUsage],
  );

  const revokeAll = useCallback(() => {
    setPermissions((prev) => prev.map((perm) => ({ ...perm, enabled: false })));
  }, []);

  const value = useMemo(
    () => ({ permissions, setEnabled, revokeAll, autonomy, setAutonomy, usageLog, logUsage }),
    [permissions, setEnabled, revokeAll, autonomy, usageLog, logUsage],
  );

  return <PermissionsContext.Provider value={value}>{children}</PermissionsContext.Provider>;
}

export function usePermissions(): PermissionsContextValue {
  const ctx = useContext(PermissionsContext);
  if (!ctx) throw new Error('usePermissions must be used inside PermissionsProvider');
  return ctx;
}
