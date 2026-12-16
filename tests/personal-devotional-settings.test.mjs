import test from 'node:test';
import assert from 'node:assert/strict';
import { mergePersonalDevotionalSettings, normalizePersonalDevotionalSettings, shouldAutoFillDefaultReading } from '../src/personal-devotional-settings.ts';

test('default reading fill follows guidance and preserves method-specific scripture',()=>{
  assert.equal(shouldAutoFillDefaultReading({scripture:'required',scriptureGuidance:'required'}),true);
  assert.equal(shouldAutoFillDefaultReading({scripture:'optional',scriptureGuidance:'recommended'}),true);
  assert.equal(shouldAutoFillDefaultReading({scripture:'optional',scriptureGuidance:'optional'}),false);
  assert.equal(shouldAutoFillDefaultReading({scripture:'required',scriptureGuidance:'required',defaultScripture:'诗篇 23'}),false);
});

test('personal devotional defaults are empty until explicitly chosen and never inferred from the old shelf',()=>{
  assert.deepEqual(normalizePersonalDevotionalSettings(undefined),{});
  assert.deepEqual(normalizePersonalDevotionalSettings({dailyHomeShelf:['new-morning-mercies:all','spurgeon-morning-evening:morning']}),{});
});

test('a single daily resource and its selected slot replace the previous resource',()=>{
  const morning=normalizePersonalDevotionalSettings({defaultResourceId:'spurgeon-morning-evening',defaultSlot:'morning'});
  const evening=normalizePersonalDevotionalSettings({...morning,defaultResourceId:'daily-light',defaultSlot:'evening'});
  assert.deepEqual(morning,{defaultResourceId:'spurgeon-morning-evening',defaultSlot:'morning'});
  assert.deepEqual(evening,{defaultResourceId:'daily-light',defaultSlot:'evening'});
  assert.deepEqual(normalizePersonalDevotionalSettings({defaultResourceId:'daily-light',defaultSlot:'invalid'}),{
    defaultResourceId:'daily-light',defaultSlot:'morning'
  });
});

test('a single common method retains its selected preset independently of favorites',()=>{
  assert.deepEqual(normalizePersonalDevotionalSettings({commonMethodId:'keller-daily-prayer',commonPresetId:'evening'}),{
    commonMethodId:'keller-daily-prayer',commonPresetId:'evening'
  });
  assert.deepEqual(normalizePersonalDevotionalSettings({commonMethodId:'luther-fourfold',commonPresetId:'ignored'}),{
    commonMethodId:'luther-fourfold'
  });
  assert.deepEqual(normalizePersonalDevotionalSettings({commonMethodId:'keller-daily-prayer'}),{});
});

test('backup merge fills a missing preference and preserves an existing explicit choice',()=>{
  const imported={defaultResourceId:'daily-light',defaultSlot:'morning',commonMethodId:'luther-fourfold'};
  assert.deepEqual(mergePersonalDevotionalSettings(undefined,imported),imported);
  assert.deepEqual(mergePersonalDevotionalSettings({},imported),{});
});
