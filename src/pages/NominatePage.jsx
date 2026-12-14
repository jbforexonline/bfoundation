import { useState } from 'react';
import { User, Mail, Award, FileText, Link2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageHero from '../components/PageHero';
import Notice from '../components/ui/Notice';
import PhotoField from '../components/ui/PhotoField';
import useApi from '../hooks/useApi';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import '../components/auth/AuthForm.scss';
import './NominatePage.scss';

const CATEGORIES = [
  'Best TikToker', 'Best YouTuber', 'Best Musician', 'Best Comedian', 'Best Journalist',
  'Best Influencer', 'Best Footballer', 'Best Dancer', 'Best DJ', 'Best Actor', 'Entrepreneur',
];

const INITIAL_FORM = {
  nomineeName: '',
  category: CATEGORIES[0],
  yourName: '',
  yourEmail: '',
  nomineePhoto: '',
  nomineeLink: '',
  reason: '',
};

export default function NominatePage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [loading, setLoading] = useState(false);
  const { isLoggedIn } = useAuth();
  const { data: catData } = useApi('/categories');
  const categoryNames = catData?.categories?.length ? catData.categories.map((c) => c.name) : CATEGORIES;

  const update = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const validate = () => {
    const next = {};
    if (!form.nomineeName.trim()) next.nomineeName = 'Nominee name is required.';
    if (!form.yourName.trim()) next.yourName = 'Your name is required.';
    if (!form.yourEmail.trim()) next.yourEmail = 'Your email is required.';
    else if (!/^\S+@\S+\.\S+$/.test(form.yourEmail)) next.yourEmail = 'Enter a valid email address.';
    const link = form.nomineeLink.trim();
    if (link && !/^https?:\/\/\S+\.\S+/i.test(link)) next.nomineeLink = 'Enter a valid link (https://...).';
    if (!form.reason.trim() || form.reason.trim().length < 20) {
      next.reason = 'Tell us a bit more — at least 20 characters.';
    }
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    setApiError(null);
    setSubmitted(false);
    if (Object.keys(next).length === 0) {
      setLoading(true);
      try {
        await api('/nominations', { method: 'POST', body: form, auth: isLoggedIn });
      } catch (err) {
        setErrors(err.fieldErrors ?? {});
        // Already nominated → point people to the existing nomination so they can support it.
        setApiError({ message: err.message, duplicate: err.code === 'NOMINATION_EXISTS' });
        setLoading(false);
        return;
      }
      setLoading(false);
      setSubmitted(true);
      setForm(INITIAL_FORM);
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Nominate"
        title="Recognize a talent"
        description="Know someone doing exceptional work in music, sport, business, media, or their community? Put them forward for this year's awards."
      />

      <section className="nominate-page section">
        <div className="nominate-page__inner">
          <div className="nominate-page__form-card">
            {apiError && (
              <Notice tone="error">
                {apiError.message}{' '}
                {apiError.duplicate && (
                  <Link to="/community-nominations" style={{ color: 'inherit', textDecoration: 'underline' }}>
                    See community nominations
                  </Link>
                )}
              </Notice>
            )}
            {submitted && (
              <p className="auth-form__success" role="status">
                Thanks — your nomination has been submitted for review.
              </p>
            )}

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              <div className="auth-form__field">
                <label htmlFor="nominee-name">Nominee&rsquo;s full name</label>
                <div className="auth-form__input-wrap">
                  <User size={16} />
                  <input
                    id="nominee-name"
                    type="text"
                    placeholder="Who are you nominating?"
                    value={form.nomineeName}
                    onChange={update('nomineeName')}
                  />
                </div>
                {errors.nomineeName && <span className="auth-form__error">{errors.nomineeName}</span>}
              </div>

              <div className="auth-form__field">
                <label htmlFor="nominee-category">Award category</label>
                <div className="auth-form__input-wrap auth-form__input-wrap--select">
                  <Award size={16} />
                  <select id="nominee-category" value={form.category} onChange={update('category')}>
                    {categoryNames.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <PhotoField
                id="nominee-photo"
                label="Nominee's photo"
                url={form.nomineePhoto}
                onChange={(nomineePhoto) => setForm((prev) => ({ ...prev, nomineePhoto }))}
                error={errors.nomineePhoto}
                hint="JPG, PNG or WEBP, up to 5 MB."
              />

              <div className="auth-form__field">
                <label htmlFor="nominee-link">Link to the nominee&rsquo;s page or profile (optional)</label>
                <div className="auth-form__input-wrap">
                  <Link2 size={16} />
                  <input
                    id="nominee-link"
                    type="url"
                    placeholder="https://instagram.com/…"
                    value={form.nomineeLink}
                    onChange={update('nomineeLink')}
                  />
                </div>
                {errors.nomineeLink && <span className="auth-form__error">{errors.nomineeLink}</span>}
              </div>

              <div className="auth-form__row">
                <div className="auth-form__field">
                  <label htmlFor="your-name">Your name</label>
                  <div className="auth-form__input-wrap">
                    <User size={16} />
                    <input
                      id="your-name"
                      type="text"
                      placeholder="Full name"
                      value={form.yourName}
                      onChange={update('yourName')}
                    />
                  </div>
                  {errors.yourName && <span className="auth-form__error">{errors.yourName}</span>}
                </div>

                <div className="auth-form__field">
                  <label htmlFor="your-email">Your email</label>
                  <div className="auth-form__input-wrap">
                    <Mail size={16} />
                    <input
                      id="your-email"
                      type="email"
                      placeholder="you@example.com"
                      value={form.yourEmail}
                      onChange={update('yourEmail')}
                    />
                  </div>
                  {errors.yourEmail && <span className="auth-form__error">{errors.yourEmail}</span>}
                </div>
              </div>

              <div className="auth-form__field">
                <label htmlFor="reason">Why do they deserve this recognition?</label>
                <div className="auth-form__input-wrap nominate-page__textarea-wrap">
                  <FileText size={16} />
                  <textarea
                    id="reason"
                    rows={5}
                    placeholder="Tell us about their impact, achievements, or story..."
                    value={form.reason}
                    onChange={update('reason')}
                  />
                </div>
                {errors.reason && <span className="auth-form__error">{errors.reason}</span>}
              </div>

              <button type="submit" className="btn btn--gold auth-form__submit" disabled={loading}>
                {loading ? 'Submitting…' : 'Submit Nomination'}
              </button>
            </form>
          </div>

          <aside className="nominate-page__aside">
            <h3>How nominations work</h3>
            <ol>
              <li>Submit a nominee with a short reason for their recognition.</li>
              <li>Our team reviews every submission against the category guidelines.</li>
              <li>Approved nominees are added to the public voting ballot.</li>
              <li>Fans vote, and winners are celebrated at the awards.</li>
            </ol>
          </aside>
        </div>
      </section>
    </>
  );
}
