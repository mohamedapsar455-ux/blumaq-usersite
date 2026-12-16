import useSiteData from '@/hooks/useSiteData';
import { assetUrl } from '@/utils/assets';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/icons/Icons';
import useUiStore from '@/stores/uiStore';
import { Counter } from '@/components/home/UspCounters';
import api from '@/api/client';

const WA = 'https://wa.me/918807360600?text=';

export default function ContactPage() {
  const { settings } = useSiteData();
  const contact = settings?.sections?.find(section => section.key === 'store_block')?.media?.contact;
  const openModal = useUiStore((s) => s.openModal);
  const [submitted, setSubmitted] = useState(false);
  const [submittedName, setSubmittedName] = useState('');
  const [submittedMobile, setSubmittedMobile] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const v = (n) => (fd.get(n) || '').trim();

    const errs = {};
    if (!v('name')) errs.name = 'Name is required';
    if (!/^\d{10}$/.test(v('mobile'))) errs.mobile = 'Enter a 10-digit mobile';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email'))) errs.email = 'Enter a valid email';
    if (!v('loc')) errs.loc = 'Location is required';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const msg = `Hi Blumaq Diamonds,\nName: ${v('name')}\nMobile: ${v('mobile')}\nEmail: ${v('email')}\nLocation: ${v('loc')}${v('msg') ? '\nMessage: ' + v('msg') : ''}`;

    setSubmittedName(v('name').split(' ')[0]);
    setSubmittedMobile(v('mobile'));
    setSubmittedMsg(msg);
    setSubmitting(true); setSubmitError('');
    try {
      await api.post('/enquiries/general', { name: v('name'), phone: v('mobile'), email: v('email'), location: v('loc'), message: v('msg') });
      setSubmitted(true);
      e.target.reset();
    } catch (error) {
      setSubmitError(error?.response?.data?.error?.message || 'We could not send your enquiry. Please try again.');
    } finally { setSubmitting(false); }
  }

  return (
    <main>
      <div className="wrap">
        <div className="crumb"><Link to="/">Home</Link> / Contact</div>

        <div className="lban" data-up style={{ height: 150 }}>
          <div className="bg">
            <img src={assetUrl(contact, 'l') || '/assets/b/model-blue2.webp'} alt="" style={{ objectPosition: '60% 30%' }} />
          </div>
          <div className="tx">
            <b>Visit, call or <em>WhatsApp</em></b>
            <small>We&apos;d love to help you find your sparkle</small>
          </div>
        </div>

        <div className="cgrid" style={{ marginTop: 18 }}>
          <div style={{ display: 'grid', gap: 16 }}>
            <div className="ccard" data-up>
              <h3>Blumaq Diamonds</h3>
              <h5>Store</h5>
              <p>323, AK Towers, 80 Feet Road, Anna Nagar, Madurai – 625020</p>
              <h5>Phone</h5>
              <p>
                <a href="tel:+918807360600">+91 88073 60600</a> ·{' '}
                <a href="tel:+919791200916">+91 97912 00916</a> ·{' '}
                <a href="tel:04524026944">0452 402 6944</a>
              </p>
              <h5>Email</h5>
              <p><a href="mailto:blumaqdiamonds@gmail.com">blumaqdiamonds@gmail.com</a></p>
              <div className="qgrid" style={{ marginTop: 18 }}>
                <a href="tel:+918807360600">
                  <span className="ic"><Icon name="phone" className="s" /></span>Call
                </a>
                <a className="w" href="https://wa.me/918807360600" target="_blank" rel="noopener">
                  <span className="ic"><Icon name="wa" className="s" /></span>WhatsApp
                </a>
                <a href="https://www.google.com/maps/place/Blumaq+Diamonds/@9.9190109,78.1484064,17z/data=!3m1!4b1!4m6!3m5!1s0x3b00c50670323db5:0xc6eaf5f0aa3ff278!8m2!3d9.9190109!4d78.1484064!16s%2Fg%2F11txlqtpkj?entry=ttu" target="_blank" rel="noopener noreferrer">
                  <span className="ic"><Icon name="pin" className="s" /></span>Directions
                </a>
                <a href="#" onClick={(e) => { e.preventDefault(); openModal('vcall'); }}>
                  <span className="ic"><Icon name="video" className="s" /></span>Video call
                </a>
              </div>
            </div>

            <div className="map" data-up>
              <iframe
                loading="lazy"
                title="Blumaq Diamonds on Google Maps"
                src="https://maps.google.com/maps?q=9.9190109%2C78.1484064&z=17&output=embed"
              />
            </div>
          </div>

          {submitted ? (
            <div className="ccard" data-up>
              <div className="ok" style={{ padding: '20px 0' }}>
                <div className="tick"><Icon name="check" /></div>
                <h3>Thank you, {submittedName}!</h3>
                <p>We&apos;ll call you on +91 {submittedMobile} within 2 working hours.</p>
                <a className="btn wa bl" target="_blank" rel="noopener" href={WA + encodeURIComponent(submittedMsg)}>
                  <Icon name="wa" className="s" /> Also send on WhatsApp
                </a>
                <div style={{ marginTop: 16 }}>
                  <button className="btn line" onClick={() => setSubmitted(false)}>Send another enquiry</button>
                </div>
              </div>
            </div>
          ) : (
            <form className="ccard" noValidate data-up onSubmit={handleSubmit}>
              <h3>Send an enquiry</h3>
              <p className="mute" style={{ marginBottom: 14 }}>Our diamond consultant will call you within 2 working hours.</p>
              {submitError && <p className="er" role="alert">{submitError}</p>}
              <ContactField name="name" label="Full name *" type="text" placeholder="Your name" error={errors.name} />
              <ContactField name="mobile" label="Mobile number *" type="tel" placeholder="10-digit mobile" prefix="+91" inputMode="numeric" error={errors.mobile} />
              <ContactField name="email" label="Email *" type="email" placeholder="you@email.com" error={errors.email} />
              <ContactField name="loc" label="Location *" type="text" placeholder="City / Area" error={errors.loc} />
              <ContactField name="msg" label="Message" type="textarea" placeholder="Tell us what you are looking for" />
              <button className="btn gold bl" type="submit" disabled={submitting}>{submitting ? 'Sending…' : 'Submit enquiry'}</button>
            </form>
          )}
        </div>
      </div>

      <section className="sec">
        <div className="wrap">
          <div className="usp">
            <div data-up>
              <div className="ic"><Icon name="shield" /></div>
              <Counter end={100} suffix="%" />
              <small>IGI certified diamonds</small>
            </div>
            <div data-up>
              <div className="ic"><Icon name="gem" /></div>
              <b>Dosham</b>
              <small>free natural diamonds</small>
            </div>
            <div data-up>
              <div className="ic"><Icon name="ex" /></div>
              <b>Lifetime</b>
              <small>exchange</small>
            </div>
            <div data-up>
              <div className="ic"><Icon name="ship" /></div>
              <b>Free</b>
              <small>try-at-home in Madurai</small>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function ContactField({ name, label, type, placeholder, prefix, inputMode, error }) {
  const id = `f-${name}`;
  return (
    <div className={`fld${error ? ' err' : ''}`} data-f={name}>
      <label htmlFor={id}>{label}</label>
      <div className={`in${type === 'textarea' ? ' ta' : ''}`}>
        {prefix && <span className="pre">{prefix}</span>}
        {type === 'textarea' ? (
          <textarea id={id} name={name} placeholder={placeholder} />
        ) : (
          <input id={id} name={name} type={type} placeholder={placeholder} inputMode={inputMode} />
        )}
      </div>
      {error && <div className="er">{error}</div>}
    </div>
  );
}
