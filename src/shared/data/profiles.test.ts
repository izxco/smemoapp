import { describe, expect, it } from 'vitest';
import {
  PROFILE_PRESETS,
  getProfilePreset,
  normalizeLegacyProfile,
  parseEnabledSections,
} from './profiles';
import { getCalendarCopy, getKanbanCopy, getLibrettoCopy } from './profileCopy';

describe('Macro-profili (Personale, Studente, Lavoro) e personalizzazione interfaccia', () => {
  it('espone i 3 macro-profili con Diario, Timer, Archivio e Shop inclusi', () => {
    expect(PROFILE_PRESETS.map((p) => p.id)).toEqual(['personale', 'studente', 'lavoro']);
    for (const preset of PROFILE_PRESETS) {
      expect(preset.defaultSections).toContain('oggi');
      expect(preset.defaultSections).toContain('timer');
      expect(preset.defaultSections).toContain('archivio');
      expect(preset.defaultSections).toContain('shop');
    }
  });

  it('migra in sicurezza i vecchi ID profilo e fa fallback a personale', () => {
    expect(normalizeLegacyProfile('professionista')).toEqual({ profileId: 'lavoro' });
    expect(normalizeLegacyProfile('superiori')).toEqual({
      profileId: 'studente',
      studentLevel: 'superiori',
    });
    expect(normalizeLegacyProfile('universita')).toEqual({
      profileId: 'studente',
      studentLevel: 'universita',
    });
    expect(getProfilePreset('creativo').id).toBe('personale');
    expect(getProfilePreset('inesistente').id).toBe('personale');
    expect(getProfilePreset(undefined).id).toBe('personale');
  });

  it('garantisce che "oggi" sia sempre presente in parseEnabledSections', () => {
    const parsed = parseEnabledSections(JSON.stringify(['appunti', 'calendario']), ['oggi']);
    expect(parsed).toEqual(['oggi', 'appunti', 'calendario']);

    const fallback = parseEnabledSections('json-corrotto', ['oggi', 'appunti']);
    expect(fallback).toEqual(['oggi', 'appunti']);
  });

  it('adatta correttamente testi e scale di Bacheca, Libretto e Calendario al profilo e livello studente', () => {
    expect(getKanbanCopy('studente', 'universita').showCfu).toBe(true);
    expect(getKanbanCopy('studente', 'superiori').gradeMax).toBe(10);
    expect(getKanbanCopy('lavoro').showCfu).toBe(false);
    expect(getKanbanCopy('lavoro').promptGradeOnDone).toBe(false);

    expect(getLibrettoCopy('studente', 'universita').gradeMin).toBe(18);
    expect(getLibrettoCopy('studente', 'superiori').gradeMax).toBe(10);
    expect(getLibrettoCopy('personale').gradeMax).toBe(100);

    expect(getCalendarCopy('lavoro').categories.lezione.label).toContain('Riunione');
    expect(getCalendarCopy('studente', 'superiori').categories.appello.label).toContain('Verifica');
    expect(getCalendarCopy('studente', 'universita').categories.appello.label).toContain('Appello');
  });
});
