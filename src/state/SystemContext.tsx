import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { clamp, damp, randomBetween } from '../lib/utils';

export type LoadProfile = 'idle' | 'balanced' | 'stress';

export interface Telemetry {
  cpu: number;
  gpu: number;
  ramUsedGb: number;
  ramTotalGb: number;
  gpuTemp: number;
  cpuTemp: number;
  vramUsedGb: number;
  vramTotalGb: number;
  fanRpm: number;
  netDownKbps: number;
  netUpKbps: number;
  cores: number[];
}

export interface TelemetryContextValue {
  telemetry: Telemetry;
  history: Record<'cpu' | 'gpu' | 'ram' | 'gpuTemp', number[]>;
  profile: LoadProfile;
  setProfile: (profile: LoadProfile) => void;
  paused: boolean;
  setPaused: (paused: boolean) => void;
  uptimeSeconds: number;
  simulateAlert: () => void;
  alerting: boolean;
}

const SystemContext = createContext<TelemetryContextValue | null>(null);
const HISTORY = 60;
const CORE_COUNT = 16;

const PROFILES: Record<LoadProfile, { cpu: number; gpu: number; ram: number }> = {
  idle: { cpu: 9, gpu: 6, ram: 6.8 },
  balanced: { cpu: 38, gpu: 31, ram: 8.6 },
  stress: { cpu: 76, gpu: 82, ram: 11.9 },
};

function initialCores(level: number): number[] {
  return Array.from({ length: CORE_COUNT }, (_, i) => clamp(level + Math.sin(i * 1.7) * 6 + randomBetween(-3, 3), 2, 100));
}

const emptyHistory = () => ({
  cpu: Array.from({ length: HISTORY }, () => 30 + randomBetween(-6, 6)),
  gpu: Array.from({ length: HISTORY }, () => 26 + randomBetween(-6, 6)),
  ram: Array.from({ length: HISTORY }, () => 8 + randomBetween(-0.2, 0.2)),
  gpuTemp: Array.from({ length: HISTORY }, () => 48 + randomBetween(-2, 2)),
});

export function SystemProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<LoadProfile>('balanced');
  const [paused, setPaused] = useState(false);
  const [alerting, setAlerting] = useState(false);
  const [uptimeSeconds, setUptime] = useState(4 * 3600 + 27 * 60 + 12);
  const [history, setHistory] = useState(emptyHistory);
  const [telemetry, setTelemetry] = useState<Telemetry>({
    cpu: 38,
    gpu: 31,
    ramUsedGb: 8.6,
    ramTotalGb: 16,
    gpuTemp: 52,
    cpuTemp: 46,
    vramUsedGb: 3.2,
    vramTotalGb: 8,
    fanRpm: 1120,
    netDownKbps: 248,
    netUpKbps: 64,
    cores: initialCores(38),
  });

  const target = useRef(PROFILES.balanced);
  const alertUntil = useRef(0);

  useEffect(() => {
    target.current = PROFILES[profile];
  }, [profile]);

  const simulateAlert = () => {
    alertUntil.current = Date.now() + 9000;
    setAlerting(true);
    window.setTimeout(() => setAlerting(false), 9000);
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      setUptime((prev) => prev + 1);
      if (paused) return;
      const t = target.current;
      setTelemetry((prev) => {
        const stressed = Date.now() < alertUntil.current;
        const cpu = clamp(damp(prev.cpu, t.cpu + randomBetween(-4, 4), 1.4, 1), 2, 100);
        const gpu = clamp(damp(prev.gpu, (stressed ? 94 : t.gpu) + randomBetween(-4, 4), 1.4, 1), 1, 100);
        const ramUsed = clamp(damp(prev.ramUsedGb, t.ram + randomBetween(-0.1, 0.1), 0.8, 1), 4, 15.4);
        const gpuTemp = clamp(damp(prev.gpuTemp, stressed ? 84 : 40 + gpu * 0.42, 1.1, 1), 32, 92);
        const cpuTemp = clamp(damp(prev.cpuTemp, 38 + cpu * 0.38, 1.1, 1), 30, 88);
        return {
          cpu,
          gpu,
          ramUsedGb: ramUsed,
          ramTotalGb: 16,
          gpuTemp,
          cpuTemp,
          vramUsedGb: clamp(1.6 + (gpu / 100) * 5.8, 1.2, 7.8),
          vramTotalGb: 8,
          fanRpm: Math.round(clamp(900 + gpu * 16 + (stressed ? 280 : 0), 800, 2600)),
          netDownKbps: Math.max(8, prev.netDownKbps + randomBetween(-60, 60)),
          netUpKbps: Math.max(4, prev.netUpKbps + randomBetween(-24, 24)),
          cores: prev.cores.map((core, i) =>
            clamp(damp(core, cpu + Math.sin(i * 2.1 + Date.now() / 2400) * 18 + randomBetween(-8, 8), 2, 1), 1, 100),
          ),
        };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [paused]);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setHistory((prev) => ({
        cpu: [...prev.cpu.slice(1), telemetry.cpu],
        gpu: [...prev.gpu.slice(1), telemetry.gpu],
        ram: [...prev.ram.slice(1), telemetry.ramUsedGb],
        gpuTemp: [...prev.gpuTemp.slice(1), telemetry.gpuTemp],
      }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [paused, telemetry.cpu, telemetry.gpu, telemetry.ramUsedGb, telemetry.gpuTemp]);

  const value = useMemo(
    () => ({ telemetry, history, profile, setProfile, paused, setPaused, uptimeSeconds, simulateAlert, alerting }),
    [telemetry, history, profile, paused, uptimeSeconds, alerting],
  );

  return <SystemContext.Provider value={value}>{children}</SystemContext.Provider>;
}

export function useSystem(): TelemetryContextValue {
  const ctx = useContext(SystemContext);
  if (!ctx) throw new Error('useSystem must be used inside SystemProvider');
  return ctx;
}
