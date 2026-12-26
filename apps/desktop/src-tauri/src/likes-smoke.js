// 使用已登录的测试目录，只读核对「我的音乐」和恢复播放的红心。
(async () => {
  const invoke = (cmd, args) => window.__TAURI_INTERNALS__.invoke(cmd, args);
  const report = value => invoke('smoke_report', { value });
  try {
    if (!await invoke('my_profile')) throw Error('需要登录');
    document.querySelector('nav button[title="我喜欢的音乐"]').click();
    const queue = await invoke('queue_state');
    const ids = queue.currentId == null ? [] : [queue.currentId];
    const liked = ids.length && (await invoke('liked_songs', { ids })).includes(ids[0]);
    for (let i = 0; i < 120; i++) {
      const rows = document.querySelectorAll('.tracks li').length;
      const hearts = document.querySelectorAll('.tracks li .liked svg');
      const bar = document.querySelector('.like.on') !== null;
      const result = `rows=${rows}, hearts=${hearts.length}, expectedBar=${!!liked}, bar=${bar}`;
      if (rows && rows === hearts.length && bar === !!liked && getComputedStyle(hearts[0]).fill !== 'none') {
        return report('SMOKE_OK:' + result);
      }
      if (i === 119) throw Error(result);
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  } catch (error) {
    await report('SMOKE_ERR:' + error);
  }
})();
