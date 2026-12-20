import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  ConfirmationResult,
  createUserWithEmailAndPassword,
  RecaptchaVerifier,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { HERO_IMAGE } from '../utils/season';

export interface InstagramAuthUser {
  id: string;
  username: string;
}

interface AuthGateProps {
  /** Shown when a Firebase Email/Password user has signed in but not yet verified their email */
  unverifiedUser?: User | null;
  onInstagramConnected: (user: InstagramAuthUser) => void;
  onEmailVerified: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onPendingBirthDate?: (birthDate: string) => void;
  onPendingBodyStats?: (stats: { heightCm?: number; weightKg?: number }) => void;
  onBack?: () => void;
}

type AuthTab = 'email' | 'phone';
type EmailMode = 'signin' | 'signup' | 'reset';

function mapFirebaseAuthError(error: unknown): string {
  const code =
    error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
      ? error.code
      : '';
  const msg = error instanceof Error ? error.message : String(error);

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your details and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Please allow popups and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    case 'auth/invalid-phone-number':
      return 'Enter a valid phone number including country code (e.g. +15551234567).';
    case 'auth/invalid-verification-code':
      return 'That verification code is incorrect. Please check the SMS and try again.';
    case 'auth/code-expired':
      return 'That verification code expired. Request a new code to continue.';
    case 'auth/captcha-check-failed':
      return 'Security verification failed. Please refresh and try again.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled yet in Firebase Authentication.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized yet in Firebase Authentication settings.';
    default:
      return msg || 'Unable to sign in right now. Please try again.';
  }
}

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.9 3.5 14.7 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#4285F4"
        d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.4-1.2 2.6-2.6 3.3l3.1 2.4c1.8-1.7 3.1-4.2 3.1-8z"
      />
      <path
        fill="#FBBC05"
        d="M6 12c0-.7.1-1.3.3-1.9L3.2 7.7C2.7 9 2.5 10.5 2.5 12s.2 3 .7 4.3l3.1-2.4C6.1 13.3 6 12.7 6 12z"
      />
      <path
        fill="#34A853"
        d="M12 21.5c2.7 0 5-.9 6.6-2.4l-3.1-2.4c-.9.6-2 .9-3.5.9-2.7 0-5-1.8-5.7-4.3l-3.1 2.4C4.7 19.2 8.1 21.5 12 21.5z"
      />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id="ig-grad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#F58529" />
          <stop offset="50%" stopColor="#DD2A7B" />
          <stop offset="100%" stopColor="#8134AF" />
        </linearGradient>
      </defs>
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="url(#ig-grad)" />
      <circle cx="12" cy="12" r="4.2" fill="none" stroke="#fff" strokeWidth="1.8" />
      <circle cx="17.2" cy="6.8" r="1.1" fill="#fff" />
    </svg>
  );
}

