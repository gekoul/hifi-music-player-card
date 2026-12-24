import { describe, expect, it } from 'vitest';
import { cleanTitle, directVia, echoTwin, isEcho, mixPhrase, sameStation, stationPhrase } from '../../src/alexa';
import type { HomeAssistant } from '../../src/types';

type P = { id: string; platform: string; name: string; state?: string; sf?: number; dev?: string };
function hass(ps: P[]): HomeAssistant {
  const states: any = {}, entities: any = {}, devices: any = {};
  for (const p of ps) {
    states[p.id] = { entity_id: p.id, state: p.state || 'idle', attributes: { friendly_name: p.name, supported_features: p.sf ?? 5644 } };
    const d = p.dev || `dev_${p.id}`;
    entities[p.id] = { entity_id: p.id, platform: p.platform, device_id: d };
    devices[d] = { id: d, name: p.name, manufacturer: 'Amazon' };
  }
  return { states, entities, devices, areas: {} } as any;
}
const MA = (o: Partial<P> = {}): P => ({ id: 'media_player.echo_pop_2', platform: 'music_assistant', name: 'Echo Pop', state: 'unavailable', ...o });

describe("an Echo's own player", () => {
  for (const platform of ['alexa_devices', 'alexa_media']) {
    it(`is found next to Music Assistant's (${platform})`, () => {
      expect(echoTwin(hass([MA(), { id: 'media_player.echo_pop', platform, name: 'Echo Pop' }]), 'media_player.echo_pop_2')).toEqual({ entity: 'media_player.echo_pop', via: platform });
    });
    it(`is itself when it is picked directly (${platform})`, () => {
      const h = hass([{ id: 'media_player.kitchen', platform, name: 'Kitchen' }]);
      expect(echoTwin(h, 'media_player.kitchen')).toEqual({ entity: 'media_player.kitchen', via: platform });
      expect(directVia(h, 'media_player.kitchen')).toBe(platform);
      expect(isEcho(h, 'media_player.kitchen')).toBe(true);
    });
  }
  it('is the one of the same device before one of the same name', () => {
    const h = hass([MA({ dev: 'd1' }), { id: 'media_player.echo_pop', platform: 'alexa_devices', name: 'Echo Pop' }, { id: 'media_player.other', platform: 'alexa_devices', name: 'Other', dev: 'd1' }]);
    expect(echoTwin(h, 'media_player.echo_pop_2')?.entity).toBe('media_player.other');
  });
  it('is found by a Greek name', () => {
    const h = hass([MA({ id: 'media_player.ma_1x', name: 'Σαλόνι' }), { id: 'media_player.saloni', platform: 'alexa_devices', name: 'Σαλόνι' }]);
    expect(echoTwin(h, 'media_player.ma_1x')?.entity).toBe('media_player.saloni');
  });
  it("knows Music Assistant's Echo by its maker, whatever it is called", () => {
    const h = hass([MA({ id: 'media_player.salon', name: 'Salon', dev: 'd2' })]);
    h.devices!.d2.manufacturer = 'Alexa';
    expect(isEcho(h, 'media_player.salon')).toBe(true);
  });
  it('is nothing for a group that takes no play requests, or an Echo that is offline', () => {
    expect(echoTwin(hass([MA(), { id: 'media_player.echo_pop', platform: 'alexa_devices', name: 'Echo Pop', sf: 5132 }]), 'media_player.echo_pop_2')).toBeUndefined();
    expect(echoTwin(hass([MA(), { id: 'media_player.echo_pop', platform: 'alexa_devices', name: 'Echo Pop', state: 'unavailable' }]), 'media_player.echo_pop_2')).toBeUndefined();
  });
});

describe('what Alexa is asked for', () => {
  const gr = { home: 'GR', zone: 'Europe/Athens' };
  it('a station of the home country gets the city and the country', () => {
    expect(stationPhrase('Rock FM 96.9', { ...gr, country: 'GR' })).toBe('Rock FM 96.9 Athens Greece');
  });
  it('a station from elsewhere gets its country only', () => {
    expect(stationPhrase('Antenne Bayern', { ...gr, country: 'DE' })).toBe('Antenne Bayern Germany');
  });
  it('what the name already says is not added again', () => {
    expect(stationPhrase('Radio Athens', { ...gr, country: 'GR' })).toBe('Radio Athens Greece');
  });
  it('without a country it is the name alone', () => {
    expect(stationPhrase('BBC Radio 1', gr)).toBe('BBC Radio 1');
  });
  it('the time zone says nothing about the city in a country with several', () => {
    expect(stationPhrase('KEXP', { country: 'US', home: 'US', zone: 'America/New_York' })).toBe('KEXP United States');
  });
  it('a time zone without a city adds none', () => {
    expect(stationPhrase('Rock FM', { country: 'GR', home: 'GR', zone: 'UTC' })).toBe('Rock FM Greece');
  });
  it('a mix is asked for by title and artist, without a file name around the title', () => {
    expect(mixPhrase('Sultans of Swing', 'Dire Straits')).toBe('Sultans of Swing by Dire Straits');
    expect(mixPhrase('01 Money for Nothing.mp3')).toBe('Money for Nothing');
    expect(cleanTitle('99 Luftballons')).toBe('99 Luftballons');
    expect(cleanTitle('1979')).toBe('1979');
  });
});

describe('what came up', () => {
  it.each([
    ['Rock FM 96.9', 'Rock FM', true],
    ['ROCK FM 96,9', 'Rock FM', true],
    ['Ράδιο Αθήνα', 'Αθηνα', true],
    ['Rock FM 96.9', 'Z-ROCK 96.9 FM', false],
    ['Rock FM 96.9', 'Classic Rock', false],
    ['Skai 100.3', 'ΣΚΑΪ 100.3', true],
    ['BBC Radio 1', 'BBC Radio 2', false],
    ['Radio FM', 'Radio FM', true],
    ['Lampsi 92.3', 'Lampsi 88.6 FM', false],
    ['Lampsi 92.3', 'Lampsi', true],
    ['Rock FM 96.90', 'Rock FM 96,9', true],
    ['Λάμψη 92.3', 'Lampsi 92.3 FM', true],
    ['Σκάι 100.3', 'BAND FM CHAPADA 100.3', false],
    ['Σούπερ FM', 'Super FM', true],
    ['Μουσική 98.6', 'Mousiki 98.6', true],
    ['Χαρά FM', 'Chara', true],
    ['Band FM 100.3', 'Σκάι 100.3', false],
  ])('%s / %s → %s', (a, b, same) => { expect(sameStation(a, b)).toBe(same); });
  it('the place that was added to the request makes no difference', () => {
    expect(sameStation('Rock FM 96.9', 'Rock FM Athens', 'Rock FM 96.9 Athens Greece')).toBe(true);
    expect(sameStation('Radio Athens', 'Radio Thessaloniki', 'Radio Athens Greece')).toBe(false);
    expect(sameStation('Radio Athens', 'Radio Greece', 'Radio Athens Greece')).toBe(false);
  });
});
