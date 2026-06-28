/**
 * localStorage 存档适配器（原型期）。
 *
 * 职责：序列化/反序列化、schema 版本校验、迁移。
 * 量产可替换为 IndexedDB 适配器（同接口契约）。
 */
import type { PlayerProfile } from '../core/progression/PlayerProfile';
import { createNewProfile } from '../core/progression/PlayerProfile';

export interface PersistAdapter {
  load<T>(key: string): T | null;
  save<T>(key: string, value: T): void;
  remove(key: string): void;
}

const PREFIX = 'pjsun.';
const PROFILE_KEY = 'profile';

const noopAdapter: PersistAdapter = {
  load: () => null,
  save: () => {},
  remove: () => {},
};

function getLocalStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export class LocalStorageAdapter implements PersistAdapter {
  private readonly storage: Storage | null;

  constructor() {
    this.storage = getLocalStorage();
  }

  load<T>(key: string): T | null {
    if (!this.storage) return null;
    try {
      const raw = this.storage.getItem(PREFIX + key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }
  save<T>(key: string, value: T): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      // 容量满或隐私模式：原型期静默
    }
  }
  remove(key: string): void {
    if (!this.storage) return;
    this.storage.removeItem(PREFIX + key);
  }
}

/** 加载玩家 profile；不存在则返回新建。 */
export function loadProfile(adapter: PersistAdapter = new LocalStorageAdapter()): PlayerProfile {
  const p = adapter.load<PlayerProfile>(PROFILE_KEY);
  if (!p || typeof p.version !== 'number') return createNewProfile();
  // 简单迁移：把缺失字段补全
  const base = createNewProfile();
  return { ...base, ...p };
}

export function saveProfile(profile: PlayerProfile, adapter: PersistAdapter = new LocalStorageAdapter()): void {
  adapter.save(PROFILE_KEY, profile);
}

export { noopAdapter };

