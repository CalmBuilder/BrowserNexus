// Drive only the panel. The fixture tests the suggested reply, not the model's ability to fill forms.
import { FIXTURE_ORIGIN } from '../fixtures-config';
import { defineCheck } from './registry';
import { sleep, waitForLoad } from './helpers';
import { panel, scriptReplies, seedFixtureModel, waitForText } from './panel-chat';

defineCheck({
  name: 'panel-fill',
  title: 'Fill confirmation',
  description: 'One suggested reply for the current preview. No automatic confirmation, draft loss or stale actions.',
  async run() {
    const old = (await chrome.storage.local.get('nb.settings'))['nb.settings'] ?? {};
    await seedFixtureModel();
    const settings = (await chrome.storage.local.get('nb.settings'))['nb.settings'] ?? {};
    await chrome.storage.local.set({ 'nb.settings': { ...settings, uiLanguage: 'zh_CN' } });
    const page = await chrome.tabs.create({ url: FIXTURE_ORIGIN + '/c-text.html', active: false });
    const id = page.id!;
    await waitForLoad(id);
    const view = await chrome.tabs.create({ url: chrome.runtime.getURL('/sidepanel.html#tab=' + id), active: true });
    const read = () => panel(id, 'read');
    const click = async (label: string) => (await panel(id, 'click', { label })).ok;
    const confirm = '确认填写';
    const preview =
      '| 字段 | 原值 | 拟填值 |\n| --- | --- | --- |\n| 名称 | 空 | 示例 |\n\n请核对后点击「确认填写」，或告诉我需要修改的内容。';
    const offer = async () => {
      await panel(id, 'type-send', { text: '请预览变更' });
      for (let i = 0; i < 80; i++) {
        if ((await read()).buttons?.includes(confirm)) return;
        await sleep(150);
      }
      throw Error('No confirmation button: ' + (await read()).body.slice(-350));
    };
    try {
      await waitForLoad(view.id!);
      await sleep(800);
      await scriptReplies([{ text: preview }, { text: '核对结束。' }, { text: preview }]);
      await offer();
      const image = await chrome.tabs.captureVisibleTab(view.windowId, { format: 'png' });
      if (!(await click('修改内容'))) throw Error('Missing edit action');
      const focus = await panel(id, 'key', { key: 'Shift' });
      if (!('focused' in focus) || focus.focused !== 'nb-composer-input') throw Error('Composer did not receive focus');
      const draft = '待补充的内容';
      if (!(await panel(id, 'fill', { label: '粘贴材料，或输入 / 选择快捷指令…', text: draft })).ok)
        throw Error('Missing composer');
      if (!(await click(confirm)) || (await click(confirm))) throw Error('Expected one click only');
      await waitForText(id, '核对结束。');
      await sleep(350);
      const result = await read();
      const requests = await (await fetch('http://localhost:8787/__llm/requests')).json();
      const last = requests
        .at(-1)
        .messages.filter((m: { role: string }) => m.role === 'user')
        .at(-1);
      if (
        requests.length !== 2 ||
        !JSON.stringify(last).includes(confirm) ||
        JSON.stringify(last).includes(draft) ||
        result.input !== draft ||
        result.buttons?.includes(confirm)
      )
        throw Error('Wrong confirmation or lost draft');
      await offer();
      await chrome.tabs.reload(id);
      await waitForLoad(id);
      await sleep(500);
      if ((await read()).buttons?.includes(confirm)) throw Error('Stale confirmation after reload');
      return { oneClick: true, draftPreserved: true, editFocus: true, invalidatedOnReload: true, image };
    } finally {
      await chrome.tabs.remove([view.id!, id]).catch(() => undefined);
      await chrome.storage.local.set({ 'nb.settings': old });
    }
  },
});
