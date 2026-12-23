export const PHONE_NUMBER = '917036280364';
export const CALL_URL = `tel:+${PHONE_NUMBER}`;
export const whatsappUrl = (message) => `https://wa.me/${PHONE_NUMBER}?text=${encodeURIComponent(message)}`;
