import React from 'react';
import { ArrowLeft, ShieldCheck, Store } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const AccessGate: React.FC<{ title?: string; subtitle?: string }> = ({
  title = 'مساحة خاصة لمتجرك',
  subtitle = 'سجّل الدخول للوصول إلى بيانات متجرك وإعداداته.',
}) => {
  const { user, store, openAuthModal, openOnboarding } = useApp();

  if (!user) {
    return (
      <section className="panel access-prompt">
        <div className="access-prompt-icon" aria-hidden="true">
          <ShieldCheck size={36} strokeWidth={1.7} />
        </div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
        <button type="button" className="btn btn-primary" onClick={() => openAuthModal('signin')}>
          <span>تسجيل الدخول</span>
          <ArrowLeft size={15} />
        </button>
      </section>
    );
  }

  if (!store) {
    return (
      <section className="panel access-prompt">
        <div className="access-prompt-icon" aria-hidden="true">
          <Store size={36} strokeWidth={1.7} />
        </div>
        <h2>أكمل إعداد متجرك</h2>
        <p>حسابك جاهز الآن. أنشئ مساحة متجرك المستقلة لتبدأ بإضافة بياناتك وإدارة فريقك.</p>
        <button type="button" className="btn btn-primary" onClick={openOnboarding}>
          <span>أنشئ متجرك الآن</span>
          <ArrowLeft size={15} />
        </button>
      </section>
    );
  }

  return null;
};
