import BrandLogo from './BrandLogo';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import useUiStore from '@/stores/uiStore';
import { DEFAULT_CONTACT, telUrl, useBusinessContact } from '@/utils/businessContact';
import { Icon } from '@/components/icons/Icons';

const SOCIAL_LABELS = { instagram: 'Instagram', facebook: 'Facebook', youtube: 'YouTube', whatsapp: 'WhatsApp' };

export default function Footer({ contact } = {}) {
  const showToast = useUiStore((s) => s.showToast);
  const openModal = useUiStore((s) => s.openModal);
  const business = useBusinessContact();
  const socialLinks = (business.socials || []).filter((item) => SOCIAL_LABELS[item.name] && item.status === 'active' && item.link);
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
              {socialLinks.map(({ name, link }) => <a key={name} href={link} target="_blank" rel="noopener noreferrer" aria-label={SOCIAL_LABELS[name]}>
                <Icon name={name === 'whatsapp' ? 'wa' : name} className="s" />
              </a>)}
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
