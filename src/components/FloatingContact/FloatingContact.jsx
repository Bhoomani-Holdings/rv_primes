import React from 'react';
import { FaWhatsapp, FaPhoneAlt } from 'react-icons/fa';
import './FloatingContact.css';

const CONTACT_NUMBER = '7036280364';
const COUNTRY_CODE = '91';
const WHATSAPP_MESSAGE = 'Hello Bhoomani Holdings, I would like to know more about investment opportunities.';

export default function FloatingContact() {
  const whatsappUrl = `https://wa.me/${COUNTRY_CODE}${CONTACT_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;
  const callUrl = `tel:+${COUNTRY_CODE}${CONTACT_NUMBER}`;

  return (
    <div className="floating-contact">
      <a
        href={callUrl}
        className="floating-contact__btn floating-contact__btn--call"
        aria-label="Call us"
        title="Call us"
      >
        <FaPhoneAlt />
      </a>

      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="floating-contact__btn floating-contact__btn--whatsapp"
        aria-label="Chat on WhatsApp"
        title="Chat on WhatsApp"
      >
        <FaWhatsapp />
      </a>
    </div>
  );
}
