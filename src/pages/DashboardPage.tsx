import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Boxes,
  Calendar,
  ChartNoAxesCombined,
  Check,
  HandCoins,
  Info,
  Package,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  TriangleAlert,
  Truck,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  formatArabicDate,
  formatMoney,
  formatNumber,
  formatShortDateTime,
  isInPeriod,
  saturdayWeekIndex,
  toJsDate,
  WEEK_DAYS_AR,
} from '../lib/format';
import type { PeriodKey } from '../lib/types';

export const DashboardPage: React.FC = () => {
  const {
    user,
    store,
    products,
    customers,
    sales,
    purchases,
    transactions,
    openOnboarding,
    refreshData,
  } = useApp();
  const [period, setPeriod] = useState<PeriodKey>('month');
  const [refreshing, setRefreshing] = useState(false);

  const hasStore = Boolean(user && store);
  const currencyLabel = store?.currencyLabel || 'دينار ليبي';

  const stats = useMemo(() => {
    const filteredSales = sales.filter((s) => isInPeriod(s.createdAt, period));
    const filteredPurchases = purchases.filter((p) => isInPeriod(p.createdAt, period));
    const filteredExpenses = transactions.filter(
      (t) => t.type === 'expense' && isInPeriod(t.createdAt, period)
    );

    const totalSales = filteredSales.reduce(
      (sum, s) => sum + (s.type === 'sale' ? s.total : -s.total),
      0
    );
    const totalPurchases = filteredPurchases.reduce((sum, p) => sum + p.total, 0);
    const totalExpenses = filteredExpenses.reduce((sum, t) => sum + t.amount, 0);
    const grossProfit = filteredSales.reduce((sum, s) => sum + (Number(s.profit) || 0), 0);
    const netProfit = grossProfit - totalExpenses;

    const productCount = products.length;
    const inventoryValue = products.reduce(
      (sum, p) => sum + (Number(p.costPrice) || 0) * (Number(p.quantity) || 0),
      0
    );
    const lowStockItems = products.filter(
      (p) => (Number(p.quantity) || 0) <= (Number(p.minStock ?? store?.lowStockThreshold ?? 5))
    );
    const totalDue = customers.reduce((sum, c) => sum + (Number(c.balanceDue) || 0), 0);

    // Weekly Saturday-first buckets (last 7 days)
    const weekSales = Array(7).fill(0) as number[];
    const weekPurchases = Array(7).fill(0) as number[];
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 6);
    weekStart.setHours(0, 0, 0, 0);

    sales.forEach((s) => {
      const d = toJsDate(s.createdAt);
      if (d && d >= weekStart) {
        const idx = saturdayWeekIndex(d);
        weekSales[idx] += s.type === 'sale' ? s.total : 0;
      }
    });
    purchases.forEach((p) => {
      const d = toJsDate(p.createdAt);
      if (d && d >= weekStart) {
        const idx = saturdayWeekIndex(d);
        weekPurchases[idx] += p.total;
      }
    });
    const maxBar = Math.max(1, ...weekSales, ...weekPurchases);

    return {
      totalSales,
      totalPurchases,
      netProfit,
      totalExpenses,
      productCount,
      inventoryValue,
      lowStockItems,
      totalDue,
      weekSales,
      weekPurchases,
      maxBar,
      hasChartData: weekSales.some((v) => v > 0) || weekPurchases.some((v) => v > 0),
    };
  }, [sales, purchases, transactions, products, customers, period, store?.lowStockThreshold]);

  const recentOps = useMemo(() => {
    const items = [
      ...sales.map((s) => ({
        id: `sale-${s.id}`,
        title: s.type === 'sale' ? `فاتورة بيع #${s.invoiceNumber}` : `مرتجع #${s.invoiceNumber}`,
        subtitle: `${s.customerName || 'عميل نقدي'} · ${formatShortDateTime(s.createdAt)}`,
        amount: s.total,
        badge: s.type === 'sale' ? 'بيع' : 'مرتجع',
        badgeClass: s.type === 'sale' ? 'badge-emerald' : 'badge-rose',
        date: toJsDate(s.createdAt)?.getTime() || 0,
      })),
      ...purchases.map((p) => ({
        id: `pur-${p.id}`,
        title: `فاتورة شراء #${p.invoiceNumber}`,
        subtitle: `${p.supplierName || 'مورد مباشر'} · ${formatShortDateTime(p.createdAt)}`,
        amount: p.total,
        badge: 'شراء',
        badgeClass: 'badge-blue',
        date: toJsDate(p.createdAt)?.getTime() || 0,
      })),
    ];
    return items.sort((a, b) => b.date - a.date).slice(0, 6);
  }, [sales, purchases]);

  const handleRefresh = async () => {
    if (!hasStore) return;
    setRefreshing(true);
    try {
      await refreshData();
    } finally {
      setRefreshing(false);
    }
  };

  const KPI_CARDS = [
    { label: 'إجمالي المبيعات', value: stats.totalSales, money: true, icon: ShoppingBag, tone: 'emerald' },
    { label: 'إجمالي المشتريات', value: stats.totalPurchases, money: true, icon: Truck, tone: 'blue' },
    { label: 'صافي الربح', value: stats.netProfit, money: true, icon: TrendingUp, tone: 'violet' },
    { label: 'إجمالي المصروفات', value: stats.totalExpenses, money: true, icon: Wallet, tone: 'orange' },
    { label: 'عدد المنتجات', value: stats.productCount, money: false, icon: Package, tone: 'blue' },
    { label: 'قيمة المخزون', value: stats.inventoryValue, money: true, icon: Boxes, tone: 'emerald' },
    { label: 'منتجات منخفضة المخزون', value: stats.lowStockItems.length, money: false, icon: TriangleAlert, tone: 'orange' },
    { label: 'الديون المستحقة', value: stats.totalDue, money: true, icon: HandCoins, tone: 'rose' },
  ] as const;

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <div className="eyebrow">نظرة عامة</div>
          <h1 className="page-title">لوحة التحكم</h1>
          <p className="page-subtitle">ملخص أداء متجرك في مكان واحد ببيانات حقيقية ومستقلة.</p>
        </div>

        <div className="page-header-meta">
          <div className="date-chip">
            <Calendar size={14} />
            <span>{formatArabicDate()}</span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!hasStore || refreshing}
            onClick={() => void handleRefresh()}
          >
            <RefreshCw size={14} className={refreshing ? 'spin' : undefined} />
            <span>تحديث بيانات لوحة التحكم</span>
          </button>
        </div>
      </div>

      {/* Hero Welcome Banner */}
      <section className="welcome-banner" aria-label="ترحيب المنظومة">
        <div>
          <div className="hero-eyebrow">
            <span className="status-dot" aria-hidden="true" />
            <span>{hasStore ? `متجرك نشط · ${store?.name}` : 'بداية جديدة. إمكانيات أكبر.'}</span>
          </div>
          <h2 className="hero-title">أعمالك أكثر تنظيماً، وقراراتك أكثر وضوحاً.</h2>
          <p className="hero-subtitle">
            {hasStore
              ? 'جميع الأرقام أدناه محسوبة مباشرة من عمليات متجرك الحقيقية المحفوظة في السحابة، دون أي بيانات تجريبية.'
              : 'ابدأ الآن بإنشاء مساحة عمل مستقلة لمتجرك، وأضف فريقك بصلاحيات محددة، وتابع كل تفاصيل أعمالك من لوحة واحدة.'}
          </p>
          <div className="hero-actions">
            {hasStore ? (
              <Link to="/modules/pos" className="btn btn-primary">
                <span>بدء عملية بيع</span>
                <ArrowLeft size={15} />
              </Link>
            ) : (
              <button type="button" className="btn btn-primary" onClick={openOnboarding}>
                <span>أنشئ متجرك الآن</span>
                <ArrowLeft size={15} />
              </button>
            )}
            <span className="hero-trust">
              <ShieldCheck size={16} />
              <span>بيانات مستقلة وآمنة</span>
            </span>
          </div>
        </div>

        {/* Exact Storefront Custom Artwork */}
        <div className="store-art" aria-hidden="true">
          <div className="art-orbit art-orbit-lg" />
          <div className="art-orbit art-orbit-sm" />
          <div className="art-shop">
            <div className="art-awning" />
            <div className="art-shop-body">
              <div className="art-window">
                <Package size={22} strokeWidth={1.8} />
              </div>
              <div className="art-door" />
            </div>
          </div>
          <div className="art-float-chart">
            <TrendingUp size={15} />
            <span className="art-bar" />
            <span className="art-bar" />
            <span className="art-bar" />
            <span className="art-bar" />
          </div>
          <div className="art-float-check">
            <Check size={18} strokeWidth={2.5} />
          </div>
        </div>
      </section>

      {/* Store Performance Summary */}
      <div className="section-bar">
        <div className="section-bar-title">
          <h2>ملخص أداء المتجر</h2>
          <span className={`status-chip${hasStore ? ' live' : ''}`}>
            {hasStore ? 'بيانات حقيقية مباشرة' : 'بانتظار ربط متجرك'}
          </span>
        </div>

        <div className="period-switch" role="group" aria-label="الفترة الزمنية">
          {(
            [
              { key: 'today', label: 'اليوم' },
              { key: 'month', label: 'هذا الشهر' },
              { key: 'year', label: 'هذا العام' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              className={`period-btn${period === item.key ? ' active' : ''}`}
              aria-pressed={period === item.key}
              onClick={() => setPeriod(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 8 KPI Cards */}
      <section className="metrics-grid" aria-label="مؤشرات الأداء">
        {KPI_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.label} className="metric-card">
              <div className="metric-top">
                <span className="metric-label">{card.label}</span>
                <span className={`round-icon ${card.tone}`} aria-hidden="true">
                  <Icon size={17} strokeWidth={1.9} />
                </span>
              </div>
              <div className={`metric-value${!hasStore ? ' no-value' : ''}`}>
                {hasStore ? (
                  <>
                    <span>{card.money ? formatMoney(card.value) : formatNumber(card.value)}</span>
                    {card.money && <span className="metric-currency">{currencyLabel}</span>}
                  </>
                ) : (
                  '—'
                )}
              </div>
              <div className="metric-hint">
                {hasStore
                  ? card.label === 'منتجات منخفضة المخزون'
                    ? `تحت حد التنبيه (${store?.lowStockThreshold ?? 5})`
                    : 'محسوب تلقائياً من السحابة'
                  : 'تظهر البيانات بعد إعداد متجرك'}
              </div>
            </article>
          );
        })}
      </section>

      {/* Main Chart + Quick Access */}
      <div className="dashboard-grid-main">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">المبيعات والمشتريات</h3>
              <p className="panel-subtitle">الأداء الأسبوعي (السبت – الجمعة) بعملة {currencyLabel}</p>
            </div>
            <div className="legend-row">
              <span className="legend-item">
                <span className="legend-dot sales" />
                المبيعات
              </span>
              <span className="legend-item">
                <span className="legend-dot purchases" />
                المشتريات
              </span>
            </div>
          </div>

          <div className="chart-wrap">
            {hasStore && stats.hasChartData ? (
              <>
                <div className="chart-bars-grid" role="img" aria-label="مخطط مقارنة المبيعات والمشتريات الأسبوعية">
                  {WEEK_DAYS_AR.map((day, idx) => (
                    <div key={day} className="chart-day">
                      <div className="chart-pair">
                        <div
                          className="bar-col sales"
                          style={{ height: `${Math.max(4, (stats.weekSales[idx] / stats.maxBar) * 100)}%` }}
                          title={`المبيعات: ${formatMoney(stats.weekSales[idx], currencyLabel)}`}
                        />
                        <div
                          className="bar-col purchases"
                          style={{ height: `${Math.max(4, (stats.weekPurchases[idx] / stats.maxBar) * 100)}%` }}
                          title={`المشتريات: ${formatMoney(stats.weekPurchases[idx], currencyLabel)}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="chart-labels">
                  {WEEK_DAYS_AR.map((day) => (
                    <span key={day}>{day}</span>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="empty-state">
                  <div className="empty-icon emerald" aria-hidden="true">
                    <ChartNoAxesCombined size={20} />
                  </div>
                  <strong>لا توجد أرقام معروضة حالياً</strong>
                  <p>
                    لا تعرض المنظومة أي أرقام تجريبية أو وهمية. بمجرد تسجيل عمليات البيع والشراء سيظهر التحليل الأسبوعي
                    هنا تلقائياً.
                  </p>
                </div>
                <div className="chart-labels" style={{ borderTop: '1px solid var(--border)' }}>
                  {WEEK_DAYS_AR.map((day) => (
                    <span key={day}>{day}</span>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">وصول سريع</h3>
              <p className="panel-subtitle">انتقال مباشر لأهم مهامك اليومية</p>
            </div>
          </div>

          <div className="quick-grid">
            <Link to="/modules/pos" className="quick-tile">
              <span className="round-icon emerald">
                <ShoppingCart size={16} />
              </span>
              <div>
                <strong>عملية بيع جديدة</strong>
                <span>إصدار فاتورة فورية</span>
              </div>
            </Link>
            <Link to="/modules/products" className="quick-tile">
              <span className="round-icon blue">
                <Plus size={16} />
              </span>
              <div>
                <strong>إضافة منتج</strong>
                <span>تحديث المخزون</span>
              </div>
            </Link>
            <Link to="/modules/purchases" className="quick-tile">
              <span className="round-icon violet">
                <Truck size={16} />
              </span>
              <div>
                <strong>فاتورة شراء</strong>
                <span>توريد بضاعة</span>
              </div>
            </Link>
            <Link to="/modules/customers" className="quick-tile">
              <span className="round-icon orange">
                <UserPlus size={16} />
              </span>
              <div>
                <strong>إضافة عميل</strong>
                <span>حسابات وديون</span>
              </div>
            </Link>
          </div>

          <Link to="/settings" className="quick-footer-link">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Settings size={16} />
              إعدادات المتجر
            </span>
            <ArrowLeft size={15} />
          </Link>
        </section>
      </div>

      {/* Bottom Panels: Recent Operations & Inventory Alerts */}
      <div className="dashboard-grid-bottom">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">آخر العمليات</h3>
              <p className="panel-subtitle">أحدث فواتير البيع والمشتريات</p>
            </div>
            <span className="badge badge-muted">{recentOps.length} عمليات</span>
          </div>

          {recentOps.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon" aria-hidden="true">
                <ShoppingBag size={18} />
              </div>
              <strong>لا توجد عمليات مسجّلة بعد</strong>
              <p>ستظهر هنا كل فاتورة بيع أو مرتجع أو شراء فور تسجيلها.</p>
            </div>
          ) : (
            <ul className="item-list">
              {recentOps.map((op) => (
                <li key={op.id} className="item-row">
                  <div>
                    <strong>{op.title}</strong>
                    <span>{op.subtitle}</span>
                  </div>
                  <div style={{ textAlign: 'end' }}>
                    <span className={`badge ${op.badgeClass}`}>{op.badge}</span>
                    <strong style={{ fontFamily: 'var(--font-brand)', marginTop: 3 }}>
                      {formatMoney(op.amount, currencyLabel)}
                    </strong>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">تنبيهات المخزون</h3>
              <p className="panel-subtitle">منتجات وصلت إلى حد التنبيه</p>
            </div>
            <Link to="/modules/products" className="btn btn-soft btn-sm">
              إدارة المخزون
            </Link>
          </div>

          {stats.lowStockItems.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon emerald" aria-hidden="true">
                <ShieldCheck size={18} />
              </div>
              <strong>لا توجد تنبيهات مخزون</strong>
              <p>
                {hasStore
                  ? 'جميع منتجاتك بمستويات كمية جيدة حالياً.'
                  : 'ستظهر التنبيهات هنا عند انخفاض كمية أي منتج بعد إعداد متجرك.'}
              </p>
            </div>
          ) : (
            <ul className="item-list">
              {stats.lowStockItems.slice(0, 6).map((p) => (
                <li key={p.id} className="item-row">
                  <div>
                    <strong>{p.name}</strong>
                    <span>الحد الأدنى: {p.minStock} {p.unit || 'قطعة'}</span>
                  </div>
                  <span className={`badge ${p.quantity === 0 ? 'badge-rose' : 'badge-orange'}`}>
                    متبقي: {p.quantity}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Phase 1 Notice */}
      <div className="phase-notice">
        <Info size={18} />
        <div>
          <strong>ملاحظة حول هيكلة المنظومة:</strong> صُممت المنظومة بعزل كامل لكل متجر عبر{' '}
          <strong dir="ltr">Firebase Auth</strong> و{' '}
          <strong dir="ltr">Cloud Firestore</strong> مع قواعد أمان صارمة لصلاحيات المالك
          والمدير والموظفين. يمكنك البدء من لوحة التحكم، ثم إدارة كل الوحدات (نقطة البيع، المخزون، المشتريات،
          العملاء، المالية، التقارير، والنسخ الاحتياطي) ببيانات حقيقية 100%.
        </div>
      </div>
    </div>
  );
};
