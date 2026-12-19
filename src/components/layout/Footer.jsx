import BrandLogo from './BrandLogo';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import useUiStore from '@/stores/uiStore';
import { DEFAULT_CONTACT, telUrl, useBusinessContact, whatsappUrl } from '@/utils/businessContact';

export default function Footer({ contact } = {}) {
  const showToast = useUiStore((s) => s.showToast);
  const openModal = useUiStore((s) => s.openModal);
  const business = useBusinessContact();
  const custom = business.custom;
  // Business Setup values win; then page content; then the built-in defaults.
  const address = custom.address ?? contact?.address ?? DEFAULT_CONTACT.address;
  const phone = custom.phones?.[0] ?? contact?.phone ?? DEFAULT_CONTACT.phones[0];
  const secondPhone = custom.phones ? custom.phones[1] : (contact?.secondPhone ?? DEFAULT_CONTACT.phones[1]);
  const email = custom.email ?? contact?.email ?? DEFAULT_CONTACT.email;
  const telephoneUrl = telUrl;

  function handleNewsletter(e) {
    e.preventDefault();
    showToast('Thanks! You are subscribed');
    e.target.reset();
  }

  return (
    <footer className="ftr">
      <div className="wrap">
        <div className="fgrid">
          {/* Brand column */}
          <div>
            <BrandLogo />
            <p className="ab">
              <span aria-label={contact?.addressTitle ? `${contact.addressTitle}: ${address}` : undefined}>{address}</span><br />
              <a aria-label={contact?.phoneTitle ? `${contact.phoneTitle}: ${phone}` : undefined} href={telephoneUrl(phone)}>{phone}</a>{secondPhone && <> · <a href={telephoneUrl(secondPhone)}>{secondPhone}</a></>}<br />
              <a aria-label={contact?.emailTitle ? `${contact.emailTitle}: ${email}` : undefined} href={`mailto:${email}`}>{email}</a>
            </p>
            <form className="nlf" onSubmit={handleNewsletter}>
              <input type="email" required placeholder="Email for new arrivals & offers" />
              <button>Join</button>
            </form>
            <div className="fsoc">
              <a href="#" aria-label="Instagram">
                <svg className="i s" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.3" cy="6.7" r="1" className="f" /></svg>
              </a>
              <a href="#" aria-label="Facebook">
                <svg className="i s" viewBox="0 0 24 24"><path d="M14 21v-8h3l.5-3.5H14V7.6c0-1 .3-1.7 1.8-1.7H18V2.8c-.3 0-1.4-.1-2.7-.1-2.7 0-4.5 1.6-4.5 4.6v2.2H8V13h2.8v8" /></svg>
              </a>
              <a href="#" aria-label="YouTube">
                <svg className="i s" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="4" /><path className="f" d="M10 9v6l5-3z" /></svg>
              </a>
              <a href={whatsappUrl(business)} target="_blank" rel="noopener" aria-label="WhatsApp">
                <svg className="i s f" viewBox="0 0 24 24"><path className="f" d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm5.6 14.2c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1-.4-.1-1-.3-1.7-.6-3-1.3-4.9-4.3-5.1-4.5-.1-.2-1.2-1.6-1.2-3.1s.8-2.2 1.1-2.5c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.6.3.1.2.1.8-.1 1.5z" /></svg>
              </a>
            </div>
          </div>

          {/* Shop column */}
          <FooterCol title="Shop">
            <li><Link to="/category/rings">Rings</Link></li>
            <li><Link to="/category/earrings">Earrings</Link></li>
            <li><Link to="/category/jhumkas">Jhumkas</Link></li>
            <li><Link to="/category/necklaces">Necklaces</Link></li>
            <li><Link to="/category/pendants">Pendants</Link></li>
            <li><Link to="/category/bangles">Bangles</Link></li>
            <li><Link to="/category/bracelets">Bracelets</Link></li>
            <li><Link to="/category/nosepins">Nose Pins</Link></li>
          </FooterCol>

          {/* Collections column */}
          <FooterCol title="Collections">
            <li><Link to="/shop?tag=Bridal">Bridal</Link></li>
            <li><Link to="/shop?tag=Bestseller">Bestsellers</Link></li>
            <li><Link to="/shop?tag=New">New arrivals</Link></li>
            <li><Link to="/shop?tag=Signature">Signature</Link></li>
            <li><Link to="/shop?tag=For Him">For Him</Link></li>
            <li><Link to="/shop?price=u25">Gifts under ₹25K</Link></li>
          </FooterCol>

          {/* About Us column */}
          <FooterCol title="About Us">
            <li><Link to="/our-story">Our Story</Link></li>
            <li><Link to="/blogs">Blog</Link></li>
            <li><Link to="/contact">Contact us</Link></li>
            <li><a href="#" onClick={(e) => { e.preventDefault(); openModal('vcall'); }}>Book an appointment</a></li>
            <li><a href="#" onClick={(e) => { e.preventDefault(); openModal('sizer'); }}>Ring size guide</a></li>
            <li><a href="#" onClick={(e) => { e.preventDefault(); openModal('pin'); }}>Track delivery</a></li>
            <li><a href="#" onClick={(e) => { e.preventDefault(); openModal('enquiry'); }}>Enquire</a></li>
          </FooterCol>

          {/* Our promise column */}
          <FooterCol title="Our promise">
            <li><Link to="/shop">IGI certified diamonds</Link></li>
            <li><Link to="/shop">Dosham-free diamonds</Link></li>
            <li><Link to="/contact">Lifetime exchange</Link></li>
            <li><Link to="/contact">Free insured shipping</Link></li>
          </FooterCol>
        </div>

        <div className="fbot">
          <span>{business.copyrightText || `© ${new Date().getFullYear()} ${business.name}. All rights reserved.`}</span>
          <nav className="flegal" aria-label="Policies">
            <Link to="/terms-and-conditions">Terms &amp; Conditions</Link>
            <Link to="/privacy-policy">Privacy Policy</Link>
            <Link to="/shipping-and-return">Shipping &amp; Returns</Link>
          </nav>
          <div className="pay">
            <span>UPI</span><span>VISA</span><span>MASTERCARD</span><span>RUPAY</span><span>NETBANKING</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }) {
  const [open, setOpen] = useState(false);

  return (
    <div className={`fcol${open ? ' open' : ''}`}>
      <h5 onClick={() => setOpen(!open)}>
        {title}
        <svg className="i s" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>
      </h5>
      <ul>{children}</ul>
    </div>
  );
}
