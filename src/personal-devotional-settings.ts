import { dailySources, type ReadingSlot } from './devotional-sources.ts';
import { profiles } from './profiles.ts';

export type PersonalDevotionalSettings = {
  defaultResourceId?: string;
  defaultSlot?: ReadingSlot;
  /** The method group saved as common. */
  commonMethodId?: string;
  /** Preferred preset for the common method, not a second common method. */
  commonPresetId?: string;
};

export function shouldAutoFillDefaultReading(profile: {
  scripture: 'required' | 'optional';
  scriptureGuidance: 'required' | 'recommended' | 'optional';
  defaultScripture?: string;
}): boolean {
  return !profile.defaultScripture && (profile.scripture === 'required' || profile.scriptureGuidance === 'recommended');
}

export function normalizePersonalDevotionalSettings(value: unknown): PersonalDevotionalSettings {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const saved=value as Partial<PersonalDevotionalSettings>;
  const result:PersonalDevotionalSettings={};
  const resource=typeof saved.defaultResourceId==='string'?dailySources.find(item=>item.id===saved.defaultResourceId):undefined;
  if(resource){
    result.defaultResourceId=resource.id;
    if(resource.slots?.length){
      result.defaultSlot=resource.slots.some(slot=>slot.id===saved.defaultSlot)
        ? saved.defaultSlot as ReadingSlot
        : resource.slots[0].id;
    }
  }
  const profile=typeof saved.commonMethodId==='string'?profiles.find(item=>item.id===saved.commonMethodId):undefined;
  if(profile){
    const preset=typeof saved.commonPresetId==='string'?profile.presets?.find(item=>item.id===saved.commonPresetId):undefined;
    if(!profile.presets?.length||preset){
      result.commonMethodId=profile.id;
      if(preset)result.commonPresetId=preset.id;
    }
  }
  return result;
}

export function mergePersonalDevotionalSettings(current: unknown, incoming: unknown): PersonalDevotionalSettings {
  return normalizePersonalDevotionalSettings(current===undefined?incoming:current);
}
