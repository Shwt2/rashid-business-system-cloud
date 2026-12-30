import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, ShieldCheck, Store, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getFirebaseErrorMessage } from '../lib/firebase';
import { attachDialogLightDismiss, attachValidationAria } from '../lib/validation';

export const AuthDialog: React.FC = () => {
  const {
    authModalOpen,
    authModalMode,
    setAuthModalMode,
    closeAuthModal,
    signInEmail,
    signUpEmail,
    signInGoogle,
    resetPassword,
    configured,
  } = useApp();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const cleanupDismiss = attachDialogLightDismiss(dialog);
    const cleanupAria = attachValidationAria(dialog);
    return () => {
      cleanupDismiss();
      cleanupAria();
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (authModalOpen && !dialog.open) {
      setError(null);
      setInfo(null);
      dialog.showModal();
    } else if (!authModalOpen && dialog.open) {
      dialog.close();
    }
  }, [authModalOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      if (authModalMode === 'signin') {
        await signInEmail(email, password);
      } else if (authModalMode === 'signup') {
        await signUpEmail(displayName, email, password);
      } else {
        await resetPassword(email);
        setInfo('تم إرسال رابط إعادة التعيين إلى بريدك الإلكتروني إن كان مسجلاً.');
      }
    } catch (err) {
      setError(getFirebaseErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      await signInGoogle();
    } catch (err) {
      setError(getFirebaseErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="auth-dialog-title"
      onClose={closeAuthModal}
    >
      <div className="dialog-inner">
        <button type="button" className="dialog-close" onClick={closeAuthModal} aria-label="إغلاق">
          <X size={16} />
        </button>

        <div className="dialog-head">
          <div className="access-prompt-icon" aria-hidden="true">
            <Store size={24} />
          </div>
          <h2 id="auth-dialog-title">
            {authModalMode === 'signup'
              ? 'ابدأ رحلتك مع راشد'
              : authModalMode === 'reset'
                ? 'استعادة كلمة المرور'
                : 'مرحباً بعودتك'}
          </h2>
          <p>
            {authModalMode === 'signup'
              ? 'أنشئ حسابك، ثم أكّد بريدك وأعدّ مساحة متجرك المستقلة.'
              : authModalMode === 'reset'
                ? 'أدخل بريدك الإلكتروني لنرسل لك رابط تعيين كلمة مرور جديدة.'
                : 'سجّل الدخول لإدارة متجرك بكل سهولة.'}
          </p>
        </div>

        {!configured && (
          <div className="alert-error" style={{ marginBottom: 12 }}>
            بيئة Firebase غير مرتبطة حالياً في هذا البناء. بعد ربط مفاتيح Firebase سيتم تفعيل إنشاء الحساب والدخول فوراً.
          </div>
        )}
        {error && (
          <div className="alert-error" role="alert" style={{ marginBottom: 12 }}>
            {error}
          </div>
        )}
        {info && (
          <div className="alert-success" role="status" style={{ marginBottom: 12 }}>
            {info}
          </div>
        )}

        <form className="form-stack" onSubmit={(e) => void handleSubmit(e)}>
          {authModalMode === 'signup' && (
            <div className="field">
              <label htmlFor="auth-name">الاسم الكامل</label>
              <input
                id="auth-name"
                name="fullname"
                type="text"
                className="input"
                placeholder="اسم صاحب المتجر"
                autoComplete="name"
                required
                minLength={2}
                data-error="auth-name-error"
                enterKeyHint="next"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
              <div id="auth-name-error" className="error-msg">
                الرجاء إدخال الاسم الكامل (حرفين على الأقل).
              </div>
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">البريد الإلكتروني</label>
            <input
              id="auth-email"
              name="email"
              type="email"
              className="input"
              placeholder="name@example.com"
              autoComplete="username"
              spellCheck={false}
              required
              dir="ltr"
              style={{ textAlign: 'right' }}
              data-error="auth-email-error"
              enterKeyHint={authModalMode === 'reset' ? 'done' : 'next'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <div id="auth-email-error" className="error-msg">
              أدخل بريداً إلكترونياً صحيحاً مثل name@example.com.
            </div>
          </div>

          {authModalMode !== 'reset' && (
            <div className="field">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label htmlFor="auth-password">كلمة المرور</label>
                {authModalMode === 'signin' && (
                  <button
                    type="button"
                    className="link-btn"
                    style={{ fontSize: 11.5 }}
                    onClick={() => {
                      setError(null);
                      setAuthModalMode('reset');
                    }}
                  >
                    نسيت كلمة المرور؟
                  </button>
                )}
              </div>
              {authModalMode === 'signup' && (
                <span id="auth-password-hint" className="field-hint">
                  8 أحرف على الأقل مع أرقام وحروف لزيادة الأمان.
                </span>
              )}
              <div className="password-wrap">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  placeholder="••••••••"
                  autoComplete={authModalMode === 'signup' ? 'new-password' : 'current-password'}
                  required
                  minLength={authModalMode === 'signup' ? 8 : 6}
                  aria-describedby={authModalMode === 'signup' ? 'auth-password-hint' : undefined}
                  data-error="auth-password-error"
                  enterKeyHint="done"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <div id="auth-password-error" className="error-msg">
                {authModalMode === 'signup'
                  ? 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.'
                  : 'الرجاء إدخال كلمة المرور.'}
              </div>
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting || !configured}>
            <span>
              {submitting
                ? 'جارٍ التنفيذ...'
                : authModalMode === 'signup'
                  ? 'إنشاء حساب جديد'
                  : authModalMode === 'reset'
                    ? 'إرسال رابط الاستعادة'
                    : 'تسجيل الدخول'}
            </span>
            <ArrowLeft size={15} />
          </button>
        </form>

        {authModalMode !== 'reset' && (
          <>
            <div className="dialog-divider">أو المتابعة باستخدام</div>
            <button
              type="button"
              className="btn btn-secondary btn-block"
              disabled={submitting || !configured}
              onClick={() => void handleGoogle()}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.4H12v4.6h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" />
                <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.2v3.1A12 12 0 0 0 12 24Z" />
                <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.2a12 12 0 0 0 0 10.8l4.1-3.1Z" />
                <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.5-3.5A12 12 0 0 0 1.2 6.6l4.1 3.1c.9-2.9 3.6-4.9 6.7-4.9Z" />
              </svg>
              <span>المتابعة مع Google</span>
            </button>
          </>
        )}

        <div className="dialog-switch">
          {authModalMode === 'signup' ? (
            <>
              لديك حساب بالفعل؟{' '}
              <button type="button" className="link-btn" onClick={() => setAuthModalMode('signin')}>
                سجّل الدخول
              </button>
            </>
          ) : authModalMode === 'reset' ? (
            <button type="button" className="link-btn" onClick={() => setAuthModalMode('signin')}>
              العودة إلى تسجيل الدخول
            </button>
          ) : (
            <>
              ليس لديك حساب؟{' '}
              <button type="button" className="link-btn" onClick={() => setAuthModalMode('signup')}>
                أنشئ حساباً جديداً
              </button>
            </>
          )}
        </div>

        <div className="dialog-footer-note">
          <ShieldCheck size={14} />
          <span>بيانات متجرك خاصة بك وحدك</span>
        </div>
      </div>
    </dialog>
  );
};
