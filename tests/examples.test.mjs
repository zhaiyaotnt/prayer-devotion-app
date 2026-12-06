import test from 'node:test';
import assert from 'node:assert/strict';
import { profiles } from '../src/profiles.ts';

test('full examples reference real steps, carry provenance and parseable scripture', () => {
  const withExamples = profiles.filter(p => p.fullExamples?.length);
  assert.ok(withExamples.length >= 2, 'expected at least two methods with a full example');
  for (const p of withExamples) {
    for (const ex of p.fullExamples) {
      assert.ok(ex.title.trim(), `${p.id} example needs a title`);
      assert.ok(['作者示范', '原文案例＋编辑填空', '编辑应用示例'].includes(ex.sourceTag), `${p.id} example ${ex.id} needs a provenance tag`);
      assert.ok(ex.sourceNote.trim(), `${p.id} example ${ex.id} needs a source note`);
      assert.ok(ex.notes.length > 0, `${p.id} example ${ex.id} needs notes`);
      for (const note of ex.notes) {
        assert.ok(p.steps.some(s => s.id === note.stepId), `${p.id} example ${ex.id} references missing step ${note.stepId}`);
        assert.ok(note.text.trim().length > 0, `${p.id} example ${ex.id} step ${note.stepId} needs text`);
      }
      assert.match(ex.scriptureRef, /^$|^[\u4e00-\u9fa5]+ \d+:\d+(–\d+)?$/, `${p.id} example ${ex.id} has an unparseable scripture ref`);
    }
  }
});
