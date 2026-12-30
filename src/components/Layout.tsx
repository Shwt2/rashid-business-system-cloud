import React, { useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  ChartNoAxesCombined,
  ChevronDown,
  CodeXml,
  DatabaseBackup,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store as StoreIcon,
  Truck,
  UserRoundCog,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ROLE_LABELS } from '../lib/types';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  moduleKey?: 'pos' | 'products' | 'purchases' | 'customers' | 'finance' | 'reports' | 'backup';
}

const MAIN_NAV: NavItem[] = [
  { to: '/', label: 'لوحة التحكم', icon: LayoutDashboard },
  { to: '/modules/pos', label: 'نقطة البيع', icon: ShoppingCart, moduleKey: 'pos' },
  { to: '/modules/products', label: 'المنتجات والمخزون', icon: Package, moduleKey: 'products' },
  { to: '/modules/purchases', label: 'المشتريات والموردون', icon: Truck, moduleKey: 'purchases' },
  { to: '/modules/customers', label: 'العملاء والمرتجعات', icon: Users, moduleKey: 'customers' },
  { to: '/modules/finance', label: 'الإدارة المالية', icon: Wallet, moduleKey: 'finance' },
  { to: '/modules/reports', label: 'التقارير والإحصائيات', icon: ChartNoAxesCombined, moduleKey: 'reports' },
  { to: '/modules/backup', label: 'النسخ الاحتياطي', icon: DatabaseBackup, moduleKey: 'backup' },
];

const SYSTEM_NAV: NavItem[] = [
  { to: '/staff', label: 'الموظفون والصلاحيات', icon: UserRoundCog },
  { to: '/settings', label: 'إعدادات المتجر', icon: Settings },
  { to: '/about', label: 'عن المطوّر', icon: CodeXml },
];

