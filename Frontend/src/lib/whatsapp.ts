import { phoneDigitsOnly } from "@/lib/branch-contact";
import type { Service } from "@/types";

const DEFAULT_WHATSAPP_NUMBER = "31624151022";

function resolveWaDigits(explicit?: string | null): string {
  const d = explicit ? phoneDigitsOnly(explicit) : "";
  return d || DEFAULT_WHATSAPP_NUMBER;
}

function bookingMessage(service: string, date: string, time: string): string {
  return `Hello! I'd like to book a *${service}* on *${date}* at *${time}*. Looking forward to visiting LUXE Barber! 💈`;
}

export function buildWhatsAppUrl(
  service: string,
  date: string,
  time: string,
  whatsappNumber?: string | null,
): string {
  const message = bookingMessage(service, date, time);
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${resolveWaDigits(whatsappNumber)}?text=${encoded}`;
}

export function buildDirectWhatsAppUrl(whatsappNumber?: string | null): string {
  return `https://wa.me/${resolveWaDigits(whatsappNumber)}`;
}

type InquiryParts = {
  name: string;
  priceLabel: string;
  duration: number;
  minutesLabel: string;
};

function inquiryMessage(parts: InquiryParts): string {
  const { name, priceLabel, duration, minutesLabel } = parts;
  return `Hello! I'd like to book an appointment for *${name}* (price: ${priceLabel}, duration: ${duration} ${minutesLabel}).`;
}

export function buildServiceInquiryWhatsAppUrl(
  service: Service,
  minutesLabel: string,
  whatsappNumber?: string | null,
): string {
  const name = service.name;
  const priceLabel = `${service.currency}${service.price}`;
  const message = inquiryMessage({
    name,
    priceLabel,
    duration: service.duration,
    minutesLabel,
  });
  return `https://wa.me/${resolveWaDigits(whatsappNumber)}?text=${encodeURIComponent(message)}`;
}
