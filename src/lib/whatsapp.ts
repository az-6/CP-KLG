import type { Locale } from '../i18n';

const phonePattern = /^\d{8,15}$/;

export function buildMeetingMessage(context?: { productName?: string }, locale: Locale = 'id'): string {
  if (locale === 'en') {
    const subject = context?.productName ? `the product ${context.productName}` : 'our fish supply needs';
    return `Hello PT Katalis Lintas Global, I am [name] from [company]. We operate as a [distributor/wholesaler] and would like to schedule a meeting to discuss ${subject}.`;
  }

  const subject = context?.productName
    ? `produk ${context.productName}`
    : 'kebutuhan pasokan ikan';

  return `Halo PT Katalis Lintas Global, saya [nama] dari [perusahaan]. Kami bergerak sebagai [distributor/pedagang besar] dan ingin menjadwalkan pertemuan untuk membahas ${subject}.`;
}

export function buildWhatsAppUrl(number: string, message: string): string {
  if (!phonePattern.test(number)) throw new Error('Invalid WhatsApp number');
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function getMeetingHref(number: string, productName?: string, locale: Locale = 'id'): string {
  return getContactHref(number, buildMeetingMessage({ productName }, locale), locale);
}

export function getProductInquiryHref(number: string, productName: string, locale: Locale): string {
  const message = locale === 'en'
    ? `Hello PT Katalis Lintas Global, I would like to ask about pricing and shipping for the product ${productName}.\nVolume: [amount]\nDelivery destination: [city/region]`
    : `Halo PT Katalis Lintas Global, saya ingin menanyakan harga dan pengiriman untuk produk ${productName}.\nVolume: [jumlah]\nTujuan pengiriman: [kota/wilayah]`;
  return getContactHref(number, message, locale);
}

function getContactHref(number: string, message: string, locale: Locale): string {
  if (!phonePattern.test(number)) return locale === 'en' ? '/en/contact#contact' : '/hubungi-kami#kontak';
  return buildWhatsAppUrl(number, message);
}

export const isWhatsAppHref = (href: string) => href.startsWith('https://wa.me/');
