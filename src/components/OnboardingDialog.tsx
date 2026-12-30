import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ShieldCheck, Store, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getFirebaseErrorMessage } from '../lib/firebase';
import { CURRENCIES } from '../lib/types';
import { attachDialogLightDismiss } from '../lib/validation';

export const OnboardingDialog: React.FC = () => {
  const { onboardingOpen, closeOnboarding, createStore } = useApp();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('تجارة عامة وتجزئة');
  const [currency, setCurrency] = useState('LYD');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    return attachDialogLightDismiss(dialog);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (onboardingOpen && !dialog.open) {
      setError(null);
      dialog.showModal();
    } else if (!onboardingOpen && dialog.open) {
      dialog.close();
    }
  }, [onboardingOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const selected = CURRENCIES.find((c) => c.code === currency) || CURRENCIES[0];
      await createStore({
        name,
        category,
        currency: selected.code,
        currencyLabel: selected.label,
        phone,
        address,
        lowStockThreshold: Number(lowStockThreshold) || 5,
      });
    } catch (err) {
      setError(getFirebaseErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog wide"
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="onboarding-title"
      onClose={closeOnboarding}
    >
      <div className="dialog-inner">
        <button type="button" className="dialog-close" onClick={closeOnboarding} aria-label="إغلاق">
          <X size={16} />
        </button>

        <div className="dialog-head">
          <div className="access-prompt-icon" aria-hidden="true">
            <Store size={24} />
          </div>
          <h2 id="onboarding-title">إعداد مساحة متجرك المستقلة</h2>
          <p>أنشئ مساحة عمل معزولة تماماً لتبدأ إدارة المبيعات، المخزون، والفريق ببيانات حقيقية.</p>
        </div>

        {error && (
          <div className="alert-error" role="alert" style={{ marginBottom: 12 }}>
            {error}
          </div>
        )}

        <form className="form-stack" onSubmit={(e) => void handleSubmit(e)}>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="store-name">اسم المتجر</label>
              <input
                id="store-name"
                className="input"
                type="text"
                required
                minLength={2}
                placeholder="مثال: متجر النور للإلكترونيات"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="store-cat">نوع النشاط</label>
              <input
                id="store-cat"
                className="input"
                type="text"
                required
                placeholder="تجارة عامة، مواد غذائية، ملابس..."
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="store-currency">العملة الأساسية</label>
              <select id="store-currency" className="select" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label} ({c.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="store-low">حد تنبيه انخفاض المخزون</label>
              <input
                id="store-low"
                className="input"
                type="number"
                min={0}
                max={10000}
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="store-phone">رقم الهاتف (اختياري)</label>
              <input
                id="store-phone"
                className="input"
                type="tel"
                dir="ltr"
                style={{ textAlign: 'right' }}
                placeholder="+218 9X XXX XXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="store-address">العنوان (اختياري)</label>
              <input
                id="store-address"
                className="input"
                type="text"
                placeholder="المدينة / الشارع"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            <span>{submitting ? 'جارٍ إنشاء المتجر...' : 'إنشاء متجري والبدء الآن'}</span>
            <ArrowLeft size={15} />
          </button>
        </form>

        <div className="dialog-footer-note">
          <ShieldCheck size={14} />
          <span>يتم عزل بيانات متجرك برمجياً داخل Cloud Firestore</span>
        </div>
      </div>
    </dialog>
  );
};
