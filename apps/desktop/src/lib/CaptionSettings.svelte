<script lang="ts">
  import CaptionText from './CaptionText.svelte';
  import { captionStyle, changeStyle, resetStyle, palettes, layouts, aligns, fonts, type CaptionStyle } from './captionStyle';

  const colors = [['played', '已播放'], ['pending', '未播放'], ['subtitle', '副行']] as const;
  const sample = { startMs: 0, endMs: 4000, text: 'Into the blue', translation: '向着蔚蓝深处' };
  const translated = $derived($captionStyle.layout === 'bilingual');
  const secondary = $derived(translated ? sample.translation : $captionStyle.layout === 'next' ? 'Follow the light' : '');
</script>

<div class="demo">
  <CaptionText demo line={sample} position={1900} primary={sample.text} {secondary} {translated} />
</div>
<div class="row">
  <span>配色方案</span>
  <div class="choices">
    {#each palettes as {name, played, pending, subtitle}}
      <button title={name} aria-label={name} class="swatch" style:--a={played} style:--b={pending}
        aria-pressed={played === $captionStyle.played && pending === $captionStyle.pending && subtitle === $captionStyle.subtitle}
        onclick={() => changeStyle({ played, pending, subtitle })}></button>
    {/each}
  </div>
  <button class="reset" onclick={resetStyle}>恢复默认</button>
</div>
<div class="row colors">
  {#each colors as [key, label]}
    <label><input type="color" value={$captionStyle[key]} oninput={e => changeStyle({[key]: e.currentTarget.value})} />{label}</label>
  {/each}
</div>
<div class="row">
  <span>显示内容</span>
  <div class="group">
    {#each Object.entries(layouts) as [key, label]}
      <button aria-pressed={$captionStyle.layout === key} onclick={() => changeStyle({layout: key as CaptionStyle['layout']})}>{label}</button>
    {/each}
  </div>
</div>
<div class="row">
  <span>对齐方式</span>
  <div class="group">
    {#each Object.entries(aligns) as [key, label]}
      <button aria-pressed={$captionStyle.align === key} onclick={() => changeStyle({align: key as CaptionStyle['align']})}>{label}</button>
    {/each}
  </div>
</div>
<div class="row">
  <span>字体</span>
  <select aria-label="歌词字体" value={$captionStyle.font} onchange={e => changeStyle({font: e.currentTarget.value as CaptionStyle['font']})}>
    {#each Object.entries(fonts) as [key, label]}<option value={key}>{label}</option>{/each}
  </select>
  {#if $captionStyle.font === 'custom'}
    <input type="text" aria-label="本机字体名" placeholder="输入已安装的字体名" maxlength="80" value={$captionStyle.custom} oninput={e => changeStyle({custom: e.currentTarget.value})} />
  {/if}
  <label><input type="checkbox" checked={$captionStyle.bold} onchange={e => changeStyle({bold: e.currentTarget.checked})}/>加粗</label>
</div>
<div class="row">
  <span>字号</span>
  <input type="range" aria-label="歌词字号" min="18" max="60" value={$captionStyle.size} oninput={e => changeStyle({size: e.currentTarget.valueAsNumber})} />
  <output>{$captionStyle.size} px</output>
</div>
<div class="row">
  <label><input type="checkbox" checked={$captionStyle.progress} onchange={e => changeStyle({progress: e.currentTarget.checked})}/>跟随播放着色</label>
  <label><input type="checkbox" checked={$captionStyle.panel} onchange={e => changeStyle({panel: e.currentTarget.checked})}/>深色底板</label>
</div>
<p>更改自动保存。没有逐字时间时，按整句时长估算进度。长句会自动缩小。</p>

<style>
  .demo {
    display: grid; place-items: center; height: 162px; padding-inline: 10px; border-radius: 10px;
    background: color-mix(in srgb, var(--lyric-ink) 76%, var(--lyric-text));
  }
  .row, .choices, label, .group { display: flex; align-items: center; gap: 12px; }
  .row { margin-top: 13px; font-size: 13px; }
  .row > span { width: 68px; flex: none; color: var(--text-dim); }
  .group { flex: 1; gap: 3px; padding: 3px; background: var(--surface-2); border-radius: 8px; }
  button, select, input { cursor: pointer; color: var(--text); font: inherit; border: none; accent-color: var(--accent); }
  button { border-radius: 6px; background: transparent; padding: 6px; }
  .group button { flex: 1; color: var(--text-dim); }
  .group button:hover, .group button[aria-pressed=true] { background: var(--surface-3); color: var(--text); }
  .group button[aria-pressed=true] { color: var(--accent); font-weight: 600; }
  .reset { margin-left: auto; color: var(--accent); }
  .swatch { width: 24px; height: 24px; border-radius: 50%; background: linear-gradient(120deg, var(--a) 55%, var(--b) 55%); }
  .swatch[aria-pressed=true], .swatch:hover { outline: 2px solid var(--accent); outline-offset: 2px; }
  .colors { justify-content: space-between; padding: 8px 14px; background: var(--surface-2); border-radius: 8px; }
  label { cursor: pointer; gap: 6px; white-space: nowrap; }
  input[type=color] { width: 30px; height: 26px; padding: 0; background: transparent; }
  input[type=range], select, input[type=text] { flex: 1; min-width: 0; }
  select, input[type=text] { background: var(--surface-2); padding: 7px; border-radius: 6px; }
  input[type=text] { cursor: text; }
  output { width: 44px; text-align: right; }
  p { color: var(--text-dim); margin: 10px 0 0; font-size: 12px; }
</style>