const ROUTE_BREADCRUMBS: Record<string, string> = {
  '/': 'لوحة التحكم',
  '/staff': 'فريق العمل والصلاحيات',
  '/settings': 'إعدادات المتجر',
  '/about': 'عن المطوّر',
  '/modules/pos': 'نقطة البيع',
  '/modules/products': 'المنتجات والمخزون',
  '/modules/purchases': 'المشتريات والموردون',
  '/modules/customers': 'العملاء والمرتجعات',
  '/modules/finance': 'الإدارة المالية',
  '/modules/reports': 'التقارير والإحصائيات',
  '/modules/backup': 'النسخ الاحتياطي',
};

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, store, member, openAuthModal, openOnboarding, signOut, toast, configured } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
    const title = ROUTE_BREADCRUMBS[location.pathname] || 'لوحة التحكم';
    document.title = `${title} | RASHID BUSINESS SYSTEM`;
  }, [location.pathname]);

  const currentBreadcrumb = ROUTE_BREADCRUMBS[location.pathname] || 'وحدات المنظومة';
  const hasLinkedStore = Boolean(user && store);

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop${menuOpen ? ' open' : ''}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />

      <aside className={`sidebar${menuOpen ? ' open' : ''}`} aria-label="القائمة الجانبية">
        <Link to="/" className="brand" aria-label="RASHID BUSINESS SYSTEM">
          <span className="brand-icon" aria-hidden="true">
            <ChartNoAxesCombined size={25} strokeWidth={2} />
          </span>
          <span className="brand-text">
            <strong>
              RASHID<span className="brand-dot">.</span>
            </strong>
            <small>BUSINESS SYSTEM</small>
          </span>
        </Link>

        <button
          type="button"
          className="workspace-card"
          onClick={() => (hasLinkedStore ? undefined : openOnboarding())}
          aria-label="مساحة متجرك"
        >
          <span className="workspace-avatar" aria-hidden="true">
            <StoreIcon size={17} />
          </span>
          <span className="workspace-meta">
            <strong>{store ? store.name : 'مساحة متجرك'}</strong>
            <span>{store ? `${store.category} · ${store.currencyLabel}` : 'إدارة أعمالك تبدأ من هنا'}</span>
          </span>
          <ChevronDown size={15} className="workspace-chevron" aria-hidden="true" />
        </button>

        <nav className="nav-section" aria-label="القائمة الرئيسية">
          <div className="nav-section-title">القائمة الرئيسية</div>
          <ul className="nav-list">
            {MAIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                  >
                    <Icon size={17} strokeWidth={1.9} />
                    <span className="nav-link-label">{item.label}</span>
                    {item.moduleKey && (
                      <span className={`phase-pill${hasLinkedStore ? ' live' : ''}`}>
                        {hasLinkedStore ? 'مفعّل' : 'مرحلة لاحقة'}
                      </span>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <nav className="nav-section" aria-label="إدارة المنظومة">
          <div className="nav-section-title">إدارة المنظومة</div>
          <ul className="nav-list">
            {SYSTEM_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                  >
                    <Icon size={17} strokeWidth={1.9} />
                    <span className="nav-link-label">{item.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <div className="security-note">
            <ShieldCheck size={18} />
            <div>
              <strong>متجرك في أمان</strong>
              <span>مساحة مستقلة. بيانات خاصة.</span>
            </div>
          </div>

          <div className="sidebar-auth-box">
            {user ? (
              <>
                <div className="sidebar-user-row">
                  <span className="user-avatar" aria-hidden="true">
                    {(profile?.displayName || user.email || 'م').charAt(0)}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <strong>{profile?.displayName || user.displayName || 'مستخدم'}</strong>
                    <span>{member ? ROLE_LABELS[member.role] : user.email}</span>
                  </div>
                </div>
                <button type="button" className="btn btn-secondary btn-sm btn-block" onClick={() => void signOut()}>
                  <LogOut size={14} />
                  <span>تسجيل الخروج</span>
                </button>
              </>
            ) : (
              <>
                <div className="sidebar-user-row">
                  <span className="user-avatar" aria-hidden="true">
                    م
                  </span>
                  <div>
                    <strong>مرحباً بك</strong>
                    <span>سجّل الدخول للبدء</span>
                  </div>
                </div>
                <button type="button" className="btn btn-primary btn-sm btn-block" onClick={() => openAuthModal('signin')}>
                  <span>تسجيل الدخول</span>
                  <ArrowLeft size={14} />
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-start">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div className="breadcrumb">
              <span>المنظومة</span>
              <span aria-hidden="true">/</span>
              <strong>{currentBreadcrumb}</strong>
            </div>
          </div>

          <div className="topbar-actions">
            <span className="version-pill">{hasLinkedStore ? 'متصل بالسحابة' : 'الإصدار الأول'}</span>
            {user ? (
              !store ? (
                <button type="button" className="btn btn-primary btn-sm" onClick={openOnboarding}>
                  <span>إعداد متجرك</span>
                  <ArrowLeft size={14} />
                </button>
              ) : (
                <Link to="/settings" className="btn btn-secondary btn-sm">
                  <Settings size={14} />
                  <span>الإعدادات</span>
                </Link>
              )
            ) : (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => openAuthModal('signin')}>
                <span>تسجيل الدخول</span>
                <ArrowLeft size={14} />
              </button>
            )}
          </div>
        </header>

        <main className="main-content">
          {!configured && (
            <div className="config-banner" role="status">
              <span>
                <strong>وضع المعاينة السحابية:</strong> الواجهة جاهزة بالكامل بنفس التصميم وقواعد الأمان، وبانتظار ربط
                إعدادات مشروع Firebase لتفعيل تسجيل الدخول وحفظ البيانات الحقيقية.
              </span>
              <Link to="/about" className="btn btn-secondary btn-sm">
                عن المنظومة
              </Link>
            </div>
          )}
          {children}
        </main>

        <footer className="app-footer">
          <div>
            © {new Date().getFullYear()} <strong style={{ fontFamily: 'var(--font-brand)', direction: 'ltr', display: 'inline-block' }}>RASHID BUSINESS SYSTEM</strong> · صُنع بعناية لنجاح أعمالك •{' '}
            <Link to="/about">راشد المشالي</Link>
          </div>
          <div style={{ display: 'flex', gap: 14 }}>
            <Link to="/settings">إعدادات المتجر</Link>
            <Link to="/about">عن المطوّر</Link>
          </div>
        </footer>
      </div>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <ShieldCheck size={16} color="#58d6aa" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
};
