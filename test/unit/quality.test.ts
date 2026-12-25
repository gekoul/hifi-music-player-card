import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatBadges, formatLine, formatShort, fromJellyHA, fromMusicAssistant, fromPath, playingFormat } from '../../src/quality';

describe('audio format', () => {
  it('reads JellyHA fields (bitrate in bit/s)', () => {
    const f = fromJellyHA({ audio_codec: 'flac', audio_bit_depth: 24, audio_sample_rate: 96000, audio_bit_rate: 4608000, audio_channels: 2, is_lossless: true, is_hi_res: true });
    expect(formatLine(f)).toBe('FLAC · 24-bit / 96 kHz · 4.6 Mbps');
    expect(formatShort(f)).toBe('FLAC 24/96 4608K');
    expect(formatBadges(f)).toEqual(['HI-RES', 'LOSSLESS']);
  });
  it('shows only what is known', () => {
    expect(formatLine(fromJellyHA({ audio_codec: 'mp3', audio_bit_rate: 320000 }))).toBe('MP3 · 320 kbps');
    expect(formatLine(fromJellyHA({ audio_sample_rate: 44100 }))).toBe('44.1 kHz');
    expect(fromJellyHA({})).toBeUndefined();
    expect(formatLine(undefined)).toBe('');
  });
  it('derives lossless and hi-res when the source does not say', () => {
    expect(formatBadges(fromJellyHA({ audio_codec: 'flac', audio_bit_depth: 16, audio_sample_rate: 44100 }))).toEqual(['LOSSLESS']);
    expect(formatBadges(fromJellyHA({ audio_codec: 'aac', audio_sample_rate: 96000 }))).toEqual(['HI-RES']);
    expect(formatBadges(fromJellyHA({ audio_codec: 'mp3', audio_channels: 1 }))).toEqual(['MONO']);
  });
  it('takes the codec from a file name or URL', () => {
    expect(fromPath('/music/01 Song.FLAC')?.codec).toBe('FLAC');
    expect(fromPath('http://x/stream.mp3?token=1')?.codec).toBe('MP3');
    expect(fromPath('media-source://radio_browser/abc')).toBeUndefined();
  });
  it('uses the This-browser format and does not guess for other players', () => {
    const hass: any = { services: {}, callWS: async () => ({}) };
    expect(playingFormat(hass, { hifi_format: { codec: 'FLAC' } }, () => {})?.codec).toBe('FLAC');
    expect(playingFormat(hass, { media_content_id: 'library://track/12' }, () => {})).toBeUndefined();
  });
});

