import React, { useEffect, useState } from 'react';
import { Save, ShieldCheck } from 'lucide-react';
import { AccessGate } from '../components/AccessGate';
import { useApp } from '../context/AppContext';
import { getFirebaseErrorMessage } from '../lib/firebase';
import { CURRENCIES } from '../lib/types';

export const SettingsPage: React.FC = () => {
  const { user, store, can, updateStoreSettings } = useApp();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [currency, setCurrency] = useState('LYD');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [invoiceFooter, setInvoiceFooter] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [taxEnabled, setTaxEnabled] = useState(false);
  const [taxRate, setTaxRate] = useState('0');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!store) return;
    setName(store.name);
    setCategory(store.category);
    setCurrency(store.currency);
    setPhone(store.phone || '');
    setAddress(store.address || '');
    setInvoiceFooter(store.invoiceFooter || '');
    setLowStockThreshold(String(store.lowStockThreshold ?? 5));
    setTaxEnabled(Boolean(store.taxEnabled));
    setTaxRate(String(store.taxRate ?? 0));
  }, [store]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const selected = CURRENCIES.find((c) => c.code === currency) || CURRENCIES[0];
      await updateStoreSettings({
        name: name.trim(),
        category: category.trim(),
        currency: selected.code,
        currencyLabel: selected.label,
        phone: phone.trim(),
        address: address.trim(),
        invoiceFooter: invoiceFooter.trim(),
        lowStockThreshold: Math.max(0, Number(lowStockThreshold) || 0),
        taxEnabled,
        taxRate: Math.max(0, Math.min(100, Number(taxRate) || 0)),
      });
    } catch (err) {
      setError(getFirebaseErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">متجرك، على طريقتك</div>
          <h1 className="page-title">إعدادات المتجر</h1>
          <p className="page-subtitle">كل التفاصيل التي تُشكّل هوية أعمالك.</p>
        </div>
        <span className="subtle-badge">مساحة عمل مستقلة</span>
      </div>

      {!user || !store ? (
        <AccessGate />
      ) : !can('settings') ? (
        <section className="panel access-prompt">
          <div className="access-prompt-icon">
            <ShieldCheck size={32} />
          </div>
          <h2>صلاحية محدودة</h2>
          <p>تعديل إعدادات المتجر متاح للمالك أو من يملك صلاحية الإعدادات.</p>
        </section>
      ) : (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">بيانات الهوية والعملة</h2>
              <p className="panel-subtitle">تُستخدم هذه الإعدادات في الفواتير والتقارير والتنبيهات.</p>
            </div>
          </div>

          {error && (
            <div className="alert-error" style={{ marginBottom: 14 }}>
              {error}
            </div>
          )}

          <form className="form-stack" onSubmit={(e) => void handleSave(e)}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="set-name">اسم المتجر</label>
                <input id="set-name" className="input" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="set-cat">نوع النشاط</label>
                <input id="set-cat" className="input" required value={category} onChange={(e) => setCategory(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="set-currency">العملة الأساسية</label>
                <select id="set-currency" className="select" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label} ({c.code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="set-low">حد تنبيه انخفاض المخزون</label>
                <input
                  id="set-low"
                  type="number"
                  min={0}
                  max={10000}
                  className="input"
                  value={lowStockThreshold}
                  onChange={(e) => setLowStockThreshold(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="set-phone">رقم الهاتف</label>
                <input
                  id="set-phone"
                  type="tel"
                  dir="ltr"
                  style={{ textAlign: 'right' }}
                  className="input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="set-address">العنوان</label>
                <input id="set-address" className="input" value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
            </div>

            <div className="field">
              <label htmlFor="set-footer">تذييل الفاتورة</label>
              <input
                id="set-footer"
                className="input"
                maxLength={240}
                value={invoiceFooter}
                onChange={(e) => setInvoiceFooter(e.target.value)}
              />
            </div>

            <div className="form-grid" style={{ alignItems: 'end' }}>
              <label className="perm-check">
                <input type="checkbox" checked={taxEnabled} onChange={(e) => setTaxEnabled(e.target.checked)} />
                <span>تفعيل الضريبة على الفواتير</span>
              </label>
              <div className="field">
                <label htmlFor="set-tax">نسبة الضريبة (%)</label>
                <input
                  id="set-tax"
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  className="input"
                  disabled={!taxEnabled}
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                />
              </div>
            </div>

            <div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={15} />
                <span>{saving ? 'جارٍ الحفظ...' : 'حفظ التغييرات'}</span>
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
};
