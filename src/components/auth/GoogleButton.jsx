import { useEffect, useRef, useState } from 'react';
import { Chrome } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';

// Public OAuth client id (safe to expose). Set VITE_GOOGLE_CLIENT_ID when the site is built.
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const SCRIPT = 'https://accounts.google.com/gsi/client';

let scriptPromise;
function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  scriptPromise ??= new Promise((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = SCRIPT;
    tag.async = true;
    tag.onload = () => resolve(window.google);
    tag.onerror = () => {
      scriptPromise = undefined;
      reject(new Error('Could not reach Google. Check your connection and try again.'));
    };
    document.head.appendChild(tag);
  });
  return scriptPromise;
}

// "Continue with Google" for the log in / sign up forms.
// role + country are sent with the Google token (country is used when the Google account is new).
export default function GoogleButton({ role = 'fan', country, remember = false, onSuccess, onError }) {
  const { loginWithGoogle } = useAuth();
  const holder = useRef(null);
  // Google keeps calling the callback it was initialised with, so read the latest props from a ref.
  const latest = useRef({});
  latest.current = { role, country, remember, onSuccess, onError, loginWithGoogle };
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!CLIENT_ID) return undefined;
    let cancelled = false;
    loadGoogle()
      .then((google) => {
        if (cancelled || !holder.current) return;
        google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: async ({ credential }) => {
            const { role: r, country: c, remember: rem, onSuccess: ok, onError: fail, loginWithGoogle: signIn } = latest.current;
            try {
              ok?.(await signIn({ idToken: credential, role: r, country: c, remember: rem }));
            } catch (err) {
              fail?.(err.message);
            }
          },
        });
        google.accounts.id.renderButton(holder.current, {
          type: 'standard',
          theme: 'filled_black',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          width: Math.min(holder.current.offsetWidth || 220, 400),
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setFailed(true);
        latest.current.onError?.(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!CLIENT_ID || failed) {
    return (
      <button
        type="button"
        className="auth-form__social-btn"
        onClick={() => onError?.('Google sign-in is not available right now. Please use your email instead.')}
      >
        <Chrome size={16} />
        Google
      </button>
    );
  }
  return <div ref={holder} style={{ flex: 1, minHeight: 40, display: 'flex', justifyContent: 'center' }} />;
}
