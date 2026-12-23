import { describe, expect, it } from 'vitest';
import { isHoneypotTriggered, validateContact } from '../src/validation';
import { validPayload } from './helpers';

describe('validateContact', () => {
  it('accepts a valid payload and normalises it', () => {
    const r = validateContact({
      ...validPayload,
      name: '  Ada   Lovelace ',
      email: ' ada@example.com ',
      message: '  Línea uno\r\nLínea dos con acentos: ñ, é  ',
    });
    expect(r).toEqual({
      ok: true,
      value: {
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        message: 'Línea uno\nLínea dos con acentos: ñ, é',
        turnstileToken: validPayload.turnstileToken,
      },
    });
  });

  it('ignores unknown fields', () => {
    expect(validateContact({ ...validPayload, extra: 'x' }).ok).toBe(true);
  });

  it.each([null, [], 'str', 42])('rejects non-object body %j', (body) => {
    const r = validateContact(body);
    expect(r.ok).toBe(false);
  });

  it('reports every missing field as required', () => {
    expect(validateContact({})).toEqual({
      ok: false,
      fields: { name: 'required', email: 'required', message: 'required', turnstileToken: 'required' },
    });
  });

  it('treats whitespace-only as required and non-strings as invalid', () => {
    const r = validateContact({ ...validPayload, name: '   ', email: 123, message: ['x'] });
    expect(r).toEqual({ ok: false, fields: { name: 'required', email: 'invalid', message: 'invalid' } });
  });

  it('enforces length limits (in code points)', () => {
    expect(validateContact({ ...validPayload, name: 'A' })).toMatchObject({ fields: { name: 'too_short' } });
    expect(validateContact({ ...validPayload, name: 'a'.repeat(101) })).toMatchObject({ fields: { name: 'too_long' } });
    expect(validateContact({ ...validPayload, name: '😀'.repeat(100) }).ok).toBe(true);
    expect(validateContact({ ...validPayload, message: 'corto' })).toMatchObject({ fields: { message: 'too_short' } });
    expect(validateContact({ ...validPayload, message: 'x'.repeat(5001) })).toMatchObject({
      fields: { message: 'too_long' },
    });
    expect(validateContact({ ...validPayload, turnstileToken: 't'.repeat(2049) })).toMatchObject({
      fields: { turnstileToken: 'invalid' },
    });
  });

  it.each(['plain', 'a@b', 'a@b.c', 'a..b@example.com', 'a b@example.com', 'a@exa_mple.com', 'ñ@example.com'])(
    'rejects invalid email %s',
    (email) => {
      expect(validateContact({ ...validPayload, email })).toMatchObject({ fields: { email: 'invalid' } });
    },
  );

  it('rejects header-injection attempts in name and email', () => {
    const r = validateContact({
      ...validPayload,
      name: 'Eve\r\nBcc: victim@example.com',
      email: 'eve@example.com\r\nBcc: victim@example.com',
    });
    expect(r).toEqual({ ok: false, fields: { name: 'invalid', email: 'invalid' } });
    expect(validateContact({ ...validPayload, name: 'Eve\u0000' })).toMatchObject({ fields: { name: 'invalid' } });
    expect(validateContact({ ...validPayload, name: 'Eve\u2028Bcc' })).toMatchObject({ fields: { name: 'invalid' } });
  });

  const BIDI = ['\u200E', '\u200F', '\u202A', '\u202B', '\u202C', '\u202D', '\u202E', '\u2066', '\u2067', '\u2068', '\u2069'];

  it.each(BIDI.map((c) => [c.codePointAt(0)!.toString(16).toUpperCase(), c]))(
    'rejects bidi control U+%s in every field',
    (_hex, c) => {
      expect(validateContact({ ...validPayload, name: `Ada${c} Lovelace` })).toMatchObject({ fields: { name: 'invalid' } });
      expect(validateContact({ ...validPayload, email: `ada${c}@example.com` })).toMatchObject({
        fields: { email: 'invalid' },
      });
      expect(validateContact({ ...validPayload, message: `Hola Jane ${c} mensaje de prueba` })).toMatchObject({
        fields: { message: 'invalid' },
      });
      expect(validateContact({ ...validPayload, turnstileToken: `tok${c}en` })).toMatchObject({
        fields: { turnstileToken: 'invalid' },
      });
    },
  );

  it('still accepts ordinary non-ASCII text (accents, emoji, RTL letters)', () => {
    expect(validateContact({ ...validPayload, name: 'José Ñúñez 😀', message: 'مرحبا Jane, ¿cómo estás? 👋' }).ok).toBe(true);
  });

  it('accepts a 5000-emoji message (max length in code points)', () => {
    expect(validateContact({ ...validPayload, message: '😀'.repeat(5000) }).ok).toBe(true);
    expect(validateContact({ ...validPayload, message: '😀'.repeat(5001) })).toMatchObject({
      fields: { message: 'too_long' },
    });
  });

  it('allows tabs and newlines in message but no other control chars', () => {
    expect(validateContact({ ...validPayload, message: 'Hola\tJane\n\nSaludos cordiales' }).ok).toBe(true);
    expect(validateContact({ ...validPayload, message: 'Hola Jane \u0007 bell' })).toMatchObject({
      fields: { message: 'invalid' },
    });
  });
});

describe('isHoneypotTriggered', () => {
  it.each([
    [{}, false],
    [{ website: '' }, false],
    [{ website: null }, false],
    [{ website: 'http://spam.example' }, true],
    [{ website: 0 }, true],
    ['not-an-object', false],
  ])('%j → %s', (body, expected) => {
    expect(isHoneypotTriggered(body)).toBe(expected);
  });
});
