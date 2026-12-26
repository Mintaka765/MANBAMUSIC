import { SvelteMap } from 'svelte/reactivity';
import { likedSongs, likeSong } from './api';
import type { Track } from './types';

/** 每次登录独立一份，旧账号的异步响应只会写回旧实例。 */
export class Likes {
  private readonly values = new SvelteMap<number, boolean>();
  private readonly pending = new Map<number, Promise<void>>();
  private readonly saving = new Set<number>();

  has(id: number) {
    return this.values.get(id) === true;
  }

  /** 播放条与可见列表共享查询，失败不缓存，下次进入可重试。 */
  async load(tracks: Track[]) {
    const ids = [...new Set(tracks.filter(t => !t.path).map(t => t.id))];
    const missing = ids.filter(id => !this.values.has(id) && !this.pending.has(id));
    if (missing.length) {
      const request = likedSongs(missing).then(result => {
        const liked = new Set(result);
        for (const id of missing) this.values.set(id, liked.has(id));
      }).finally(() => {
        for (const id of missing) this.pending.delete(id);
      });
      for (const id of missing) this.pending.set(id, request);
    }
    await Promise.all(new Set(ids.map(id => this.pending.get(id))));
  }

  async toggle(track: Track) {
    const { id } = track;
    if (track.path || this.saving.has(id)) return;
    this.saving.add(id);
    try {
      await this.load([track]);
      const next = !this.has(id);
      this.values.set(id, next);
      try {
        await likeSong(id, next);
        return next;
      } catch (error) {
        this.values.set(id, !next);
        throw error;
      }
    } finally {
      this.saving.delete(id);
    }
  }
}
