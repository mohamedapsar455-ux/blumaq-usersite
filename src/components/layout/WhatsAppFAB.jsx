import { useBusinessContact, whatsappUrl } from '@/utils/businessContact';

export default function WhatsAppFAB() {
  const business = useBusinessContact();
  return (
    <a
      className="fwa"
      href={whatsappUrl(business, `Hi ${business.name}`)}
      target="_blank"
      rel="noopener"
      aria-label="WhatsApp us"
    >
      <svg className="i f" viewBox="0 0 24 24">
        <path className="f" d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm5.6 14.2c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1-.4-.1-1-.3-1.7-.6-3-1.3-4.9-4.3-5.1-4.5-.1-.2-1.2-1.6-1.2-3.1s.8-2.2 1.1-2.5c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.6.3.1.2.1.8-.1 1.5z" />
      </svg>
    </a>
  );
}
