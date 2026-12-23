/**
 * Builds the notification email sent to the site owner. Uses the send_email binding's
 * structured builder, so there is no hand-rolled MIME and no header encoding
 * to get wrong. The binding itself is locked to one verified destination.
 */
import type { ContactInput } from './validation';

export interface MailMeta {
  requestId: string;
  country: string | null;
  receivedAt: Date;
}

export function buildContactEmail(
  input: Omit<ContactInput, 'turnstileToken'>,
  meta: MailMeta,
  addresses: { from: string; to: string },
): EmailMessageBuilder {
  const text = [
    'Nuevo mensaje desde el formulario de contacto del portafolio.',
    '',
    `Nombre:  ${input.name}`,
    `Correo:  ${input.email}`,
    `País:    ${meta.country ?? 'desconocido'}`,
    `Fecha:   ${meta.receivedAt.toISOString()}`,
    `Request: ${meta.requestId}`,
    '',
    '----------------------------------------',
    input.message,
    '----------------------------------------',
    '',
    'Responde a este correo para contestar directamente al remitente.',
  ].join('\n');

  return {
    from: { name: 'Portafolio', email: addresses.from },
    to: addresses.to,
    replyTo: { name: input.name, email: input.email },
    subject: `[Portafolio] Mensaje de ${input.name}`,
    text,
    headers: { 'X-Contact-Request-Id': meta.requestId },
  };
}