export function AuthGate({
  unverifiedUser,
  onInstagramConnected,
  onEmailVerified,
  onSignOut,
  onPendingBirthDate,
  onPendingBodyStats,
  onBack,
}: AuthGateProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [authTab, setAuthTab] = useState<AuthTab>('email');
  const [emailMode, setEmailMode] = useState<EmailMode>('signin');

  // Shared UI status
  const [busyMethod, setBusyMethod] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  // Email / password state
  const [displayName, setDisplayName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const todayIso = new Date().toISOString().slice(0, 10);

  // Phone OTP state
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);
  const recaptchaContainerRef = useRef<HTMLDivElement | null>(null);

  // Instagram popup tracking
  const igPopupRef = useRef<Window | null>(null);
  const igPollRef = useRef<number | null>(null);

  const stopIgPolling = () => {
    if (igPollRef.current !== null) {
      window.clearInterval(igPollRef.current);
      igPollRef.current = null;
    }
  };

  // Cleanup reCAPTCHA and popup polling on unmount
  useEffect(() => {
    return () => {
      stopIgPolling();
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // ignore cleanup failure
        }
        recaptchaRef.current = null;
      }
    };
  }, []);

  // Listen for Instagram OAuth popup postMessage (strict same-origin + source check)
  useEffect(() => {
    const checkInstagramStatus = async () => {
      try {
        const res = await fetch('/api/auth/instagram/status', {
          credentials: 'include',
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          connected: boolean;
          user: InstagramAuthUser | null;
        };
        if (data.connected && data.user) {
          onInstagramConnected(data.user);
        }
      } catch {
        // ignore transient network failure
      }
    };

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (!igPopupRef.current || event.source !== igPopupRef.current) return;

      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopIgPolling();
        igPopupRef.current = null;
        setBusyMethod(null);
        setErrorMsg('');
        void checkInstagramStatus();
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopIgPolling();
        igPopupRef.current = null;
        setBusyMethod(null);
        setErrorMsg(
          typeof event.data.error === 'string'
            ? event.data.error
            : 'Instagram sign-in could not be completed.'
        );
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [onInstagramConnected]);

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setBusyMethod('google');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setErrorMsg(mapFirebaseAuthError(error));
    } finally {
      setBusyMethod(null);
    }
  };

  const handleInstagramSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setBusyMethod('instagram');
    try {
      const response = await fetch('/api/auth/instagram/url', {
        credentials: 'include',
      });
      const payload = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !payload.url) {
        setBusyMethod(null);
        setErrorMsg(
          payload.error ||
            'Instagram login is not available yet. You can sign in with Google, Phone Number, or Email.'
        );
        return;
      }

      const popup = window.open(payload.url, 'instagram_oauth_popup', 'width=560,height=700');
      if (!popup) {
        setBusyMethod(null);
        setErrorMsg('Please allow popups for this site to sign in with Instagram.');
        return;
      }

      igPopupRef.current = popup;
      stopIgPolling();
      igPollRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        stopIgPolling();
        igPopupRef.current = null;
        setBusyMethod(null);
        try {
          const statusRes = await fetch('/api/auth/instagram/status', {
            credentials: 'include',
          });
          if (statusRes.ok) {
            const data = (await statusRes.json()) as {
              connected: boolean;
              user: InstagramAuthUser | null;
            };
            if (data.connected && data.user) {
              onInstagramConnected(data.user);
            }
          }
        } catch {
          // ignore manual close check errors
        }
      }, 500);
    } catch {
      setBusyMethod(null);
      setErrorMsg('Could not start Instagram sign-in. Please try again.');
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Please enter your email address.');
      return;
    }

    if (emailMode === 'reset') {
      setBusyMethod('email');
      try {
        await sendPasswordResetEmail(auth, trimmedEmail);
        setInfoMsg('Password reset link sent. Check your inbox and spam folder.');
      } catch (error) {
        setErrorMsg(mapFirebaseAuthError(error));
      } finally {
        setBusyMethod(null);
      }
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setBusyMethod('email');
    try {
      if (emailMode === 'signup') {
        const cleanName = displayName.trim();
        if (cleanName.length < 2) {
          setErrorMsg('Please enter a display name (at least 2 characters).');
          setBusyMethod(null);
          return;
        }
        if (birthDate && (birthDate < '1900-01-01' || birthDate > todayIso)) {
          setErrorMsg('Please enter a valid date of birth.');
          setBusyMethod(null);
          return;
        }
        const parsedHeight = heightCm.trim() ? Number(heightCm) : undefined;
        const parsedWeight = weightKg.trim() ? Number(weightKg) : undefined;
        if (
          parsedHeight !== undefined &&
          (!Number.isFinite(parsedHeight) || parsedHeight < 50 || parsedHeight > 280)
        ) {
          setErrorMsg('Height must be between 50 and 280 cm.');
          setBusyMethod(null);
          return;
        }
        if (
          parsedWeight !== undefined &&
          (!Number.isFinite(parsedWeight) || parsedWeight < 20 || parsedWeight > 400)
        ) {
          setErrorMsg('Weight must be between 20 and 400 kg.');
          setBusyMethod(null);
          return;
        }
        if (birthDate && onPendingBirthDate) {
          onPendingBirthDate(birthDate);
        }
        if ((parsedHeight !== undefined || parsedWeight !== undefined) && onPendingBodyStats) {
          onPendingBodyStats({ heightCm: parsedHeight, weightKg: parsedWeight });
        }
        const credential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        await updateProfile(credential.user, { displayName: cleanName.slice(0, 60) });
        await sendEmailVerification(credential.user);
        setInfoMsg('Verification email sent. Confirm your email to enter disc.yy.');
      } else {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      }
    } catch (error) {
      setErrorMsg(mapFirebaseAuthError(error));
    } finally {
      setBusyMethod(null);
    }
  };

  const getOrCreateRecaptcha = () => {
    if (recaptchaRef.current) {
      return recaptchaRef.current;
    }
    if (!recaptchaContainerRef.current) {
      throw new Error('Verification container is not ready. Please try again.');
    }
    recaptchaRef.current = new RecaptchaVerifier(auth, recaptchaContainerRef.current, {
      size: 'invisible',
    });
    return recaptchaRef.current;
  };

  const resetRecaptcha = () => {
    if (recaptchaRef.current) {
      try {
        recaptchaRef.current.clear();
      } catch {
        // ignore clear error
      }
      recaptchaRef.current = null;
    }
  };

  const handleSendPhoneCode = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const normalized = phoneNumber.replace(/[\s()-]/g, '');
    if (!/^\+[1-9]\d{6,14}$/.test(normalized)) {
      setErrorMsg('Include your country code, e.g. +15551234567 or +33612345678.');
      return;
    }

    setBusyMethod('phone-send');
    try {
      const verifier = getOrCreateRecaptcha();
      const result = await signInWithPhoneNumber(auth, normalized, verifier);
      setConfirmationResult(result);
      setVerificationCode('');
      setInfoMsg(`SMS code sent to ${normalized}.`);
    } catch (error) {
      resetRecaptcha();
      setErrorMsg(mapFirebaseAuthError(error));
    } finally {
      setBusyMethod(null);
    }
  };

  const handleVerifyPhoneCode = async (e: FormEvent) => {
    e.preventDefault();
    if (!confirmationResult) return;
    setErrorMsg('');
    setInfoMsg('');

    const cleanCode = verificationCode.replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      setErrorMsg('Enter the 6-digit code from your text message.');
      return;
    }

    setBusyMethod('phone-verify');
    try {
      await confirmationResult.confirm(cleanCode);
    } catch (error) {
      setErrorMsg(mapFirebaseAuthError(error));
    } finally {
      setBusyMethod(null);
    }
  };

  const handleCheckVerification = async () => {
    if (!unverifiedUser) return;
    setErrorMsg('');
    setInfoMsg('');
    setBusyMethod('verify-check');
    try {
      await unverifiedUser.reload();
      if (auth.currentUser?.emailVerified) {
        await onEmailVerified();
      } else {
        setErrorMsg('Your email is not verified yet. Open the link we sent to your inbox.');
      }
    } catch (error) {
      setErrorMsg(mapFirebaseAuthError(error));
    } finally {
      setBusyMethod(null);
    }
  };

  const handleResendVerification = async () => {
    if (!unverifiedUser) return;
    setErrorMsg('');
    setInfoMsg('');
    setBusyMethod('verify-resend');
    try {
      await sendEmailVerification(unverifiedUser);
      setInfoMsg(`Verification email re-sent to ${unverifiedUser.email}.`);
    } catch (error) {
      setErrorMsg(mapFirebaseAuthError(error));
    } finally {
      setBusyMethod(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#07080D] text-[#F4F6FB] relative flex items-center justify-center px-4 py-10 overflow-hidden">
      {/* Ambient right-aligned hero portrait matching app DNA */}
      {!heroImgFailed && (
        <img
          src={HERO_IMAGE}
          alt="disc.yy athlete backdrop"
          referrerPolicy="no-referrer"
          onError={() => setHeroImgFailed(true)}
          className="hidden lg:block fixed inset-y-0 right-0 h-full w-auto object-contain object-right opacity-45 pointer-events-none select-none"
        />
      )}
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_22%_18%,rgba(91,124,255,0.16),transparent_45%)] pointer-events-none" />
      <div className="fixed inset-0 bg-gradient-to-r from-[#07080D] via-[#07080D]/88 to-[#07080D]/40 pointer-events-none" />

      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="space-y-2 text-center">
          <span className="font-display text-3xl font-bold tracking-tight text-white block">
            disc.yy
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white leading-[1.06]">
            {unverifiedUser ? 'Verify Your Email' : 'Sign In to Enter the Arena'}
          </h1>
          <p className="text-sm text-[#9AA4B8] max-w-sm mx-auto leading-relaxed">
            {unverifiedUser
              ? `We sent a confirmation link to ${unverifiedUser.email}. Verify your email to unlock ranked play and cloud sync.`
              : 'Sign in with Google, Instagram, phone number, or email and password to access your training dashboard.'}
          </p>
        </div>

        <div className="bg-[#10121C]/95 backdrop-blur-md border border-white/[0.1] rounded-2xl p-6 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.85)] space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="bg-rose-500/10 border border-rose-500/30 rounded-xl px-3.5 py-2.5 text-xs text-rose-200 leading-relaxed"
            >
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3.5 py-2.5 text-xs text-emerald-200 leading-relaxed"
            >
              {infoMsg}
            </div>
          )}

          {unverifiedUser ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                <ShieldCheck className="w-5 h-5 text-[#7C9BFF] shrink-0" />
                <div className="text-xs text-[#C7D0E0] leading-relaxed">
                  Click the verification link in your email inbox, then press the button below to continue.
                </div>
              </div>

              <button
                type="button"
                disabled={busyMethod !== null}
                onClick={() => void handleCheckVerification()}
                className="w-full h-11 bg-[#5B7CFF] hover:bg-[#4969F5] disabled:opacity-60 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
              >
                {busyMethod === 'verify-check' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>I&apos;ve Verified My Email</span>
              </button>

              <button
                type="button"
                disabled={busyMethod !== null}
                onClick={() => void handleResendVerification()}
                className="w-full h-10 bg-white/[0.05] hover:bg-white/[0.09] disabled:opacity-60 border border-white/10 text-white text-xs font-medium rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
              >
                {busyMethod === 'verify-resend' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>Resend Verification Email</span>
              </button>

              <button
                type="button"
                onClick={() => void onSignOut()}
                className="w-full py-2 text-xs text-[#9AA4B8] hover:text-white transition-colors"
              >
                Use a different account
              </button>
            </div>
          ) : (
            <>
              {/* Social Sign-In Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={busyMethod !== null}
                  onClick={() => void handleGoogleSignIn()}
                  className="h-11 px-4 bg-white hover:bg-zinc-100 disabled:opacity-60 text-[#0A0B0E] text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2.5 transition-colors whitespace-nowrap"
                >
                  {busyMethod === 'google' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <GoogleIcon />
                  )}
                  <span>Google</span>
                </button>

                <button
                  type="button"
                  disabled={busyMethod !== null}
                  onClick={() => void handleInstagramSignIn()}
                  className="h-11 px-4 bg-[#181B28] hover:bg-[#222638] disabled:opacity-60 border border-white/15 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2.5 transition-colors whitespace-nowrap"
                >
                  {busyMethod === 'instagram' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <InstagramIcon />
                  )}
                  <span>Instagram</span>
                </button>
              </div>

              {/* Divider */}
              <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#6F7B91]">
                <span className="h-px flex-1 bg-white/10" />
                <span>or continue with</span>
                <span className="h-px flex-1 bg-white/10" />
              </div>

              {/* Method Tabs: Email / Phone */}
              <div className="grid grid-cols-2 p-1 rounded-xl bg-[#07080D] border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('email');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className={`h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    authTab === 'email'
                      ? 'bg-[#181B28] text-white'
                      : 'text-[#9AA4B8] hover:text-white'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('phone');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className={`h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    authTab === 'phone'
                      ? 'bg-[#181B28] text-white'
                      : 'text-[#9AA4B8] hover:text-white'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Phone</span>
                </button>
              </div>

              {/* Email & Password Form */}
              {authTab === 'email' ? (
                <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3.5">
                  {emailMode === 'signup' && (
                    <>
                      <div className="space-y-1.5">
                        <label htmlFor="auth-name" className="text-xs font-medium text-[#C7D0E0] block">
                          Display Name
                        </label>
                        <input
                          id="auth-name"
                          type="text"
                          autoComplete="name"
                          required
                          maxLength={60}
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="Your athlete name"
                          className="w-full h-11 px-3.5 rounded-xl bg-[#07080D] border border-white/10 focus:border-[#5B7CFF] focus:outline-none text-sm text-white placeholder:text-[#5E687C]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="auth-birthdate" className="text-xs font-medium text-[#C7D0E0] block">
                          Date of Birth <span className="text-[#6F7B91] font-normal">(optional)</span>
                        </label>
                        <input
                          id="auth-birthdate"
                          type="date"
                          autoComplete="bday"
                          min="1900-01-01"
                          max={todayIso}
                          value={birthDate}
                          onChange={(e) => setBirthDate(e.target.value)}
                          className="w-full h-11 px-3.5 rounded-xl bg-[#07080D] border border-white/10 focus:border-[#5B7CFF] focus:outline-none text-sm text-white [color-scheme:dark]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1.5">
                          <label htmlFor="auth-height" className="text-xs font-medium text-[#C7D0E0] block">
                            Height (cm)
                          </label>
                          <input
                            id="auth-height"
                            type="number"
                            inputMode="decimal"
                            min={50}
                            max={280}
                            step="1"
                            value={heightCm}
                            onChange={(e) => setHeightCm(e.target.value)}
                            placeholder="178"
                            className="w-full h-11 px-3.5 rounded-xl bg-[#07080D] border border-white/10 focus:border-[#5B7CFF] focus:outline-none text-sm text-white placeholder:text-[#5E687C] font-mono tabular-nums"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label htmlFor="auth-weight" className="text-xs font-medium text-[#C7D0E0] block">
                            Weight (kg)
                          </label>
                          <input
                            id="auth-weight"
                            type="number"
                            inputMode="decimal"
                            min={20}
                            max={400}
                            step="0.1"
                            value={weightKg}
                            onChange={(e) => setWeightKg(e.target.value)}
                            placeholder="75"
                            className="w-full h-11 px-3.5 rounded-xl bg-[#07080D] border border-white/10 focus:border-[#5B7CFF] focus:outline-none text-sm text-white placeholder:text-[#5E687C] font-mono tabular-nums"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="auth-email" className="text-xs font-medium text-[#C7D0E0] block">
                      Email Address
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-11 px-3.5 rounded-xl bg-[#07080D] border border-white/10 focus:border-[#5B7CFF] focus:outline-none text-sm text-white placeholder:text-[#5E687C]"
                    />
                  </div>

                  {emailMode !== 'reset' && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="auth-password"
                          className="text-xs font-medium text-[#C7D0E0] block"
                        >
                          Password
                        </label>
                        {emailMode === 'signin' && (
                          <button
                            type="button"
                            onClick={() => {
                              setEmailMode('reset');
                              setErrorMsg('');
                              setInfoMsg('');
                            }}
                            className="text-xs text-[#7C9BFF] hover:text-[#9CB3FF] transition-colors"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          id="auth-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete={emailMode === 'signup' ? 'new-password' : 'current-password'}
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full h-11 pl-3.5 pr-10 rounded-xl bg-[#07080D] border border-white/10 focus:border-[#5B7CFF] focus:outline-none text-sm text-white placeholder:text-[#5E687C]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6F7B91] hover:text-white transition-colors"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={busyMethod !== null}
                    className="w-full h-11 bg-[#5B7CFF] hover:bg-[#4969F5] disabled:opacity-60 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    {busyMethod === 'email' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Lock className="w-4 h-4" />
                    )}
                    <span>
                      {emailMode === 'signup'
                        ? 'Create Account'
                        : emailMode === 'reset'
                        ? 'Send Reset Link'
                        : 'Sign In'}
                    </span>
                  </button>

                  <div className="pt-1 flex items-center justify-center text-xs text-[#9AA4B8]">
                    {emailMode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setEmailMode('signup');
                          setErrorMsg('');
                          setInfoMsg('');
                        }}
                        className="hover:text-white transition-colors"
                      >
                        New here? <span className="text-[#7C9BFF] font-medium">Create an account</span>
                      </button>
                    )}
                    {emailMode === 'signup' && (
                      <button
                        type="button"
                        onClick={() => {
                          setEmailMode('signin');
                          setErrorMsg('');
                          setInfoMsg('');
                        }}
                        className="hover:text-white transition-colors"
                      >
                        Already have an account?{' '}
                        <span className="text-[#7C9BFF] font-medium">Sign in</span>
                      </button>
                    )}
                    {emailMode === 'reset' && (
                      <button
                        type="button"
                        onClick={() => {
                          setEmailMode('signin');
                          setErrorMsg('');
                          setInfoMsg('');
                        }}
                        className="inline-flex items-center gap-1 hover:text-white transition-colors"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Back to Sign In</span>
                      </button>
                    )}
                  </div>
                </form>
              ) : (
                /* Phone Number SMS OTP Form */
                <div className="space-y-3.5">
                  {!confirmationResult ? (
                    <form onSubmit={(e) => void handleSendPhoneCode(e)} className="space-y-3.5">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="auth-phone"
                          className="text-xs font-medium text-[#C7D0E0] block"
                        >
                          Phone Number (with country code)
                        </label>
                        <input
                          id="auth-phone"
                          type="tel"
                          autoComplete="tel"
                          required
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder="+1 555 123 4567"
                          className="w-full h-11 px-3.5 rounded-xl bg-[#07080D] border border-white/10 focus:border-[#5B7CFF] focus:outline-none text-sm text-white placeholder:text-[#5E687C] font-mono tabular-nums"
                        />
                        <p className="text-[11px] text-[#6F7B91]">
                          We&apos;ll send a 6-digit SMS code to verify your number.
                        </p>
                      </div>

                      <button
                        type="submit"
                        disabled={busyMethod !== null}
                        className="w-full h-11 bg-[#5B7CFF] hover:bg-[#4969F5] disabled:opacity-60 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        {busyMethod === 'phone-send' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Phone className="w-4 h-4" />
                        )}
                        <span>Send Verification Code</span>
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={(e) => void handleVerifyPhoneCode(e)} className="space-y-3.5">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="auth-code"
                          className="text-xs font-medium text-[#C7D0E0] block"
                        >
                          6-Digit SMS Code
                        </label>
                        <input
                          id="auth-code"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={6}
                          required
                          value={verificationCode}
                          onChange={(e) =>
                            setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                          }
                          placeholder="123456"
                          className="w-full h-11 px-3.5 rounded-xl bg-[#07080D] border border-white/10 focus:border-[#5B7CFF] focus:outline-none text-base tracking-[0.28em] text-center text-white placeholder:text-[#5E687C] font-mono tabular-nums"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={busyMethod !== null}
                        className="w-full h-11 bg-[#5B7CFF] hover:bg-[#4969F5] disabled:opacity-60 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        {busyMethod === 'phone-verify' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        <span>Verify &amp; Enter Arena</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setConfirmationResult(null);
                          setVerificationCode('');
                          setErrorMsg('');
                          setInfoMsg('');
                          resetRecaptcha();
                        }}
                        className="w-full py-1 text-xs text-[#9AA4B8] hover:text-white transition-colors"
                      >
                        Change phone number
                      </button>
                    </form>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Invisible reCAPTCHA anchor for Firebase Phone Auth */}
        <div ref={recaptchaContainerRef} />

        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="w-full py-1.5 text-xs text-[#9AA4B8] hover:text-white inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to disc.yy</span>
          </button>
        ) : (
          <p className="text-[11px] text-center text-[#6F7B91]">
            Account login is required to access disc.yy.
          </p>
        )}
      </div>
    </div>
  );
}
