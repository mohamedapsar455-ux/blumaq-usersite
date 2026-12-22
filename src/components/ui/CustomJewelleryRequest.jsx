import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, ChevronDown, X } from 'lucide-react';
import api from '@/api/client';
import { isValidIndianMobile, normalizeIndianMobile, MOBILE_ERROR } from '@/utils/phone';
import { enquiryPath } from '@/api/siteRequests';
import { assetUrl } from '@/utils/assets';
import useUiStore from '@/stores/uiStore';
import './CustomJewelleryRequest.css';

const responseData = (response) => response?.data?.data ?? response?.data;
const enabled = (items = []) => items.filter((item) => item.enabled !== false).sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
const includedGuideImages = [
  { _id: 'included-cut-guide', image: '/assets/b/4c-cut.webp', caption: 'Diamond cut guide', static: true },
  { _id: 'included-carat-guide', image: '/assets/b/4c-carat.webp', caption: 'Diamond carat and size guide', static: true },
];

export default function CustomJewelleryRequest() {
  const closeModal = useUiStore((state) => state.closeModal);
  const [settings, setSettings] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [values, setValues] = useState({});
  const [sampleImage, setSampleImage] = useState('');
  const [guideOpen, setGuideOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  async function load() {
    setLoading(true); setLoadError('');
    try {
      const [settingsResponse, categoryResponse] = await Promise.all([
        api.get('/custom-jewellery/settings'), api.get('/categories'),
      ]);
      const data = responseData(settingsResponse);
      const rawCategories = responseData(categoryResponse);
      setSettings(data);
      setCategories((Array.isArray(rawCategories) ? rawCategories : []).filter((category) => category.slug && category.name));
    } catch (requestError) { setLoadError(requestError.message || 'Customization options are unavailable right now.'); }
    finally { setLoading(false); }
  }

  useEffect(() => { const timer = window.setTimeout(load, 0); return () => window.clearTimeout(timer); }, []);
  useEffect(() => {
    if (!guideOpen) return undefined;
    const onKeyDown = (event) => { if (event.key === 'Escape') { event.stopPropagation(); setGuideOpen(false); } };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [guideOpen]);

  const fields = useMemo(() => enabled(settings?.form?.fields || []), [settings]);
  const options = settings?.options || {};
  const categorySlug = values.productCategory || '';
  const selectedCategory = categories.find((category) => category.slug === categorySlug);
  const categoryDetails = `${categorySlug} ${selectedCategory?.name || ''}`.toLowerCase();
  const isRingCategory = /(^|[^a-z])rings?([^a-z]|$)/.test(categoryDetails);
  const isBangleCategory = /(^|[^a-z])bangles?([^a-z]|$)/.test(categoryDetails);
  const sizeCategory = isRingCategory || isBangleCategory;
  const sizeChoices = Array.from({ length: 21 }, (_, index) => ({ key: String(index + 6), label: String(index + 6), enabled: true, displayOrder: index }));
  const guideImages = [...includedGuideImages, ...(settings?.guide?.enabled ? enabled(settings.guide.images || []) : [])];
  const setValue = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  const field = (key) => fields.find((item) => item.key === key) || {};
  const applicable = (item) => !item.applicableCategorySlugs?.length || !categorySlug || item.applicableCategorySlugs.includes(categorySlug);
  const visible = (item) => {
    if (!applicable(item)) return false;
    if (!item.visibleWhen?.field) return true;
    return item.visibleWhen.values?.includes(values[item.visibleWhen.field]);
  };
  const inputProps = (item, key) => ({
    id: `custom-${key}`, name: key, required: Boolean(item.required || ['customerName', 'customerPhone', 'customerEmail'].includes(key)), placeholder: item.placeholder || '',
    value: values[key] || '', onChange: (event) => setValue(key, event.target.value),
    'aria-describedby': item.helperText ? `custom-help-${key}` : undefined,
  });

  function renderSelect(item, key, choices, emptyLabel = 'Choose an option') {
    return <label className="custom-request-field" htmlFor={`custom-${key}`} key={key}>
      <span>{item.label || key}</span>
      <span className="custom-request-select"><select {...inputProps(item, key)}><option value="">{emptyLabel}</option>{enabled(choices).map((choice) => <option key={choice.key} value={choice.key}>{choice.label}</option>)}</select><ChevronDown size={17} aria-hidden="true" /></span>
      {item.helperText && <small id={`custom-help-${key}`}>{item.helperText}</small>}
    </label>;
  }

  function renderText(item, key, type = 'text', placeholder = item.placeholder) {
    return <label className="custom-request-field" htmlFor={`custom-${key}`} key={key}>
      <span>{item.label || key}</span>
      <input {...inputProps(item, key)} type={type} placeholder={placeholder || ''} inputMode={key === 'customerPhone' ? 'numeric' : undefined} pattern={key === 'customerPhone' ? '[6-9][0-9]{9}' : undefined} title={key === 'customerPhone' ? MOBILE_ERROR : undefined} maxLength={key === 'customerPhone' ? 10 : undefined} onChange={key === 'customerPhone' ? (event) => { event.target.value = normalizeIndianMobile(event.target.value); } : undefined} autoComplete={key === 'customerName' ? 'name' : key === 'customerEmail' ? 'email' : key === 'customerPhone' ? 'tel-national' : undefined} />
      {item.helperText && <small id={`custom-help-${key}`}>{item.helperText}</small>}
    </label>;
  }

  async function submit(event) {
    event.preventDefault();
    if (busy || !settings) return;
    const formData = new FormData(event.currentTarget);
    const get = (key) => String(formData.get(key) || '').trim();
    const chosenCategory = categories.find((category) => category.slug === get('productCategory'));
    if (!isValidIndianMobile(normalizeIndianMobile(get('customerPhone')))) { setError(`${MOBILE_ERROR}.`); return; }
    const lookup = (list, key) => enabled(list || []).find((item) => item.key === get(key))?.label || get(key);
    const selections = [
      ['Product category', chosenCategory?.name], ['Product or design name', get('productName')],
      ['Gold purity', lookup(options.purities, 'goldPurity')], ['Gold colour', lookup(options.goldColours, 'goldColour')],
      [isRingCategory ? 'Ring size' : 'Bangle size', get('productSize') === 'other' ? get('otherSize') : get('productSize')],
      ['Type / gauge', lookup(options.typeGauge, 'typeGauge')], ['Diamond type', lookup(options.diamondTypes, 'diamondType')],
      ['Diamond size', lookup(options.solitaireSizes, 'diamondSize') || get('diamondSize')],
      ['Budget', options.budget?.enabled ? `₹${get('budget')}` : ''], ['Design notes', get('sampleDesign')],
      ['Additional requirements', get('requirements')],
    ].filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`);
    const message = `Custom jewellery request\n${selections.join('\n')}`.slice(0, 2000);
    setBusy(true); setError('');
    try {
      await api.post(enquiryPath('general'), {
        name: get('customerName'), phone: normalizeIndianMobile(get('customerPhone')), email: get('customerEmail'),
        location: get('city'), message, source: 'custom_jewellery', sample: sampleImage ? sampleImage.split(',')[1] : undefined,
      }, { timeout: 30000 });
      setSubmitted(true);
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || requestError.message || 'Your request could not be sent. Please try again.');
    } finally { setBusy(false); }
  }

  if (loading) return <div className="custom-request-state" role="status">Loading customization options…</div>;
  if (loadError) return <div className="custom-request-state" role="alert"><p>{loadError}</p><button className="btn line bl" type="button" onClick={load}>Try again</button></div>;
  if (submitted) return <div className="custom-request-success" role="status"><span><Check aria-hidden="true" /></span><h4>Thank you for your request</h4><p>Our jewellery team will contact you to discuss your design.</p><button className="btn navy bl" type="button" onClick={closeModal}>Done</button></div>;

  const show = (key) => visible(field(key));
  const budget = options.budget || {};
  const guideEnabled = guideImages.length > 0;
  const usablePurities = enabled(options.purities || []).filter((item) => String(item.key).trim() !== '14' && !/\b14\s*kt\b/i.test(item.label));
  const usableColours = enabled(options.goldColours || []);

  return <div className="custom-request-wrap">
    <p className="custom-request-intro">Tell us what you have in mind. Our team will help you shape the details.</p>
    {guideEnabled && <button type="button" className="custom-request-guide" onClick={() => setGuideOpen(true)}><BookOpen size={17} aria-hidden="true" />Guide</button>}
    <form id="custom-request-form" className="custom-request-form" onSubmit={submit}>
      <section className="custom-request-section">
        <div className="custom-request-section-title"><span>01</span><div><h4>Your design</h4><p>Choose the category and the details you already know.</p></div></div>
        <div className="custom-request-grid">
          <label className="custom-request-field" htmlFor="custom-productCategory"><span>{field('productCategory').label || 'Jewellery category'} *</span>
            <span className="custom-request-select"><select id="custom-productCategory" name="productCategory" required value={categorySlug} onChange={(event) => { setValue('productCategory', event.target.value); setValue('productSize', ''); setValue('otherSize', ''); }}><option value="">Select a category</option>{categories.map((category) => <option key={category._id || category.slug} value={category.slug}>{category.name}</option>)}</select><ChevronDown size={17} aria-hidden="true" /></span>
          </label>
          <label className="custom-request-field" htmlFor="custom-productName"><span>Product or design name</span><input id="custom-productName" name="productName" value={values.productName || ''} onChange={(event) => setValue('productName', event.target.value)} placeholder="For example, a diamond ring" maxLength={140} /></label>
          {show('goldPurity') && renderSelect(field('goldPurity'), 'goldPurity', usablePurities, 'Choose gold purity')}
          {show('goldColour') && renderSelect(field('goldColour'), 'goldColour', usableColours, 'Choose gold colour')}
          {sizeCategory && <>
            {renderSelect({ label: isRingCategory ? 'Ring size' : 'Bangle size', required: true }, 'productSize', [...sizeChoices, { key: 'other', label: 'Other', enabled: true, displayOrder: 21 }], 'Choose size')}
            {values.productSize === 'other' && <label className="custom-request-field" htmlFor="custom-otherSize"><span>Enter your size</span><input id="custom-otherSize" name="otherSize" required value={values.otherSize || ''} onChange={(event) => setValue('otherSize', event.target.value)} placeholder="Enter your size or measurement" maxLength={80} /></label>}
          </>}
          {show('typeGauge') && renderSelect(field('typeGauge'), 'typeGauge', options.typeGauge || [])}
          {enabled(options.diamondTypes || []).length > 0 && renderSelect({ label: 'Diamond type' }, 'diamondType', options.diamondTypes, 'Choose diamond type')}
          {show('diamondSize') && (values.diamondType === 'solitaire' && enabled(options.solitaireSizes || []).length
            ? renderSelect(field('diamondSize'), 'diamondSize', options.solitaireSizes, 'Choose diamond size')
            : renderText(field('diamondSize'), 'diamondSize', 'text', field('diamondSize').placeholder || 'Enter diamond size'))}
          {show('budget') && budget.enabled && <label className="custom-request-field" htmlFor="custom-budget"><span>{field('budget').label || 'Estimated budget'} (₹)</span><input id="custom-budget" name="budget" type="number" min={budget.minPaise / 100} max={budget.maxPaise / 100} step={budget.stepPaise / 100 || 'any'} value={values.budget || ''} onChange={(event) => setValue('budget', event.target.value)} placeholder="Enter your budget" />{field('budget').helperText && <small>{field('budget').helperText}</small>}</label>}
          {show('sampleDesign') && <div className="custom-request-field custom-request-wide"><label htmlFor="custom-sampleDesign">{field('sampleDesign').label || 'Design reference'}</label><textarea id="custom-sampleDesign" name="sampleDesign" rows={2} value={values.sampleDesign || ''} onChange={(event) => setValue('sampleDesign', event.target.value)} placeholder={field('sampleDesign').placeholder || 'Describe a reference design or style'} maxLength={400} /><label className="custom-request-upload" htmlFor="custom-sampleImage"><span>{sampleImage ? 'Change reference image' : 'Attach a reference image'}</span><small>JPG, PNG, or WebP · up to 700 KB</small><input id="custom-sampleImage" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (!file) return; if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 700 * 1024) { setError('Choose a JPG, PNG, or WebP image up to 700 KB.'); return; } const reader = new FileReader(); reader.onload = () => { setSampleImage(String(reader.result || '')); setError(''); }; reader.onerror = () => setError('The reference image could not be read. Please try again.'); reader.readAsDataURL(file); }} /></label>{sampleImage && <div className="custom-request-image-preview"><img src={sampleImage} alt="Your design reference" /><button type="button" onClick={() => setSampleImage('')}>Remove image</button></div>}</div>}
          {show('requirements') && <label className="custom-request-field custom-request-wide" htmlFor="custom-requirements"><span>{field('requirements').label || 'Anything else we should know?'}</span><textarea id="custom-requirements" name="requirements" rows={3} value={values.requirements || ''} onChange={(event) => setValue('requirements', event.target.value)} placeholder={field('requirements').placeholder || 'Share any preferences or details'} maxLength={1000} /></label>}
        </div>
      </section>
      <section className="custom-request-section">
        <div className="custom-request-section-title"><span>02</span><div><h4>Your contact details</h4><p>We’ll get in touch to discuss your request.</p></div></div>
        <div className="custom-request-grid">
          {renderText(field('customerName'), 'customerName', 'text', 'Your name')}
          {renderText(field('customerPhone'), 'customerPhone', 'tel', '10-digit mobile number')}
          {renderText(field('customerEmail'), 'customerEmail', 'email', 'you@example.com')}
          <label className="custom-request-field" htmlFor="custom-city"><span>City</span><input id="custom-city" name="city" autoComplete="address-level2" required value={values.city || ''} onChange={(event) => setValue('city', event.target.value)} placeholder="Your city" maxLength={120} /></label>
        </div>
      </section>
      {error && <p className="custom-request-error" role="alert">{error}</p>}
      <div className="custom-request-submit"><small>No payment is taken with this request.</small><button className="btn gold" type="submit" disabled={busy}>{busy ? 'Sending…' : settings.form.submitText && !/payment|advance/i.test(settings.form.submitText) ? settings.form.submitText : 'Send customization request'}</button></div>
    </form>

    {guideOpen && <div className="custom-guide-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setGuideOpen(false); }}>
      <section className="custom-guide-dialog" role="dialog" aria-modal="true" aria-label="Jewellery size guide" onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); setGuideOpen(false); } }}>
        <header><div><small>BLUMAQ JEWELLERY GUIDE</small><h3>{settings.guide.buttonText || 'Size guide'}</h3></div><button type="button" className="custom-guide-close" onClick={() => setGuideOpen(false)} aria-label="Close guide"><X /></button></header>
        <div className="custom-guide-gallery">{guideImages.map((item, index) => <figure key={item._id || index}>
          <img src={item.static ? item.image : assetUrl(item.image, 'l')} alt={item.caption || `Jewellery guide ${index + 1}`} />
          {item.caption && <figcaption>{item.caption}</figcaption>}
        </figure>)}</div>
      </section>
    </div>}
  </div>;
}
