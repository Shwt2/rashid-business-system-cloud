import React, { useMemo, useState } from 'react';
import { Minus, Plus, Search, ShoppingCart, Trash2, Edit2, Package } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatMoney, makeInvoiceNumber } from '../../lib/format';
import { getFirebaseErrorMessage } from '../../lib/firebase';
import type { InvoiceItem, PaymentMethod, Product } from '../../lib/types';

export const PosModule: React.FC = () => {
  const { store, products, customers, recordSale } = useApp();
  const currencyLabel = store?.currencyLabel || 'دينار ليبي';
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<InvoiceItem[]>([]);
  const [type, setType] = useState<'sale' | 'return'>('sale');
  const [customerId, setCustomerId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [discount, setDiscount] = useState('0');
  const [paidAmount, setPaidAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q)
    );
  }, [products, search]);

  const subtotal = cart.reduce((s, i) => s + i.total, 0);
  const discountVal = Math.max(0, Number(discount) || 0);
  const total = Math.max(0, subtotal - discountVal);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id
            ? { ...i, quantity: i.quantity + 1, total: (i.quantity + 1) * i.unitPrice }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          quantity: 1,
          unitPrice: product.salePrice,
          unitCost: product.costPrice,
          total: product.salePrice,
        },
      ];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.productId === productId
            ? { ...i, quantity: i.quantity + delta, total: (i.quantity + delta) * i.unitPrice }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setError(null);
    setSubmitting(true);
    try {
      const cust = customers.find((c) => c.id === customerId);
      const paid =
        paymentMethod === 'credit'
          ? Number(paidAmount) || 0
          : paidAmount === ''
            ? total
            : Number(paidAmount) || 0;
      await recordSale({
        type,
        customerId: cust ? cust.id : null,
        customerName: cust ? cust.name : 'عميل نقدي',
        items: cart,
        discount: discountVal,
        paidAmount: paid,
        paymentMethod,
        invoiceNumber: makeInvoiceNumber(type === 'sale' ? 'INV' : 'RET'),
        notes,
      });
      setCart([]);
      setDiscount('0');
      setPaidAmount('');
      setNotes('');
    } catch (err) {
      setError(getFirebaseErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pos-grid">
      <section className="panel">
        <div className="toolbar">
          <div className="search-input-wrap">
            <Search size={15} />
            <input
              type="search"
              className="input"
              placeholder="ابحث بالاسم أو الباركود..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="tab-bar" style={{ marginBottom: 0 }}>
            <button type="button" className={`tab-btn${type === 'sale' ? ' active' : ''}`} onClick={() => setType('sale')}>
              فاتورة بيع
            </button>
            <button type="button" className={`tab-btn${type === 'return' ? ' active' : ''}`} onClick={() => setType('return')}>
              مرتجع
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon emerald"><Package size={20} /></div>
            <strong>لا توجد منتجات بعد</strong>
            <p>أضف منتجاتك من قسم «المنتجات والمخزون» لتبدأ إصدار الفواتير الفورية.</p>
          </div>
        ) : (
          <div className="product-picker-grid">
            {filtered.map((p) => (
              <button
                key={p.id}
                type="button"
                className="product-tile"
                disabled={type === 'sale' && p.quantity <= 0}
                onClick={() => addToCart(p)}
              >
                <strong>{p.name}</strong>
                <span className="price">{formatMoney(p.salePrice, currencyLabel)}</span>
                <span className={`badge ${p.quantity <= p.minStock ? 'badge-orange' : 'badge-emerald'}`}>
                  متاح: {p.quantity}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">{type === 'sale' ? 'سلة البيع' : 'سلة المرتجع'}</h2>
            <p className="panel-subtitle">{cart.length} أصناف محددة</p>
          </div>
          <span className="round-icon emerald"><ShoppingCart size={16} /></span>
        </div>

        {error && <div className="alert-error" style={{ marginBottom: 12 }}>{error}</div>}

        {cart.length === 0 ? (
          <div className="empty-state" style={{ padding: '20px 8px' }}>
            <p>اختر منتجات من القائمة لإضافتها إلى الفاتورة.</p>
          </div>
        ) : (
          <ul className="item-list" style={{ marginBottom: 14 }}>
            {cart.map((item) => (
              <li key={item.productId} className="item-row">
                <div>
                  <strong>{item.name}</strong>
                  <span>{formatMoney(item.total, currencyLabel)}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => updateQty(item.productId, -1)} aria-label="إنقاص">
                    <Minus size={13} />
                  </button>
                  <strong style={{ minWidth: 22, textAlign: 'center', fontFamily: 'var(--font-brand)' }}>
                    {item.quantity}
                  </strong>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => updateQty(item.productId, 1)} aria-label="زيادة">
                    <Plus size={13} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <form className="form-stack" onSubmit={(e) => void handleCheckout(e)}>
          <div className="field">
            <label htmlFor="pos-cust">العميل</label>
            <select id="pos-cust" className="select" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">عميل نقدي</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="pos-pay">طريقة الدفع</label>
              <select
                id="pos-pay"
                className="select"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              >
                <option value="cash">نقدي</option>
                <option value="card">بطاقة مصرفية</option>
                <option value="transfer">تحويل</option>
                <option value="credit">آجل (على الحساب)</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="pos-disc">الخصم</label>
              <input id="pos-disc" type="number" min={0} step="0.01" className="input" value={discount} onChange={(e) => setDiscount(e.target.value)} />
            </div>
          </div>

          <div className="field">
            <label htmlFor="pos-paid">المبلغ المدفوع (اتركه فارغاً لكامل المبلغ)</label>
            <input id="pos-paid" type="number" min={0} step="0.01" className="input" placeholder={String(total)} value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} />
          </div>

          <div className="field">
            <label htmlFor="pos-notes">ملاحظات</label>
            <input id="pos-notes" className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <div className="item-row" style={{ background: 'var(--hero)' }}>
            <strong>الإجمالي النهائي</strong>
            <strong style={{ fontFamily: 'var(--font-brand)', fontSize: 18, color: 'var(--primary)' }}>
              {formatMoney(total, currencyLabel)}
            </strong>
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting || cart.length === 0}>
            {submitting ? 'جارٍ التسجيل...' : type === 'sale' ? 'اعتماد وحفظ الفاتورة' : 'تسجيل المرتجع'}
          </button>
        </form>
      </section>
    </div>
  );
};

export const ProductsModule: React.FC = () => {
  const { store, products, saveProduct, removeProduct, can } = useApp();
  const currencyLabel = store?.currencyLabel || 'دينار ليبي';
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [category, setCategory] = useState('عام');
  const [costPrice, setCostPrice] = useState('0');
  const [salePrice, setSalePrice] = useState('0');
  const [quantity, setQuantity] = useState('0');
  const [minStock, setMinStock] = useState(String(store?.lowStockThreshold ?? 5));
  const [unit, setUnit] = useState('قطعة');
  const [notes, setNotes] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setSku('');
    setBarcode('');
    setCategory('عام');
    setCostPrice('0');
    setSalePrice('0');
    setQuantity('0');
    setMinStock(String(store?.lowStockThreshold ?? 5));
    setUnit('قطعة');
    setNotes('');
  };

  const startEdit = (p: Product) => {
    setEditingId(p.id);
    setName(p.name);
    setSku(p.sku);
    setBarcode(p.barcode);
    setCategory(p.category);
    setCostPrice(String(p.costPrice));
    setSalePrice(String(p.salePrice));
    setQuantity(String(p.quantity));
    setMinStock(String(p.minStock));
    setUnit(p.unit);
    setNotes(p.notes);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await saveProduct(
        {
          name: name.trim(),
          sku: sku.trim(),
          barcode: barcode.trim(),
          category: category.trim(),
          costPrice: Math.max(0, Number(costPrice) || 0),
          salePrice: Math.max(0, Number(salePrice) || 0),
          quantity: Math.max(0, Number(quantity) || 0),
          minStock: Math.max(0, Number(minStock) || 0),
          unit: unit.trim() || 'قطعة',
          notes: notes.trim(),
        },
        editingId || undefined
      );
      resetForm();
    } catch (err) {
      setError(getFirebaseErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const filtered = products.filter((p) =>
    `${p.name} ${p.sku} ${p.barcode} ${p.category}`.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="form-stack" style={{ gap: 18 }}>
      {can('products') && (
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">{editingId ? 'تعديل منتج' : 'إضافة منتج جديد'}</h2>
            {editingId && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={resetForm}>
                إلغاء التعديل
              </button>
            )}
          </div>
          {error && <div className="alert-error" style={{ marginBottom: 12 }}>{error}</div>}
          <form className="form-stack" onSubmit={(e) => void handleSubmit(e)}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="p-name">اسم المنتج</label>
                <input id="p-name" className="input" required value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="p-cat">التصنيف</label>
                <input id="p-cat" className="input" value={category} onChange={(e) => setCategory(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="p-cost">سعر الشراء (التكلفة)</label>
                <input id="p-cost" type="number" min={0} step="0.01" className="input" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="p-sale">سعر البيع</label>
                <input id="p-sale" type="number" min={0} step="0.01" className="input" value={salePrice} onChange={(e) => setSalePrice(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="p-qty">الكمية المتوفرة</label>
                <input id="p-qty" type="number" min={0} className="input" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="p-min">حد تنبيه المخزون</label>
                <input id="p-min" type="number" min={0} className="input" value={minStock} onChange={(e) => setMinStock(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="p-sku">رمز SKU (اختياري)</label>
                <input id="p-sku" className="input" value={sku} onChange={(e) => setSku(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="p-barcode">الباركود (اختياري)</label>
                <input id="p-barcode" className="input" value={barcode} onChange={(e) => setBarcode(e.target.value)} />
              </div>
            </div>
            <div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Plus size={15} />
                <span>{saving ? 'جارٍ الحفظ...' : editingId ? 'حفظ التعديلات' : 'إضافة المنتج'}</span>
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="panel">
        <div className="toolbar">
          <h2 className="panel-title">قائمة المنتجات ({filtered.length})</h2>
          <div className="search-input-wrap">
            <Search size={15} />
            <input type="search" className="input" placeholder="بحث في المنتجات..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><Package size={20} /></div>
            <strong>لا توجد منتجات مسجّلة</strong>
            <p>أضف أول منتج لمتجرك لتظهر هنا وتُحسب قيمة المخزون تلقائياً.</p>
          </div>
        ) : (
          <div tabIndex={0} role="region" aria-label="جدول المنتجات" className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>المنتج</th>
                  <th>التصنيف</th>
                  <th>التكلفة</th>
                  <th>سعر البيع</th>
                  <th>الكمية</th>
                  {can('products') && <th>إجراء</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <th>{p.name}</th>
                    <td data-label="التصنيف">{p.category}</td>
                    <td data-label="التكلفة">{formatMoney(p.costPrice, currencyLabel)}</td>
                    <td data-label="سعر البيع">{formatMoney(p.salePrice, currencyLabel)}</td>
                    <td data-label="الكمية">
                      <span className={`badge ${p.quantity === 0 ? 'badge-rose' : p.quantity <= p.minStock ? 'badge-orange' : 'badge-emerald'}`}>
                        {p.quantity} {p.unit}
                      </span>
                    </td>
                    {can('products') && (
                      <td data-label="إجراء">
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => startEdit(p)} aria-label="تعديل">
                            <Edit2 size={13} />
                          </button>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => void removeProduct(p.id)} aria-label="حذف">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    )}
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
