import { useState } from 'react';
import api from '@/api/client';
import { enquiryPath } from '@/api/siteRequests';
import useUiStore from '@/stores/uiStore';
import { isValidIndianMobile, normalizeIndianMobile, MOBILE_ERROR } from '@/utils/phone';
import './Customization.css';

async function sampleImage(file) {
  if (!file?.size) return undefined;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error('Choose a JPG, PNG or WebP up to 5 MB.');
  }
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  for (const quality of [0.9, 0.75, 0.55]) {
    const encoded = canvas.toDataURL('image/jpeg', quality).split(',')[1];
    if (encoded.length <= 900000) return encoded;
  }
  throw new Error('Please choose a smaller image.');
}

export default function Customization({ data }) {
  const { selection, sizes, purities, solitaire } = data;
  const [size, setSize] = useState(selection.size || '');
  const [otherSize, setOtherSize] = useState('');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const close = useUiStore(s => s.closeModal);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const value = key => fields.get(key)?.trim();
    if (!isValidIndianMobile(normalizeIndianMobile(value('phone')))) { setError(`${MOBILE_ERROR}.`); return; }
    setBusy(true);
    setError('');
    try {
      const sample = await sampleImage(file);
      const message = [
        'Customization request', value('product'), value('purity') + ' ' + value('metal'),
        selection.q, sizes.length > 0 && 'Size ' + (value('otherSize') || value('size')),
        sizes.length > 0 && value('gauge') + ' gauge',
        solitaire && value('carats') + ' ct solitaire',
        'Budget INR ' + value('budget'),
        fields.has('advance') ? 'Send online advance payment link after quote approval' : 'Quote only',
      ].filter(Boolean).join(' | ');
      await api.post(enquiryPath('product'), {
        productCode: data.code, name: value('name'), phone: normalizeIndianMobile(value('phone')),
        email: value('email'), location: value('city'), message, sample, source: 'customization',
      }, { timeout: 30000 });
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.error?.message || (err.isAxiosError
        ? 'Could not send your request. Please check your connection and try again.'
        : err.name === 'InvalidStateError' ? 'Unable to read this image.' : err.message));
    } finally {
      setBusy(false);
    }
  }

  if (done) return <div className="design-done" role="status">
    <h3>Request received</h3>
    <p>We&apos;ll contact you with a quote for {data.name}. No payment has been taken.</p>
    <button className="btn navy" onClick={close}>Done</button>
  </div>;

  return (
    <form className="design-form" onSubmit={submit}>
      <div className="pv">
        {data.image && <img alt="" src={data.image} />}
        <div><b>{data.name}</b><small>{data.code} &middot; {selection.col} gold &middot; {selection.q}</small></div>
      </div>
      <label>Product name<input name="product" defaultValue={data.name} required maxLength={140} pattern=".*\S.*" /></label>
      <label>Gold purity<select name="purity" defaultValue={selection.pur}>
        {purities.map(item => <option key={item}>{item}</option>)}
      </select></label>
      {/* A customisation request can ask for any metal, not only the one this design is listed in. */}
      <label>Metal<select name="metal" defaultValue={`${selection.col || 'Yellow'} gold`}>
        {['Yellow gold', 'Rose gold', 'White gold'].map(item => <option key={item}>{item}</option>)}
      </select></label>
      {sizes.length > 0 && <>
        <div className="design-sizes">
          <label>Product size<select required={!otherSize.trim()} name="size" value={size}
            onChange={e => { setSize(e.target.value); setOtherSize(''); }}>
            <option value="">Select size</option>
            {sizes.map(item => <option key={item}>{item}</option>)}
          </select></label>
          <label>Other product size<input name="otherSize" type="text" maxLength={40}
            placeholder="Enter a custom size" value={otherSize}
            onChange={e => { setOtherSize(e.target.value); if (e.target.value.trim()) setSize(''); }} /></label>
        </div>
        <label>Gauge type<select required name="gauge" defaultValue="">
          <option value="">Select gauge</option><option>Metal</option><option>Plastic</option>
        </select></label>
      </>}
      {solitaire && <label>Diamond size (ct)<input type="number" name="carats" required min="0.01" step="0.01" placeholder="0.50" /></label>}
      <label>Budget (&#8377;)<input type="number" min="1" name="budget" required placeholder="Enter amount" /></label>
      <label className="design-file">
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M3 15v5h18v-5" /></svg>
        <span>Sample design<small>{file?.name || 'Optional - JPG, PNG or WebP up to 5 MB'}</small></span>
        <strong>Browse</strong>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setFile(e.target.files[0])} />
      </label>
      {file && <button type="button" onClick={e => {
        e.currentTarget.form.querySelector('[type=file]').value = '';
        setFile(null);
      }}>Remove sample</button>}
      <h4>Contact details</h4>
      <label>Full name<input name="name" autoComplete="name" required maxLength={120} pattern=".*\S.*" /></label>
      <label>Mobile number<input name="phone" type="tel" autoComplete="tel-national" inputMode="numeric" placeholder="10-digit number" required pattern="[6-9][0-9]{9}" maxLength={10} title={MOBILE_ERROR} onChange={(event) => { event.target.value = normalizeIndianMobile(event.target.value); }} /></label>
      <label>Email<input type="email" name="email" autoComplete="email" required maxLength={254} /></label>
      <label>City<input name="city" autoComplete="address-level2" required maxLength={120} pattern=".*\S.*" /></label>
      <label className="design-advance">
        <input type="checkbox" name="advance" />
        <span>Pay the advance online<small>Request a payment link after you approve the quote. Nothing is charged now.</small></span>
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="btn gold" disabled={busy}>{busy ? 'Sending...' : 'Request a quote'}</button>
    </form>
  );
}
