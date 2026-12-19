import { describe, expect, it } from 'vitest';
import {
  PROFILE_PRESETS,
  getProfilePreset,
  parseEnabledSections,
} from './profiles';
import { getCalendarCopy, getKanbanCopy, getLibrettoCopy } from './profileCopy';

describe('Profili preimpostati e personalizzazione interfaccia', () => {
  it('espone i 4 profili preimpostati con Smemo Diario, Timer, Archivio e Shop inclusi', () => {
    expect(PROFILE_PRESETS.map((p) => p.id)).toEqual([
      'personale',
      'professionista',
      'superiori',
      'universita',
    ]);
    for (const preset of PROFILE_PRESETS) {
      expect(preset.defaultSections).toContain('oggi');
      expect(preset.defaultSections).toContain('timer');
      expect(preset.defaultSections).toContain('archivio');
      expect(preset.defaultSections).toContain('shop');
    }
  });

  it('fa fallback sicuro al profilo personale per ID sconosciuto o rimosso', () => {
    expect(getProfilePreset('inesistente').id).toBe('personale');
    expect(getProfilePreset('creativo').id).toBe('personale');
    expect(getProfilePreset(undefined).id).toBe('personale');
  });

  it('garantisce che "oggi" sia sempre presente in parseEnabledSections', () => {
    const parsed = parseEnabledSections(JSON.stringify(['appunti', 'calendario']), ['oggi']);
    expect(parsed).toEqual(['oggi', 'appunti', 'calendario']);

    const fallback = parseEnabledSections('json-corrotto', ['oggi', 'appunti']);
    expect(fallback).toEqual(['oggi', 'appunti']);
  });

  it('adatta correttamente testi e scale di Bacheca, Libretto e Calendario al profilo', () => {
    expect(getKanbanCopy('universita').showCfu).toBe(true);
    expect(getKanbanCopy('professionista').showCfu).toBe(false);
    expect(getKanbanCopy('professionista').promptGradeOnDone).toBe(false);
    expect(getKanbanCopy('superiori').gradeMax).toBe(10);

    expect(getLibrettoCopy('universita').gradeMin).toBe(18);
    expect(getLibrettoCopy('superiori').gradeMax).toBe(10);
    expect(getLibrettoCopy('personale').gradeMax).toBe(100);

    expect(getCalendarCopy('professionista').categories.lezione.label).toContain('Riunione');
    expect(getCalendarCopy('superiori').categories.appello.label).toContain('Verifica');
    expect(getCalendarCopy('universita').categories.appello.label).toContain('Appello');
  });
});
