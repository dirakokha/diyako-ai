import type { MessageKey } from '../i18n/dictionary';

export type MemoryCategory = 'preference' | 'person' | 'project' | 'routine' | 'knowledge';

export interface MemoryNote {
  id: string;
  /** Seed notes resolve through the dictionary; user-created notes carry customText. */
  textKey?: MessageKey;
  customText?: string;
  category: MemoryCategory;
  importance: number; // 1..5
  pinned: boolean;
  createdAt: number;
  lastRecall: number | null;
  connections: string[];
}

const minute = 60_000;
const hour = 3_600_000;
const NOW = Date.now();

export const seedMemoryNotes: MemoryNote[] = [
  { id: 'm1', textKey: 'mem.m1', category: 'preference', importance: 4, pinned: true, createdAt: NOW - 42 * 24 * hour, lastRecall: NOW - 22 * minute, connections: ['m4', 'm3'] },
  { id: 'm2', textKey: 'mem.m2', category: 'project', importance: 5, pinned: true, createdAt: NOW - 9 * 24 * hour, lastRecall: NOW - 3 * hour, connections: ['m9', 'm6'] },
  { id: 'm3', textKey: 'mem.m3', category: 'routine', importance: 3, pinned: false, createdAt: NOW - 30 * 24 * hour, lastRecall: NOW - 5 * hour, connections: ['m7', 'm1'] },
  { id: 'm4', textKey: 'mem.m4', category: 'preference', importance: 4, pinned: false, createdAt: NOW - 27 * 24 * hour, lastRecall: NOW - 26 * hour, connections: ['m1'] },
  { id: 'm5', textKey: 'mem.m5', category: 'preference', importance: 3, pinned: true, createdAt: NOW - 14 * 24 * hour, lastRecall: NOW - 8 * minute, connections: ['m2', 'm9'] },
  { id: 'm6', textKey: 'mem.m6', category: 'routine', importance: 3, pinned: false, createdAt: NOW - 21 * 24 * hour, lastRecall: NOW - 2 * 24 * hour, connections: ['m2', 'm3'] },
  { id: 'm7', textKey: 'mem.m7', category: 'preference', importance: 2, pinned: false, createdAt: NOW - 11 * 24 * hour, lastRecall: NOW - 4 * 24 * hour, connections: ['m3'] },
  { id: 'm8', textKey: 'mem.m8', category: 'knowledge', importance: 5, pinned: false, createdAt: NOW - 6 * 24 * hour, lastRecall: NOW - 40 * minute, connections: ['m1', 'm5'] },
  { id: 'm9', textKey: 'mem.m9', category: 'project', importance: 4, pinned: false, createdAt: NOW - 2 * 24 * hour, lastRecall: NOW - 12 * minute, connections: ['m2', 'm5'] },
];

export type ActivityType = 'command' | 'memory' | 'system' | 'voice' | 'security';
export type ActivityStatus = 'done' | 'running' | 'pending' | 'failed';

export interface ActivityEvent {
  id: string;
  titleKey: MessageKey;
  type: ActivityType;
  status: ActivityStatus;
  time: number;
  durationMs: number;
  steps: number;
}

export const seedActivity: ActivityEvent[] = [
  { id: 'a1', titleKey: 'act.a1', type: 'system', status: 'done', time: NOW - 2 * minute, durationMs: 1840, steps: 4 },
  { id: 'a2', titleKey: 'act.a2', type: 'memory', status: 'done', time: NOW - 8 * minute, durationMs: 420, steps: 2 },
  { id: 'a3', titleKey: 'act.a3', type: 'command', status: 'done', time: NOW - 21 * minute, durationMs: 3260, steps: 6 },
  { id: 'a4', titleKey: 'act.a4', type: 'security', status: 'pending', time: NOW - 34 * minute, durationMs: 0, steps: 1 },
  { id: 'a5', titleKey: 'act.a5', type: 'memory', status: 'done', time: NOW - 55 * minute, durationMs: 2100, steps: 3 },
  { id: 'a6', titleKey: 'act.a6', type: 'memory', status: 'done', time: NOW - 76 * minute, durationMs: 980, steps: 3 },
  { id: 'a7', titleKey: 'act.a7', type: 'voice', status: 'done', time: NOW - 2 * hour, durationMs: 5400, steps: 2 },
  { id: 'a8', titleKey: 'act.a8', type: 'security', status: 'done', time: NOW - 3 * hour, durationMs: 640, steps: 2 },
  { id: 'a9', titleKey: 'act.a9', type: 'command', status: 'running', time: NOW - 11 * minute, durationMs: 0, steps: 5 },
  { id: 'a10', titleKey: 'act.a10', type: 'system', status: 'done', time: NOW - 5 * hour, durationMs: 310, steps: 1 },
  { id: 'a11', titleKey: 'act.a11', type: 'system', status: 'failed', time: NOW - 26 * hour, durationMs: 1200, steps: 2 },
  { id: 'a12', titleKey: 'act.a12', type: 'memory', status: 'done', time: NOW - 28 * hour, durationMs: 280, steps: 1 },
];

