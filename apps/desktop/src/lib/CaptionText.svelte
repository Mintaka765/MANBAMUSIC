<script lang="ts">
  import { captionStyle, fontStack } from './captionStyle';
  import type { LyricLine } from './types';

  let { line, position, primary, secondary, translated, idle = false, demo = false }: {
    line?: LyricLine; position: number; primary: string; secondary?: string;
    translated: boolean; idle?: boolean; demo?: boolean;
  } = $props();

  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  const parts = $derived.by(() => {
    if (!$captionStyle.progress || !line) return [];
    if (line.words?.length && line.words.map(w => w.text).join('') === primary) return line.words;
    // LRC 只给出行时间，按可见字符估算，避免拆开组合字符和 emoji。
    if (!(line.endMs > line.startMs)) return [];
    const chars = Array.from(segmenter.segment(primary));
    const step = (line.endMs - line.startMs) / chars.length;
    return chars.map(({ segment }, i) => ({ text: segment, startMs: line!.startMs + i * step }));
  });
  let block: HTMLDivElement;
  function fit() {
    let px = $captionStyle.size;
    block.style.fontSize = `${px}px`;
    while (px > 12 && block.scrollHeight > 154) {
      px = Math.max(12, px - 2);
      block.style.fontSize = `${px}px`;
    }
  }
  $effect(() => {
    fit();
    const observer = new MutationObserver(fit);
    observer.observe(block, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  });
</script>

<svelte:window onresize={fit} />
<div class="block" class:panel={$captionStyle.panel} class:demo bind:this={block}
  style:justify-self={$captionStyle.align} style:text-align={$captionStyle.align}
  style:font-family={fontStack($captionStyle)} style:font-weight={$captionStyle.bold ? 700 : 400}
  style:--played={$captionStyle.played} style:--pending={$captionStyle.pending} style:--subtitle={$captionStyle.subtitle}>
  <p class="original" class:idle>
    {#if parts.length}
      {#each parts as part}<span class:sung={position >= part.startMs}>{part.text}</span>{/each}
    {:else}{primary}{/if}
  </p>
  {#if secondary}<p class="secondary" class:preview={!translated}>{secondary}</p>{/if}
</div>

<style>
  .block {
    pointer-events: none; max-width: 100%; min-width: 0; padding: 8px 22px; border-radius: 14px;
    line-height: 1.28; text-wrap: balance; overflow-wrap: anywhere; paint-order: stroke fill;
    -webkit-text-stroke: .095em var(--lyric-ink); text-shadow: var(--lyric-shadow); color: var(--pending);
  }
  .panel { background: var(--lyric-ink); text-shadow: none; }
  p { margin: 0; }
  .original { letter-spacing: .01em; }
  .idle { font-size: .8em; }
  span { transition: color 100ms linear; }
  .sung { color: var(--played); }
  .secondary { margin-top: 5px; font-size: .72em; line-height: 1.35; color: var(--subtitle); }
  .preview { font-size: .63em; }
  .demo { padding-inline: 12px; }
</style>
