import useSiteData from '@/hooks/useSiteData';
import { assetUrl } from '@/utils/assets';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/icons/Icons';
import useUiStore from '@/stores/uiStore';
import { Counter } from '@/components/home/UspCounters';
import api from '@/api/client';
import { isValidIndianMobile, normalizeIndianMobile, MOBILE_ERROR } from '@/utils/phone';
import { enquiryPath } from '@/api/siteRequests';
import { mapEmbedUrl, telUrl, useBusinessContact, whatsappUrl } from '@/utils/businessContact';


export default function ContactPage() {
  const { settings } = useSiteData();
  const contact = settings?.sections?.find(section => section.key === 'store_block')?.media?.contact;
  const openModal = useUiStore((s) => s.openModal);
  const business = useBusinessContact();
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
    if (!isValidIndianMobile(normalizeIndianMobile(v('mobile')))) errs.mobile = MOBILE_ERROR;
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
      await api.post(enquiryPath('general'), { name: v('name'), phone: normalizeIndianMobile(v('mobile')), email: v('email'), location: v('loc'), message: v('msg'), source: 'contact' });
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
              <h3>{business.name}</h3>
              <h5>Store</h5>
              <p style={{ whiteSpace: 'pre-line' }}>{business.address}</p>
              {business.storeHours && <>
                <h5>Store hours</h5>
                <p style={{ whiteSpace: 'pre-line' }}>{business.storeHours}</p>
              </>}
              <h5>Phone</h5>
              <p>
                {business.phones.map((phone, index) => <span key={phone}>{index > 0 && ' · '}<a href={telUrl(phone)}>{phone}</a></span>)}
              </p>
              <h5>Email</h5>
              <p><a href={`mailto:${business.email}`}>{business.email}</a></p>
              <div className="qgrid" style={{ marginTop: 18 }}>
                <a href={telUrl(business.phones[0])}>
                  <span className="ic"><Icon name="phone" className="s" /></span>Call
                </a>
                <a className="w" href={whatsappUrl(business)} target="_blank" rel="noopener">
                  <span className="ic"><Icon name="wa" className="s" /></span>WhatsApp
                </a>
                <a href={business.mapsUrl} target="_blank" rel="noopener noreferrer">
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
                src={mapEmbedUrl(business)}
              />
            </div>
          </div>

          {submitted ? (
            <div className="ccard" data-up>
              <div className="ok" style={{ padding: '20px 0' }}>
                <div className="tick"><Icon name="check" /></div>
                <h3>Thank you, {submittedName}!</h3>
                <p>We&apos;ll call you on +91 {submittedMobile} within 2 working hours.</p>
                <a className="btn wa bl" target="_blank" rel="noopener" href={whatsappUrl(business, submittedMsg)}>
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
          <input id={id} name={name} type={type} placeholder={placeholder} inputMode={inputMode} maxLength={type === 'tel' ? 10 : undefined} pattern={type === 'tel' ? '[6-9][0-9]{9}' : undefined} title={type === 'tel' ? MOBILE_ERROR : undefined} onChange={type === 'tel' ? (event) => { event.target.value = normalizeIndianMobile(event.target.value); } : undefined} />
        )}
      </div>
      {error && <div className="er">{error}</div>}
    </div>
  );
}
