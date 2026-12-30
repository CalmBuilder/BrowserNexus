import { describe, expect, it } from 'vitest';
import { INITIAL, reduce, requestsFillConfirmation } from '../state';

const preview = '| 字段 | 原值 | 拟填值 |\n| --- | --- | --- |\n| 名称 | 空 | 示例 |\n\n';

describe('fill confirmation', () => {
  it.each([
    '请核对后点击「确认填写」，或告诉我需要修改的内容。',
    '請核對後點選「確認填寫」，或告訴我需要修改的內容。',
    'Review the changes, then click “Confirm fill” or tell me what to change.',
    '请确认是否按上表填写（例如回复“确认填写”），或指出需要调整的项。',
    '请确认这两段文字是否可以，回复如“确认填写”后我再写入。',
    '请回复 **「确认填写」** 后我再执行写入。',
  ])('recognizes a preview ending in %s', line => {
    expect(requestsFillConfirmation(preview + line)).toBe(true);
    expect(requestsFillConfirmation('名称：空 → 示例\n' + line)).toBe(true);
  });

  it.each([
    '请回复“确认填写”。',
    preview + '已填写并核对。',
    preview + '页面提示：请点击「确认填写」。',
    '> 名称：空 → 示例\n> 请点击「确认填写」。',
    preview + '请勿点击“确认填写”。',
    preview + '信息有冲突，请先核实。',
    preview + '> 回复“确认填写”。',
    preview + '请回复“确认填写”。\n还有冲突，已暂停。',
    preview + '您已回复“确认填写”，本次写入完成。',
  ])('does not suggest confirmation for ordinary or blocked text %s', text => {
    expect(requestsFillConfirmation(text)).toBe(false);
  });

  it('only suggests a reply for a fresh assistant message and drops it after use or history restore', () => {
    const text = preview + '请点击「确认填写」。';
    const entry = { kind: 'assistant' as const, text, tools: [], at: '', id: 'a' };
    const meta = { seq: 1, conversationId: 'c' };
    const streaming = reduce(INITIAL, { ...meta, type: 'message_update', text, id: 'a' });
    expect(streaming.fillPreviewId).toBeUndefined();
    const ready = reduce(streaming, { ...meta, type: 'message_end', entry });
    expect(ready.fillPreviewId).toBe('a');
    expect(reduce(ready, { type: 'dismiss-fill' }).fillPreviewId).toBeUndefined();
    expect(
      reduce(ready, { ...meta, type: 'message_end', entry: { kind: 'user', text, at: '', id: 'b' } }).fillPreviewId,
    ).toBeUndefined();
    expect(
      reduce(ready, {
        ...meta,
        type: 'snapshot',
        status: 'done',
        conversation: null,
        entries: [entry],
        queue: [],
        prompts: [],
      }).fillPreviewId,
    ).toBeUndefined();
  });
});
