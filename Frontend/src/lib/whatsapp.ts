import { phoneDigitsOnly } from "@/lib/branch-contact";
import type { Locale, Service } from "@/types";

const DEFAULT_WHATSAPP_NUMBER = "31624151022";

function resolveWaDigits(explicit?: string | null): string {
  const d = explicit ? phoneDigitsOnly(explicit) : "";
  return d || DEFAULT_WHATSAPP_NUMBER;
}

const messageTemplates: Record<Locale, (service: string, date: string, time: string) => string> = {
  en: (service, date, time) =>
    `Hello! I'd like to book a *${service}* on *${date}* at *${time}*. Looking forward to visiting LUXE Barber! 💈`,
  ar: (service, date, time) =>
    `مرحباً! أود حجز *${service}* يوم *${date}* الساعة *${time}*. أتطلع إلى زيارة LUXE Barber! 💈`,
  fr: (service, date, time) =>
    `Bonjour ! Je souhaite réserver *${service}* le *${date}* à *${time}*. Au plaisir de visiter LUXE Barber ! 💈`,
  nl: (service, date, time) =>
    `Hallo! Ik wil graag *${service}* boeken op *${date}* om *${time}*. Ik kijk uit naar mijn bezoek aan LUXE Barber! 💈`,
  tr: (service, date, time) =>
    `Merhaba! *${date}* tarihinde saat *${time}* için *${service}* rezervasyonu yapmak istiyorum. LUXE Barber'ı ziyaret etmeyi sabırsızlıkla bekliyorum! 💈`,
};

export function buildWhatsAppUrl(
  locale: Locale,
  service: string,
  date: string,
  time: string,
  whatsappNumber?: string | null,
): string {
  const message = messageTemplates[locale](service, date, time);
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

const inquiryTemplates: Record<
  Locale,
  (parts: InquiryParts) => string
> = {
  en: ({ name, priceLabel, duration, minutesLabel }) =>
    `Hello! I'd like to book an appointment for *${name}* (price: ${priceLabel}, duration: ${duration} ${minutesLabel}).`,
  ar: ({ name, priceLabel, duration, minutesLabel }) =>
    `مرحباً! أود حجز موعد لخدمة *${name}* (السعر: ${priceLabel}، المدة: ${duration} ${minutesLabel}).`,
  fr: ({ name, priceLabel, duration, minutesLabel }) =>
    `Bonjour ! Je souhaite réserver un rendez-vous pour *${name}* (prix : ${priceLabel}, durée : ${duration} ${minutesLabel}).`,
  nl: ({ name, priceLabel, duration, minutesLabel }) =>
    `Hallo! Ik wil graag een afspraak boeken voor *${name}* (prijs: ${priceLabel}, duur: ${duration} ${minutesLabel}).`,
  tr: ({ name, priceLabel, duration, minutesLabel }) =>
    `Merhaba! *${name}* için randevu almak istiyorum (fiyat: ${priceLabel}, süre: ${duration} ${minutesLabel}).`,
};

export function buildServiceInquiryWhatsAppUrl(
  locale: Locale,
  service: Service,
  minutesLabel: string,
  whatsappNumber?: string | null,
): string {
  const name = service.name[locale];
  const priceLabel = `${service.currency}${service.price}`;
  const message = inquiryTemplates[locale]({
    name,
    priceLabel,
    duration: service.duration,
    minutesLabel,
  });
  return `https://wa.me/${resolveWaDigits(whatsappNumber)}?text=${encodeURIComponent(message)}`;
}
