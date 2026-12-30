import React, { useMemo, useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatMoney, formatShortDateTime, makeInvoiceNumber } from '../../lib/format';
import { getFirebaseErrorMessage } from '../../lib/firebase';
import type { Transaction } from '../../lib/types';

export const PurchasesModule: React.FC = () => {
  const { store, products, suppliers, purchases, saveSupplier, removeSupplier, recordPurchase } = useApp();
  const currencyLabel = store?.currencyLabel || 'دينار ليبي';
  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supCompany, setSupCompany] = useState('');
  const [selProd, setSelProd] = useState('');
  const [qty, setQty] = useState('1');
  const [unitCost, setUnitCost] = useState('');
  const [selSup, setSelSup] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await saveSupplier({ name: supName.trim(), phone: supPhone.trim(), company: supCompany.trim(), balanceOwed: 0, notes: '' });
      setSupName('');
      setSupPhone('');
      setSupCompany('');
    } catch (err) {
      setError(getFirebaseErrorMessage(err));
    }
  };

  const handlePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const prod = products.find((p) => p.id === selProd);
    if (!prod) {
      setError('اختر منتجاً لإضافته في فاتورة الشراء.');
      return;
    }
    const q = Math.max(1, Number(qty) || 1);
    const cost = Math.max(0, unitCost === '' ? prod.costPrice : Number(unitCost) || 0);
    const total = q * cost;
    const sup = suppliers.find((s) => s.id === selSup);
    try {
      await recordPurchase({
        supplierId: sup ? sup.id : null,
        supplierName: sup ? sup.name : 'مورد مباشر',
        items: [{ productId: prod.id, name: prod.name, quantity: q, unitPrice: cost, unitCost: cost, total }],
        paidAmount: paidAmount === '' ? total : Number(paidAmount) || 0,
        invoiceNumber: makeInvoiceNumber('PUR'),
        notes: '',
      });
      setQty('1');
      setUnitCost('');
      setPaidAmount('');
    } catch (err) {
      setError(getFirebaseErrorMessage(err));
    }
  };

  return (
    <div className="form-stack" style={{ gap: 18 }}>
      {error && <div className="alert-error">{error}</div>}
      <div className="dashboard-grid-bottom">
        <section className="panel">
          <h2 className="panel-title" style={{ marginBottom: 12 }}>تسجيل فاتورة شراء</h2>
          <form className="form-stack" onSubmit={(e) => void handlePurchase(e)}>
            <div className="field">
              <label htmlFor="pur-prod">المنتج</label>
              <select id="pur-prod" className="select" required value={selProd} onChange={(e) => setSelProd(e.target.value)}>
                <option value="">اختر منتجاً</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} (متاح: {p.quantity})</option>
                ))}
              </select>
            </div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="pur-qty">الكمية المشتراة</label>
                <input id="pur-qty" type="number" min={1} className="input" value={qty} onChange={(e) => setQty(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="pur-cost">تكلفة الوحدة</label>
                <input id="pur-cost" type="number" min={0} step="0.01" className="input" placeholder="التكلفة الحالية" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} />
              </div>
            </div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="pur-sup">المورد</label>
                <select id="pur-sup" className="select" value={selSup} onChange={(e) => setSelSup(e.target.value)}>
                  <option value="">مورد مباشر</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="pur-paid">المدفوع</label>
                <input id="pur-paid" type="number" min={0} step="0.01" className="input" placeholder="كامل المبلغ" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={products.length === 0}>تسجيل الفاتورة وتحديث المخزون</button>
          </form>
        </section>

        <section className="panel">
          <h2 className="panel-title" style={{ marginBottom: 12 }}>إضافة مورد جديد</h2>
          <form className="form-stack" onSubmit={(e) => void handleAddSupplier(e)}>
            <div className="field">
              <label htmlFor="sup-name">اسم المورد</label>
              <input id="sup-name" className="input" required value={supName} onChange={(e) => setSupName(e.target.value)} />
            </div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="sup-phone">الهاتف</label>
                <input id="sup-phone" className="input" value={supPhone} onChange={(e) => setSupPhone(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="sup-comp">الشركة</label>
                <input id="sup-comp" className="input" value={supCompany} onChange={(e) => setSupCompany(e.target.value)} />
              </div>
            </div>
            <button type="submit" className="btn btn-secondary">
              <Plus size={15} /> إضافة المورد
            </button>
          </form>
          {suppliers.length > 0 && (
            <ul className="item-list" style={{ marginTop: 14 }}>
              {suppliers.map((s) => (
                <li key={s.id} className="item-row">
                  <div>
                    <strong>{s.name}</strong>
                    <span>{s.company || s.phone || 'مورد مسجّل'} · متبقي له: {formatMoney(s.balanceOwed, currencyLabel)}</span>
                  </div>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => void removeSupplier(s.id)} aria-label="حذف المورد">
                    <Trash2 size={13} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel">
        <h2 className="panel-title" style={{ marginBottom: 12 }}>سجل فواتير الشراء ({purchases.length})</h2>
        {purchases.length === 0 ? (
          <div className="empty-state"><p>لا توجد فواتير شراء مسجلة بعد.</p></div>
        ) : (
          <div tabIndex={0} role="region" aria-label="جدول المشتريات" className="table-wrapper">
            <table className="data-table">
              <thead><tr><th>رقم الفاتورة</th><th>المورد</th><th>الإجمالي</th><th>المتبقي</th><th>التاريخ</th></tr></thead>
              <tbody>
                {purchases.map((p) => (
                  <tr key={p.id}>
                    <th>{p.invoiceNumber}</th>
                    <td data-label="المورد">{p.supplierName}</td>
                    <td data-label="الإجمالي">{formatMoney(p.total, currencyLabel)}</td>
                    <td data-label="المتبقي">{formatMoney(p.dueAmount, currencyLabel)}</td>
                    <td data-label="التاريخ">{formatShortDateTime(p.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export const CustomersModule: React.FC = () => {
  const { store, customers, sales, saveCustomer, removeCustomer } = useApp();
  const currencyLabel = store?.currencyLabel || 'دينار ليبي';
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [balanceDue, setBalanceDue] = useState('0');
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await saveCustomer({ name: name.trim(), phone: phone.trim(), email: '', address: address.trim(), balanceDue: Math.max(0, Number(balanceDue) || 0), notes: '' });
      setName('');
      setPhone('');
      setAddress('');
      setBalanceDue('0');
    } catch (err) {
      setError(getFirebaseErrorMessage(err));
    }
  };

  const returns = sales.filter((s) => s.type === 'return');

  return (
    <div className="form-stack" style={{ gap: 18 }}>
      <section className="panel">
        <h2 className="panel-title" style={{ marginBottom: 12 }}>إضافة عميل جديد</h2>
        {error && <div className="alert-error" style={{ marginBottom: 12 }}>{error}</div>}
        <form className="form-stack" onSubmit={(e) => void handleSave(e)}>
          <div className="form-grid">
            <div className="field"><label htmlFor="c-name">اسم العميل</label><input id="c-name" className="input" required value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="field"><label htmlFor="c-phone">الهاتف</label><input id="c-phone" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
            <div className="field"><label htmlFor="c-addr">العنوان</label><input id="c-addr" className="input" value={address} onChange={(e) => setAddress(e.target.value)} /></div>
            <div className="field"><label htmlFor="c-due">رصيد مستحق افتتاحي</label><input id="c-due" type="number" min={0} step="0.01" className="input" value={balanceDue} onChange={(e) => setBalanceDue(e.target.value)} /></div>
          </div>
          <div><button type="submit" className="btn btn-primary"><Plus size={15} /> إضافة العميل</button></div>
        </form>
      </section>

      <section className="panel">
        <h2 className="panel-title" style={{ marginBottom: 12 }}>سجل العملاء والديون ({customers.length})</h2>
        {customers.length === 0 ? (
          <div className="empty-state"><p>لا يوجد عملاء مسجلون بعد.</p></div>
        ) : (
          <div tabIndex={0} role="region" aria-label="جدول العملاء" className="table-wrapper">
            <table className="data-table">
              <thead><tr><th>العميل</th><th>الهاتف</th><th>العنوان</th><th>المديونية</th><th>إجراء</th></tr></thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id}>
                    <th>{c.name}</th>
                    <td data-label="الهاتف">{c.phone || '—'}</td>
                    <td data-label="العنوان">{c.address || '—'}</td>
                    <td data-label="المديونية"><span className={`badge ${c.balanceDue > 0 ? 'badge-rose' : 'badge-emerald'}`}>{formatMoney(c.balanceDue, currencyLabel)}</span></td>
                    <td data-label="إجراء">
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => void removeCustomer(c.id)} aria-label="حذف"><Trash2 size={13} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <h2 className="panel-title" style={{ marginBottom: 8 }}>المرتجعات ({returns.length})</h2>
        <p className="panel-subtitle" style={{ marginBottom: 12 }}>يمكنك تسجيل مرتجع جديد من شاشة «نقطة البيع» باختيار تبويب المرتجع.</p>
        {returns.length > 0 && (
          <ul className="item-list">
            {returns.map((r) => (
              <li key={r.id} className="item-row">
                <div><strong>{r.invoiceNumber}</strong><span>{r.customerName} · {formatShortDateTime(r.createdAt)}</span></div>
                <strong style={{ fontFamily: 'var(--font-brand)' }}>{formatMoney(r.total, currencyLabel)}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export const FinanceModule: React.FC = () => {
  const { store, transactions, addTransaction } = useApp();
  const currencyLabel = store?.currencyLabel || 'دينار ليبي';
  const [type, setType] = useState<Transaction['type']>('expense');
  const [category, setCategory] = useState('مصروفات تشغيلية');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'transfer'>('cash');
  const [error, setError] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const val = Number(amount);
    if (!Number.isFinite(val) || val <= 0) {
      setError('أدخل مبلغاً أكبر من صفر.');
      return;
    }
    try {
      await addTransaction({ type, category, amount: val, description, paymentMethod });
      setAmount('');
      setDescription('');
    } catch (err) {
      setError(getFirebaseErrorMessage(err));
    }
  };

  const TYPE_LABELS: Record<Transaction['type'], string> = {
    expense: 'مصروف',
    income: 'إيراد إضافي',
    customer_payment: 'سداد عميل',
    supplier_payment: 'دفعة مورد',
  };

  return (
    <div className="form-stack" style={{ gap: 18 }}>
      <section className="panel">
        <h2 className="panel-title" style={{ marginBottom: 12 }}>تسجيل حركة مالية</h2>
        {error && <div className="alert-error" style={{ marginBottom: 12 }}>{error}</div>}
        <form className="form-stack" onSubmit={(e) => void handleAdd(e)}>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="tx-type">نوع الحركة</label>
              <select id="tx-type" className="select" value={type} onChange={(e) => setType(e.target.value as Transaction['type'])}>
                <option value="expense">مصروف</option>
                <option value="income">إيراد إضافي</option>
                <option value="customer_payment">سداد دين عميل</option>
                <option value="supplier_payment">دفعة لمورد</option>
              </select>
            </div>
            <div className="field"><label htmlFor="tx-cat">البند / التصنيف</label><input id="tx-cat" className="input" required value={category} onChange={(e) => setCategory(e.target.value)} /></div>
            <div className="field"><label htmlFor="tx-amount">المبلغ</label><input id="tx-amount" type="number" min={0.01} step="0.01" className="input" required value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
            <div className="field">
              <label htmlFor="tx-pay">طريقة الدفع</label>
              <select id="tx-pay" className="select" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as 'cash' | 'card' | 'transfer')}>
                <option value="cash">نقدي</option>
                <option value="card">بطاقة مصرفية</option>
                <option value="transfer">تحويل</option>
              </select>
            </div>
          </div>
          <div className="field"><label htmlFor="tx-desc">الوصف</label><input id="tx-desc" className="input" required value={description} onChange={(e) => setDescription(e.target.value)} /></div>
          <div><button type="submit" className="btn btn-primary">حفظ الحركة المالية</button></div>
        </form>
      </section>

      <section className="panel">
        <h2 className="panel-title" style={{ marginBottom: 12 }}>سجل الحركات ({transactions.length})</h2>
        {transactions.length === 0 ? (
          <div className="empty-state"><p>لا توجد حركات مالية مسجلة بعد.</p></div>
        ) : (
          <div tabIndex={0} role="region" aria-label="سجل المالية" className="table-wrapper">
            <table className="data-table">
              <thead><tr><th>النوع</th><th>البند</th><th>الوصف</th><th>المبلغ</th><th>التاريخ</th></tr></thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id}>
                    <th><span className={`badge ${t.type === 'expense' || t.type === 'supplier_payment' ? 'badge-orange' : 'badge-emerald'}`}>{TYPE_LABELS[t.type]}</span></th>
                    <td data-label="البند">{t.category}</td>
                    <td data-label="الوصف">{t.description}</td>
                    <td data-label="المبلغ">{formatMoney(t.amount, currencyLabel)}</td>
                    <td data-label="التاريخ">{formatShortDateTime(t.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export const ReportsModule: React.FC = () => {
  const { store, sales, purchases, transactions, products, customers } = useApp();
  const currencyLabel = store?.currencyLabel || 'دينار ليبي';

  const summary = useMemo(() => {
    const grossSales = sales.filter((s) => s.type === 'sale').reduce((a, b) => a + b.total, 0);
    const totalReturns = sales.filter((s) => s.type === 'return').reduce((a, b) => a + b.total, 0);
    const totalPurchases = purchases.reduce((a, b) => a + b.total, 0);
    const totalExpenses = transactions.filter((t) => t.type === 'expense').reduce((a, b) => a + b.amount, 0);
    const profit = sales.reduce((a, b) => a + b.profit, 0) - totalExpenses;
    const stockRetail = products.reduce((a, p) => a + p.salePrice * p.quantity, 0);
    const receivables = customers.reduce((a, c) => a + c.balanceDue, 0);
    return { grossSales, totalReturns, totalPurchases, totalExpenses, profit, stockRetail, receivables };
  }, [sales, purchases, transactions, products, customers]);

  return (
    <div className="form-stack" style={{ gap: 18 }}>
      <section className="metrics-grid">
        <article className="metric-card"><span className="metric-label">إجمالي المبيعات</span><div className="metric-value">{formatMoney(summary.grossSales, currencyLabel)}</div></article>
        <article className="metric-card"><span className="metric-label">إجمالي المرتجعات</span><div className="metric-value">{formatMoney(summary.totalReturns, currencyLabel)}</div></article>
        <article className="metric-card"><span className="metric-label">إجمالي المشتريات</span><div className="metric-value">{formatMoney(summary.totalPurchases, currencyLabel)}</div></article>
        <article className="metric-card"><span className="metric-label">صافي الربح التراكمي</span><div className="metric-value">{formatMoney(summary.profit, currencyLabel)}</div></article>
        <article className="metric-card"><span className="metric-label">المصروفات التشغيلية</span><div className="metric-value">{formatMoney(summary.totalExpenses, currencyLabel)}</div></article>
        <article className="metric-card"><span className="metric-label">القيمة البيعية للمخزون</span><div className="metric-value">{formatMoney(summary.stockRetail, currencyLabel)}</div></article>
        <article className="metric-card"><span className="metric-label">إجمالي الديون المستحقة</span><div className="metric-value">{formatMoney(summary.receivables, currencyLabel)}</div></article>
        <article className="metric-card"><span className="metric-label">عدد الفواتير المسجلة</span><div className="metric-value">{sales.length}</div></article>
      </section>

      <section className="panel">
        <h2 className="panel-title" style={{ marginBottom: 12 }}>أحدث الفواتير</h2>
        {sales.length === 0 ? (
          <div className="empty-state"><p>لا توجد فواتير لعرض تقاريرها بعد.</p></div>
        ) : (
          <div tabIndex={0} role="region" aria-label="تقرير الفواتير" className="table-wrapper">
            <table className="data-table">
              <thead><tr><th>الفاتورة</th><th>النوع</th><th>العميل</th><th>الإجمالي</th><th>الربح</th><th>التاريخ</th></tr></thead>
              <tbody>
                {sales.slice(0, 30).map((s) => (
                  <tr key={s.id}>
                    <th>{s.invoiceNumber}</th>
                    <td data-label="النوع"><span className={`badge ${s.type === 'sale' ? 'badge-emerald' : 'badge-rose'}`}>{s.type === 'sale' ? 'بيع' : 'مرتجع'}</span></td>
                    <td data-label="العميل">{s.customerName}</td>
                    <td data-label="الإجمالي">{formatMoney(s.total, currencyLabel)}</td>
                    <td data-label="الربح">{formatMoney(s.profit, currencyLabel)}</td>
                    <td data-label="التاريخ">{formatShortDateTime(s.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export const BackupModule: React.FC = () => {
  const { backups, exportAndLogBackup, products, customers, suppliers, sales, purchases, transactions } = useApp();
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);

  const handleExport = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await exportAndLogBackup(label);
      setLabel('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="form-stack" style={{ gap: 18 }}>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">تصدير نسخة احتياطية كاملة (JSON)</h2>
            <p className="panel-subtitle">
              يتم تحميل كل بيانات متجرك محلياً وتسجيل العملية في سجل الأمان غير القابل للتعديل.
            </p>
          </div>
        </div>
        <div className="feature-chips" style={{ justifyContent: 'flex-start', marginBottom: 14 }}>
          <span className="feature-chip">المنتجات: {products.length}</span>
          <span className="feature-chip">العملاء: {customers.length}</span>
          <span className="feature-chip">الموردون: {suppliers.length}</span>
          <span className="feature-chip">المبيعات: {sales.length}</span>
          <span className="feature-chip">المشتريات: {purchases.length}</span>
          <span className="feature-chip">المالية: {transactions.length}</span>
        </div>
        <form className="toolbar" onSubmit={(e) => void handleExport(e)} style={{ marginBottom: 0 }}>
          <input className="input" style={{ maxWidth: 340 }} placeholder="وصف النسخة (اختياري)" value={label} onChange={(e) => setLabel(e.target.value)} />
          <button type="submit" className="btn btn-primary" disabled={busy}>
            <Download size={15} />
            <span>{busy ? 'جارٍ التصدير...' : 'تحميل النسخة الاحتياطية الآن'}</span>
          </button>
        </form>
      </section>

      <section className="panel">
        <h2 className="panel-title" style={{ marginBottom: 12 }}>سجل النسخ السابقة ({backups.length})</h2>
        {backups.length === 0 ? (
          <div className="empty-state"><p>لم يتم تصدير أي نسخ احتياطية بعد.</p></div>
        ) : (
          <ul className="item-list">
            {backups.map((b) => (
              <li key={b.id} className="item-row">
                <div><strong>{b.label}</strong><span>بواسطة {b.createdByName} · {formatShortDateTime(b.createdAt)}</span></div>
                <span className="badge badge-emerald">تم التحميل</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
