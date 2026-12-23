import { describe, expect, it } from 'vitest';
import { buildContactEmail } from '../src/mail';

describe('buildContactEmail', () => {
  const msg = buildContactEmail(
    { name: 'Ada Lovelace', email: 'ada@example.com', message: 'Hola Jane,\n¿hablamos?' },
    { requestId: 'req-1', country: 'MX', receivedAt: new Date('2026-11-08T12:00:00Z') },
    { from: 'contacto@example.test', to: 'owner@inbox.test' },
  );

  it('sends from the fixed sender to the fixed recipient', () => {
    expect(msg.from).toEqual({ name: 'Portafolio', email: 'contacto@example.test' });
    expect(msg.to).toBe('owner@inbox.test');
  });

  it('lets the owner reply straight to the visitor', () => {
    expect(msg.replyTo).toEqual({ name: 'Ada Lovelace', email: 'ada@example.com' });
  });

  it('includes subject, metadata and message body as plain text', () => {
    expect(msg.subject).toBe('[Portafolio] Mensaje de Ada Lovelace');
    expect(msg.html).toBeUndefined();
    expect(msg.text).toContain('Correo:  ada@example.com');
    expect(msg.text).toContain('País:    MX');
    expect(msg.text).toContain('Request: req-1');
    expect(msg.text).toContain('2026-11-08T12:00:00.000Z');
    expect(msg.text).toContain('Hola Jane,\n¿hablamos?');
    expect(msg.headers).toEqual({ 'X-Contact-Request-Id': 'req-1' });
  });
});
