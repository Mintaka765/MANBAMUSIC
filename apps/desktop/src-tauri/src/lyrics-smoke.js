// 使用独立的空数据目录运行，不启动播放。
(async () => {
  const invoke = window.__TAURI_INTERNALS__.invoke;
  const channel = new BroadcastChannel('desktop-lyrics');
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const el = selector => document.querySelector(selector);
  let phase = 'main handshake';
  try {
    let received = false;
    channel.onmessage = ({data}) => { received = Array.isArray(data.lines); };
    channel.postMessage('ready');
    for (let i = 0; i < 30 && !received; i++) await wait(100);
    if (!received) throw Error();
    phase = 'translation source';
    const track = await invoke('get_lyric', {id: 536622304});
    phase = 'translation count, lines=' + track.lines.length;
    const translated = track.lines.filter(l => l.translation);
    if (!translated.length) throw Error();
    const send = async line => {
      channel.postMessage({id: 1, lines: [{...line, startMs: 0}, {startMs: 5000, text: '下一句'}]});
      await wait(150);
    };
    phase = 'bilingual';
    await send(translated[0]);
    if (el('.secondary')?.textContent.trim() !== translated[0].translation.trim()) throw Error();
    phase = 'toggle';
    const toggle = el('[title="双语歌词"]');
    toggle.click();
    await wait(100);
    if (el('.preview')?.textContent.trim() !== '下一句') throw Error();
    toggle.click();
    phase = 'fit';
    await send({text: 'A long line of music '.repeat(6), translation: '穿过夜色的风吹过窗前'.repeat(6)});
    const rect = el('.block').getBoundingClientRect();
    if (rect.bottom > innerHeight || rect.top < 39 || rect.width > innerWidth) throw Error();
    phase = 'timing';
    await send({text: '清风', words: [{startMs: 0, text: '清'}, {startMs: 500, text: '风'}]});
    if (el('.sung')?.textContent !== '清' || !el('.preview')) throw Error();
    await invoke('smoke_report', {value: `SMOKE_OK: handshake, translated=${translated.length}, toggle, fit=${rect.height}, timed words`});
  } catch {
    await invoke('smoke_report', {value: 'SMOKE_ERR:' + phase});
  }
})();
