import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CodeXml, Eye, MessageCircle, ShieldCheck, Store } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">وراء المنظومة</div>
          <h1 className="page-title">عن المطوّر</h1>
          <p className="page-subtitle">تقنية تُبسّط أعمالك، وترافق طموحك.</p>
        </div>
      </div>

      <section className="about-card">
        <div className="about-icon" aria-hidden="true">
          <CodeXml size={28} />
        </div>
        <div className="eyebrow">الفكرة. التطوير. الاهتمام بالتفاصيل.</div>
        <h2 className="about-brand">RASHID BUSINESS SYSTEM</h2>
        <p style={{ margin: 0, color: 'var(--muted-foreground)', fontSize: 13.5 }}>
          منظومة الإدارة التجارية والمبيعات المتكاملة
        </p>

        <div className="dev-chip">
          <span className="dev-avatar" aria-hidden="true">ر</span>
          <div>
            <small>تصميم وتطوير</small>
            <strong>راشد المشالي</strong>
          </div>
        </div>

        <p style={{ margin: '6px 0', maxWidth: '58ch', color: 'var(--muted-foreground)', fontSize: 13.5, lineHeight: 1.75 }}>
          صُممت المنظومة لتمنح أصحاب المتاجر والأعمال تجربة واضحة وسريعة وآمنة لإدارة المبيعات والمخزون والمشتريات
          والفريق من مكان واحد، مع عزل تام لبيانات كل متجر وصلاحيات دقيقة تحمي خصوصية أعمالك.
        </p>

        <a
          href="https://wa.me/218945653452"
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary"
        >
          <MessageCircle size={16} />
          <span>تواصل عبر واتساب</span>
          <span dir="ltr" style={{ fontFamily: 'var(--font-brand)', opacity: 0.9 }}>
            +218 94 565 3452
          </span>
        </a>

        <div className="feature-chips">
          <span className="feature-chip">
            <Store size={14} />
            لكل أنواع المتاجر
          </span>
          <span className="feature-chip">
            <ShieldCheck size={14} />
            بيانات مستقلة وآمنة
          </span>
          <span className="feature-chip">
            <Eye size={14} />
            رؤية أوضح لأعمالك
          </span>
        </div>

        <Link to="/" className="btn btn-secondary" style={{ marginTop: 6 }}>
          <ArrowRight size={15} />
          <span>العودة إلى لوحة التحكم</span>
        </Link>
      </section>
    </div>
  );
};
