import { useSyncExternalStore } from 'react';
import api from '@/api/client';

// Contact details shown on the site. Values saved in Admin > Business Setup
// replace these; the defaults keep the site working if the API is unreachable.
export const DEFAULT_CONTACT = {
  name: 'Blumaq Diamonds',
  phones: ['+91 88073 60600', '+91 97912 00916', '0452 402 6944'],
  email: 'blumaqdiamonds@gmail.com',
  address: 'Blumaq Diamonds, Madurai',
  whatsapp: '918807360600',
  storeHours: '',
  copyrightText: '',
  latitude: 9.9190109,
  longitude: 78.1484064,
  mapsUrl: 'https://www.google.com/maps/place/Blumaq+Diamonds/@9.9190109,78.1484064,17z/data=!3m1!4b1!4m6!3m5!1s0x3b00c50670323db5:0xc6eaf5f0aa3ff278!8m2!3d9.9190109!4d78.1484064!16s%2Fg%2F11txlqtpkj?entry=ttu',
};

const clean = (value) => (typeof value === 'string' ? value.trim() : '');
const coordinate = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null);

function whatsappDigits(value) {
  const digits = clean(value).replace(/\D/g, '');
  if (!digits) return '';
  return digits.length === 10 ? `91${digits}` : digits;
}

// Only the values an admin actually saved; empty fields fall back to defaults.
function readSettings(settings) {
  const company = settings?.company || {};
  const phone = clean(company.phone);
  const extra = Array.isArray(settings?.extraPhones) ? settings.extraPhones.map(clean).filter(Boolean) : [];
  const latitude = coordinate(company.latitude);
  const longitude = coordinate(company.longitude);
  const custom = {};
  if (clean(company.name)) custom.name = clean(company.name);
  if (phone) custom.phones = [phone, ...extra];
  if (clean(company.email)) custom.email = clean(company.email);
  if (clean(company.address)) custom.address = clean(company.address);
  if (whatsappDigits(settings?.whatsapp)) custom.whatsapp = whatsappDigits(settings.whatsapp);
  if (clean(settings?.storeHours)) custom.storeHours = clean(settings.storeHours);
  if (clean(settings?.business?.copyrightText)) custom.copyrightText = clean(settings.business.copyrightText);
  if (latitude !== null && longitude !== null) {
    Object.assign(custom, { latitude, longitude, mapsUrl: `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}` });
  }
  return custom;
}

let state = { ...DEFAULT_CONTACT, custom: {}, socials: [] };
let request = null;
const listeners = new Set();

export function loadBusinessContact() {
  if (!request) {
    request = api.get('/settings/public')
      .then((response) => {
        const custom = readSettings(response.data?.data?.settings);
        const socials = Array.isArray(response.data?.data?.socials)
          ? response.data.data.socials.filter((item) => item?.status === 'active' && typeof item.link === 'string' && item.link.trim())
          : [];
        state = { ...DEFAULT_CONTACT, ...custom, custom, socials };
        listeners.forEach((listener) => listener());
      })
      .catch(() => { request = null; });
  }
  return request;
}

function subscribe(listener) {
  listeners.add(listener);
  loadBusinessContact();
  return () => { listeners.delete(listener); };
}

export function useBusinessContact() {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

export const getBusinessContact = () => {
  loadBusinessContact();
  return state;
};

export const telUrl = (value = '') => `tel:${value.replace(/[^\d+]/g, '')}`;
export const whatsappUrl = (contact, text) => `https://wa.me/${contact.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
export const mapEmbedUrl = (contact) => `https://maps.google.com/maps?q=${contact.latitude}%2C${contact.longitude}&z=17&output=embed`;
