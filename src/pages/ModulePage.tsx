import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Clock, Layers, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ModuleSlug } from '../lib/types';
import { PosModule, ProductsModule } from './modules/PosProducts';
import {
  BackupModule,
  CustomersModule,
  FinanceModule,
  PurchasesModule,
  ReportsModule,
} from './modules/Operations';

const MODULE_META: Record<ModuleSlug, { title: string; subtitle: string; eyebrow: string }> = {
  pos: { eyebrow: 'نمو خطوة بخطوة', title: 'نقطة البيع', subtitle: 'إصدار فواتير البيع والمرتجعات وخصم المخزون فورياً.' },
  products: { eyebrow: 'إدارة المخزون', title: 'المنتجات والمخزون', subtitle: 'متابعة الكميات، التكلفة، أسعار البيع، وتنبيهات النقص.' },
  purchases: { eyebrow: 'سلسلة التوريد', title: 'المشتريات والموردون', subtitle: 'توريد البضاعة وتحديث التكلفة وحسابات الموردين.' },
  customers: { eyebrow: 'علاقات العملاء', title: 'العملاء والمرتجعات', subtitle: 'متابعة أرصدة العملاء والديون وسجل المرتجعات.' },
  finance: { eyebrow: 'الضبط المالي', title: 'الإدارة المالية', subtitle: 'المصروفات والإيرادات والدفعات وسندات السداد.' },
  reports: { eyebrow: 'رؤية أعمق', title: 'التقارير والإحصائيات', subtitle: 'ملخصات الأرباح والمبيعات والمخزون ببيانات حقيقية.' },
  backup: { eyebrow: 'حماية البيانات', title: 'النسخ الاحتياطي', subtitle: 'تصدير نسخة كاملة من بيانات متجرك وسجل أمان غير قابل للتعديل.' },
};

export const ModulePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const key = (slug && slug in MODULE_META ? slug : 'pos') as ModuleSlug;
  const meta = MODULE_META[key];
  const { user, store, can, openAuthModal } = useApp();
  const isActive = Boolean(user && store);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">{meta.eyebrow}</div>
          <h1 className="page-title">{meta.title}</h1>
          <p className="page-subtitle">{isActive ? meta.subtitle : 'نبني أدوات متجرك على أساس متين.'}</p>
        </div>
        <span className="subtle-badge">
          <Clock size={14} />
          {isActive ? 'وحدة مفعّلة' : 'مرحلة لاحقة'}
        </span>
      </div>

      {!isActive ? (
        <section className="panel access-prompt">
          <div className="access-prompt-icon" aria-hidden="true">
            <Layers size={34} strokeWidth={1.7} />
          </div>
          <h2>كل خطوة في وقتها المناسب</h2>
          <p>
            تركّز النسخة المفتوحة للزائر على إنشاء الحساب وإعداد مساحة المتجر وإدارة الفريق ولوحة التحكم بالبيانات
            الحقيقية. عند تسجيل الدخول وربط متجرك تُفعّل هذه الوحدة مباشرة.
          </p>
          <ul className="confirm-list">
            <li>
              <ShieldCheck size={16} />
              <span>لا توجد وظائف تجريبية أو عمليات بيع وهمية</span>
            </li>
            <li>
              <ShieldCheck size={16} />
              <span>جميع البيانات محمية ومعزولة لكل متجر عبر Cloud Firestore</span>
            </li>
          </ul>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" className="btn btn-primary" onClick={() => openAuthModal('signin')}>
              تسجيل الدخول لتفعيل الوحدة
            </button>
            <Link to="/" className="btn btn-secondary">
              <ArrowRight size={15} />
              العودة إلى لوحة التحكم
            </Link>
          </div>
        </section>
      ) : !can(key) ? (
        <section className="panel access-prompt">
          <div className="access-prompt-icon" aria-hidden="true">
            <ShieldCheck size={34} />
          </div>
          <h2>صلاحية محدودة</h2>
          <p>حسابك لا يملك صلاحية الوصول إلى قسم «{meta.title}». تواصل مع مالك المتجر.</p>
          <Link to="/" className="btn btn-primary">
            <ArrowRight size={15} />
            العودة إلى لوحة التحكم
          </Link>
        </section>
      ) : key === 'pos' ? (
        <PosModule />
      ) : key === 'products' ? (
        <ProductsModule />
      ) : key === 'purchases' ? (
        <PurchasesModule />
      ) : key === 'customers' ? (
        <CustomersModule />
      ) : key === 'finance' ? (
        <FinanceModule />
      ) : key === 'reports' ? (
        <ReportsModule />
      ) : (
        <BackupModule />
      )}
    </div>
  );
};