describe('what Music Assistant says about the stream', () => {
  const URI = 'library://radio/1', attrs = { media_content_id: URI };
  const details = { content_type: 'mp3', sample_rate: 44100, bit_depth: 16, bit_rate: 256, item_id: 'https://radio.example/one' };
  const item = (d?: any, uri = URI) => ({ current_item: { media_item: { uri }, stream_details: d } });
  /** answers get_queue with each of `replies` in turn (the last one again after that) */
  const ma = (id: string, ...replies: any[]) => {
    const callWS = vi.fn(async (_m: any) => { const r = replies.length > 1 ? replies.shift() : replies[0]; if (r instanceof Error) throw r; return { response: { [id]: r } }; });
    return { hass: { services: {}, callWS } as any, callWS };
  };
  const settle = () => vi.advanceTimersByTimeAsync(0);
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('reads codec, bitrate and sample rate; a bit depth only for lossless audio', () => {
    expect(formatLine(fromMusicAssistant(details))).toBe('MP3 · 44.1 kHz · 256 kbps');
    expect(formatLine(fromMusicAssistant({ content_type: 'flac', sample_rate: 96000, bit_depth: 24, bit_rate: 4608 }))).toBe('FLAC · 24-bit / 96 kHz · 4.6 Mbps');
    expect(fromMusicAssistant({ content_type: 'm4a', bit_rate: 128 })?.codec).toBe('AAC');
  });
  it('leaves out the sample rate and bit depth when the codec is not known (they are only defaults then)', () => {
    expect(fromMusicAssistant({ content_type: '?', sample_rate: 44100, bit_depth: 16, bit_rate: 0 })).toBeUndefined();
    expect(formatLine(fromMusicAssistant({ content_type: '?', sample_rate: 44100, bit_depth: 16, bit_rate: 128 }))).toBe('128 kbps');
    expect(fromMusicAssistant(undefined)).toBeUndefined();
  });
  it('asks once for what plays, and tells the card when the answer is there', async () => {
    vi.useFakeTimers();
    const { hass, callWS } = ma('media_player.a', item(details)), ready = vi.fn();
    expect(playingFormat(hass, attrs, ready, 'media_player.a')).toBeUndefined();
    playingFormat(hass, attrs, ready, 'media_player.a');
    await settle();
    expect(ready).toHaveBeenCalledTimes(1);
    expect(playingFormat(hass, attrs, ready, 'media_player.a')?.kbps).toBe(256);
    expect(callWS).toHaveBeenCalledTimes(1);
    expect(callWS.mock.calls[0][0]).toMatchObject({ domain: 'music_assistant', service: 'get_queue', target: { entity_id: 'media_player.a' }, return_response: true });
  });
  it('asks nobody for a player outside Music Assistant', () => {
    const { hass, callWS } = ma('x', item(details));
    playingFormat(hass, attrs, () => {});
    expect(callWS).not.toHaveBeenCalled();
  });
  it('asks again when the details are not there yet, or are still those of the item before', async () => {
    vi.useFakeTimers();
    const { hass, callWS } = ma('media_player.b', item(details, 'library://radio/9'), item(undefined), item(details));
    const ask = () => playingFormat(hass, attrs, ask, 'media_player.b');
    ask();
    await settle();
    expect(ask()).toBeUndefined();
    await vi.advanceTimersByTimeAsync(2000);
    expect(ask()).toBeUndefined();
    await vi.advanceTimersByTimeAsync(5000);
    expect(ask()?.kbps).toBe(256);
    expect(callWS).toHaveBeenCalledTimes(3);
  });
  it('without an answer it asks at most once a minute after the first three', async () => {
    vi.useFakeTimers();
    const { hass, callWS } = ma('media_player.c', new Error('no'));
    const ask = () => playingFormat(hass, attrs, ask, 'media_player.c');
    ask();
    for (let i = 0; i < 100; i++) { await vi.advanceTimersByTimeAsync(500); ask(); }
    expect(callWS).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(20000); ask();
    expect(callWS).toHaveBeenCalledTimes(4);
  });
  it('another station on the same player is asked for anew and never shows the old bitrate', async () => {
    vi.useFakeTimers();
    const { hass } = ma('media_player.d', item(details), item({ ...details, bit_rate: 64 }, 'library://radio/2'));
    playingFormat(hass, attrs, () => {}, 'media_player.d');
    await settle();
    const two = { media_content_id: 'library://radio/2' };
    expect(playingFormat(hass, two, () => {}, 'media_player.d')).toBeUndefined();
    await settle();
    expect(playingFormat(hass, two, () => {}, 'media_player.d')?.kbps).toBe(64);
  });
  it('an answer that comes after the station changed is dropped', async () => {
    vi.useFakeTimers();
    let answer: any;
    const id = 'media_player.e', hass: any = { services: {}, callWS: vi.fn().mockImplementationOnce(() => new Promise((ok) => { answer = ok; })).mockResolvedValue({ response: { [id]: item({ ...details, bit_rate: 64 }, 'library://radio/2') } }) };
    playingFormat(hass, attrs, () => {}, id);
    const two = { media_content_id: 'library://radio/2' };
    playingFormat(hass, two, () => {}, id);
    await settle();
    answer({ response: { [id]: item(details) } });
    await settle();
    expect(playingFormat(hass, two, () => {}, id)?.kbps).toBe(64);
  });
  it('a stream without a bitrate is looked up in the Radio Browser directory by its address', async () => {
    const fetched = vi.fn(async (_u: any) => new Response(JSON.stringify([{ codec: 'MP3', bitrate: 192 }]), { headers: { 'content-type': 'application/json' } }));
    vi.stubGlobal('fetch', fetched);
    const { hass } = ma('media_player.f', item({ ...details, bit_rate: 0, item_id: 'https://radio.example/no-rate' }));
    await new Promise<void>((ok) => { playingFormat(hass, attrs, ok, 'media_player.f'); });
    expect(formatLine(playingFormat(hass, attrs, () => {}, 'media_player.f'))).toBe('MP3 · 44.1 kHz · 192 kbps');
    expect(decodeURIComponent(String(fetched.mock.calls[0][0]))).toContain('radio.example/no-rate');
  });
  it('only a station\'s address goes to the directory, never a file\'s', async () => {
    const fetched = vi.fn(); vi.stubGlobal('fetch', fetched);
    const uri = 'library://track/5', { hass } = ma('media_player.g', item({ ...details, bit_rate: 0, item_id: 'https://nas.example/private.mp3' }, uri));
    await new Promise<void>((ok) => { playingFormat(hass, { media_content_id: uri }, ok, 'media_player.g'); });
    expect(playingFormat(hass, { media_content_id: uri }, () => {}, 'media_player.g')?.codec).toBe('MP3');
    expect(fetched).not.toHaveBeenCalled();
  });
});
