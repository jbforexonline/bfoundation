import { useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { api } from '../../api/client';
import './PhotoField.scss';

const MAX_MB = 5;

// Upload a photo: choosing a file sends it to the server right away and gives back its public address
// through onChange(url). `url` is the current value (empty when there is no photo).
export default function PhotoField({ id, label = 'Photo', url, onChange, error, hint, required = false }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProblem('');
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setProblem('Use a JPG, PNG or WEBP image.');
    if (file.size > MAX_MB * 1024 * 1024) return setProblem(`The photo must be ${MAX_MB} MB or smaller.`);
    setBusy(true);
    try {
      const form = new FormData();
      form.append('photo', file);
      const data = await api('/uploads/photo', { method: 'POST', form, auth: false });
      onChange(data.url);
    } catch (err) {
      setProblem(err.message);
    } finally {
      setBusy(false);
    }
  };

  const shownError = problem || error;
  return (
    <div className="auth-form__field photo-field">
      <label htmlFor={id}>
        {label}
        {required ? '' : ' (optional)'}
      </label>
      <div className="photo-field__box">
        {url ? (
          <div className="photo-field__preview">
            <img src={url} alt="Selected" />
            <button type="button" aria-label="Remove photo" onClick={() => onChange('')}>
              <X size={14} />
            </button>
          </div>
        ) : (
          <button type="button" className="photo-field__pick" disabled={busy} onClick={() => input.current?.click()}>
            <Camera size={18} />
            {busy ? 'Uploading…' : 'Upload a photo'}
          </button>
        )}
        <input ref={input} id={id} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pick} />
        {url && (
          <button type="button" className="photo-field__change" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? 'Uploading…' : 'Change'}
          </button>
        )}
      </div>
      {hint && !shownError && <span className="photo-field__hint">{hint}</span>}
      {shownError && <span className="auth-form__error">{shownError}</span>}
    </div>
  );
}
