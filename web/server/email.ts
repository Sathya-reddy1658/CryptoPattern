import { brand } from "@/config/brand";
import { env } from "./env";
import { HttpError } from "./http";

export const emailUnavailable = () => new HttpError(503, "EMAIL_UNAVAILABLE", "Email is not available right now. Please try again later.");

/**
 * Sends a plain-text email. Resend ignores a second email with the same idempotencyKey for 24 hours, which covers
 * a crash between sending and saving that it was sent.
 * Resend is called over plain HTTPS, so changing provider means changing this file only.
 */
export async function sendEmail(message: { to: string; subject: string; text: string; headers?: Record<string, string>; idempotencyKey?: string }) {
  const { EMAIL_TRANSPORT, EMAIL_API_KEY, EMAIL_FROM } = env();
  if (EMAIL_TRANSPORT === "console") {
    console.log(`[email to ${message.to}] ${message.subject}\n${message.text}`);
    return;
  }
  const unavailable = emailUnavailable();
  if (EMAIL_TRANSPORT === "off") throw unavailable;
  if (!EMAIL_API_KEY || !EMAIL_FROM) {
    console.error("EMAIL_API_KEY and EMAIL_FROM are not set, so no email was sent.");
    throw unavailable;
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${EMAIL_API_KEY}`, "content-type": "application/json", ...(message.idempotencyKey && { "idempotency-key": message.idempotencyKey }) },
    body: JSON.stringify({
      from: `${brand.name} <${EMAIL_FROM}>`,
      to: [message.to],
      subject: message.subject,
      text: message.text,
      headers: message.headers,
    }),
    signal: AbortSignal.timeout(8_000),
  }).catch((error: unknown) => {
    console.error("Email provider could not be reached:", error);
    throw unavailable;
  });
  if (!response.ok) {
    console.error(`Email provider answered ${response.status}`);
    throw unavailable;
  }
}