export type PermissionRisk = 'low' | 'medium' | 'high';

export interface PermissionItem {
  id: string;
  titleKey: MessageKey;
  descKey: MessageKey;
  risk: PermissionRisk;
  enabled: boolean;
  lastUsed: number | null;
  usage: number;
}

export const seedPermissions: PermissionItem[] = [
  { id: 'p1', titleKey: 'ctrl.p1', descKey: 'ctrl.p1d', risk: 'medium', enabled: true, lastUsed: NOW - 2 * hour, usage: 34 },
  { id: 'p2', titleKey: 'ctrl.p2', descKey: 'ctrl.p2d', risk: 'high', enabled: false, lastUsed: NOW - 3 * 24 * hour, usage: 6 },
  { id: 'p3', titleKey: 'ctrl.p3', descKey: 'ctrl.p3d', risk: 'medium', enabled: true, lastUsed: NOW - 40 * minute, usage: 58 },
  { id: 'p4', titleKey: 'ctrl.p4', descKey: 'ctrl.p4d', risk: 'high', enabled: false, lastUsed: null, usage: 0 },
  { id: 'p5', titleKey: 'ctrl.p5', descKey: 'ctrl.p5d', risk: 'high', enabled: false, lastUsed: NOW - 6 * 24 * hour, usage: 3 },
  { id: 'p6', titleKey: 'ctrl.p6', descKey: 'ctrl.p6d', risk: 'low', enabled: true, lastUsed: NOW - 18 * minute, usage: 121 },
];

export interface RoutineItem {
  id: string;
  title: { fa: string; en: string };
  schedule: { fa: string; en: string };
  active: boolean;
}

export const routines: RoutineItem[] = [
  { id: 'r1', title: { fa: 'خلاصهٔ صبحگاهی', en: 'Morning briefing' }, schedule: { fa: 'هر روز · ۰۸:۰۰', en: 'Daily · 08:00' }, active: true },
  { id: 'r2', title: { fa: 'بازبینی حافظه', en: 'Memory review' }, schedule: { fa: 'هر شب · ۲۱:۳۰', en: 'Nightly · 21:30' }, active: true },
  { id: 'r3', title: { fa: 'گزارش سامانه', en: 'System report' }, schedule: { fa: 'جمعه‌ها · ۱۷:۰۰', en: 'Fridays · 17:00' }, active: false },
];

export interface QueueItem {
  id: string;
  title: { fa: string; en: string };
  state: 'queued' | 'ready' | 'blocked';
  risk: PermissionRisk;
}

export const seedQueue: QueueItem[] = [
  { id: 'q1', title: { fa: 'بازبینی پیش‌نویس طرح جید', en: 'Review Jade proposal draft' }, state: 'ready', risk: 'low' },
  { id: 'q2', title: { fa: 'همگام‌سازی یادداشت‌های تازه', en: 'Sync new memory notes' }, state: 'queued', risk: 'low' },
  { id: 'q3', title: { fa: 'دسترسی به پوشهٔ اسناد', en: 'Access Documents folder' }, state: 'blocked', risk: 'high' },
];

export interface ProcessItem {
  name: string;
  cpu: number;
  ram: number;
}

export const demoProcesses: ProcessItem[] = [
  { name: 'diako-core', cpu: 8.4, ram: 412 },
  { name: 'jade-render', cpu: 12.1, ram: 738 },
  { name: 'memory-index', cpu: 3.2, ram: 286 },
  { name: 'host-bridge', cpu: 1.8, ram: 96 },
  { name: 'audio-stream', cpu: 2.4, ram: 148 },
];
