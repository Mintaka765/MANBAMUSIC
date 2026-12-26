<script lang="ts">
  import { onMount } from 'svelte';
  import { playerSnapshot, setLyricsClickThrough, toggleLyrics } from './lib/api';
  import type { LyricLine } from './lib/types';
  import CaptionText from './lib/CaptionText.svelte';
  import { captionStyle, changeStyle } from './lib/captionStyle';

  type Captions = { id?: number; title?: string; loading: boolean; lines: LyricLine[] };
  let song = $state.raw<Captions>({ loading: false, lines: [] });
  let playingId = $state<number | null>(null);
  let position = $state(0);
  const bilingual = $derived($captionStyle.layout === 'bilingual');
  const size = $derived($captionStyle.size);
  let locked = $state(false);

  onMount(() => {
    const channel = new BroadcastChannel('desktop-lyrics');
    channel.onmessage = ({ data }) => {
      if (Array.isArray(data?.lines)) song = data;
    };
    channel.postMessage('ready');
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function sync() {
      try {
        if (!document.hidden) {
          const snap = await playerSnapshot();
          playingId = snap.trackId;
          position = snap.positionMs;
        }
      } catch {
        // 暂时取不到快照时保留上一帧。
      } finally {
        if (!stopped) timer = setTimeout(sync, document.hidden ? 500 : 100);
      }
    }
    void sync();
    return () => { stopped = true; clearTimeout(timer); channel.close(); };
  });

  const lines = $derived(playingId && playingId !== song.id ? [] : song.lines);
  const index = $derived.by(() => {
    let lo = 0, hi = lines.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (lines[mid].startMs <= position) lo = mid + 1;
      else hi = mid;
    }
    return lo - 1;
  });
  const current = $derived(lines[index]);
  const translation = $derived(bilingual && (current ?? lines[0])?.translation?.trim());
  const secondary = $derived($captionStyle.layout === 'single' ? '' : translation ||
    (current ? lines[index + 1]?.text : song.id && !lines.length && (!playingId || playingId === song.id)
      ? (song.loading ? '正在获取歌词…' : '暂无歌词') : ''));
  const primary = $derived(current?.text || lines[0]?.text || song.title || '等待播放');

  async function lock() {
    locked = true;
    try { await setLyricsClickThrough(true); }
    finally { setTimeout(() => { locked = false; }, 1200); }
  }
</script>

<div class="stage" data-tauri-drag-region>
  <div class="tools" role="group" aria-label="桌面歌词设置" class:locked>
    {#if locked}
      <span>已锁定，可从托盘解锁</span>
    {:else}
      <button title="缩小字号" disabled={size <= 18} onclick={() => changeStyle({size: Math.max(18, size - 2)})}>A−</button>
      <button title="放大字号" disabled={size >= 60} onclick={() => changeStyle({size: Math.min(60, size + 2)})}>A+</button>
      <button title="双语歌词" aria-pressed={bilingual} onclick={() => changeStyle({layout: bilingual ? 'next' : 'bilingual'})}>译</button>
      <button title="跟随播放着色" aria-pressed={$captionStyle.progress} onclick={() => changeStyle({progress: !$captionStyle.progress})}>逐</button>
      <button title="深色底板" aria-pressed={$captionStyle.panel} onclick={() => changeStyle({panel: !$captionStyle.panel})}>
        <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 11h10M9 15h6"/></svg>
      </button>
      <button title="锁定并穿透鼠标，可从托盘解锁" onclick={lock}>
        <svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0M12 15v2"/></svg>
      </button>
      <button title="关闭桌面歌词" onclick={() => toggleLyrics(false)}>
        <svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>
      </button>
    {/if}
  </div>
  <CaptionText line={current} {position} {primary} {secondary} translated={!!translation} idle={!lines.length} />
</div>

<style>
  .stage {
    height: 100vh;
    display: grid;
    place-items: center;
    padding: 42px 14px 4px;
    user-select: none;
    cursor: move;
    color: var(--lyric-text);
  }
  .tools {
    position: absolute;
    top: 3px;
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 3px 6px;
    height: 36px;
    background: var(--lyric-ink);
    border-radius: 18px;
    font-size: 13px;
    cursor: default;
    opacity: 0;
    transition: opacity 140ms;
  }
  .stage:hover .tools, .tools:has(:focus-visible), .tools.locked { opacity: 1; }
  .locked { padding-inline: 16px; }
  button {
    display: grid;
    place-items: center;
    width: 34px;
    height: 30px;
    border: 0;
    border-radius: 15px;
    background: transparent;
    color: inherit;
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;
  }
  button:hover { background: color-mix(in srgb, currentColor 16%, transparent); }
  button[aria-pressed='true'] { color: var(--lyric-highlight); }
  button:disabled { opacity: .35; cursor: default; }
  svg { width: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
</style>
