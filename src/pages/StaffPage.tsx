import React, { useState } from 'react';
import { ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { AccessGate } from '../components/AccessGate';
import { useApp } from '../context/AppContext';
import { getFirebaseErrorMessage } from '../lib/firebase';
import {
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSION_KEYS,
  PERMISSION_LABELS,
  ROLE_LABELS,
  type PermissionMap,
  type StaffRole,
} from '../lib/types';

export const StaffPage: React.FC = () => {
  const { user, store, member, members, invites, createInvite, revokeInvite, updateMemberAccess, removeMember } = useApp();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Exclude<StaffRole, 'owner'>>('cashier');
  const [permissions, setPermissions] = useState<PermissionMap>({ ...DEFAULT_ROLE_PERMISSIONS.cashier });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canManage = member?.role === 'owner' || member?.role === 'manager';

  const handleRoleChange = (nextRole: Exclude<StaffRole, 'owner'>) => {
    setRole(nextRole);
    setPermissions({ ...DEFAULT_ROLE_PERMISSIONS[nextRole] });
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await createInvite({ email, displayName, role, permissions });
      setDisplayName('');
      setEmail('');
    } catch (err) {
      setError(getFirebaseErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">فريق واحد، أهداف مشتركة</div>
          <h1 className="page-title">الموظفون والصلاحيات</h1>
          <p className="page-subtitle">الأشخاص المناسبون، والصلاحيات المناسبة.</p>
        </div>
        <span className="subtle-badge">
          <ShieldCheck size={14} />
          تحكم كامل بالصلاحيات
        </span>
      </div>

      {!user || !store ? (
        <AccessGate />
      ) : !canManage ? (
        <section className="panel access-prompt">
          <div className="access-prompt-icon">
            <ShieldCheck size={32} />
          </div>
          <h2>صلاحية محدودة</h2>
          <p>إدارة الموظفين والصلاحيات متاحة فقط لمالك المتجر أو المدير.</p>
        </section>
      ) : (
        <div className="form-stack" style={{ gap: 18 }}>
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">دعوة موظف جديد</h2>
                <p className="panel-subtitle">
                  تُحفظ الدعوة في قاعدة البيانات ويحصل الموظف تلقائياً على الصلاحيات المحددة فقط عند تأكيد بريده.
                </p>
              </div>
            </div>

            {error && (
              <div className="alert-error" style={{ marginBottom: 12 }}>
                {error}
              </div>
            )}

            <form className="form-stack" onSubmit={(e) => void handleInvite(e)}>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="inv-name">اسم الموظف</label>
                  <input
                    id="inv-name"
                    className="input"
                    required
                    placeholder="أحمد علي"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="inv-email">البريد الإلكتروني</label>
                  <input
                    id="inv-email"
                    type="email"
                    className="input"
                    required
                    dir="ltr"
                    style={{ textAlign: 'right' }}
                    placeholder="staff@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="inv-role">الدور الوظيفي</label>
                  <select
                    id="inv-role"
                    className="select"
                    value={role}
                    onChange={(e) => handleRoleChange(e.target.value as Exclude<StaffRole, 'owner'>)}
                  >
                    {member.role === 'owner' && <option value="manager">مدير المتجر</option>}
                    <option value="cashier">كاشير (مبيعات)</option>
                    <option value="accountant">محاسب</option>
                    <option value="inventory">مسؤول مخزون</option>
                  </select>
                </div>
              </div>

              <div className="field">
                <label>الصلاحيات التفصيلية</label>
                <div className="perm-grid">
                  {PERMISSION_KEYS.map((key) => {
                    const locked = member.role !== 'owner' && (key === 'staff' || key === 'settings');
                    return (
                      <label key={key} className="perm-check" style={{ opacity: locked ? 0.55 : 1 }}>
                        <input
                          type="checkbox"
                          disabled={locked}
                          checked={permissions[key]}
                          onChange={(e) =>
                            setPermissions((prev) => ({ ...prev, [key]: e.target.checked }))
                          }
                        />
                        <span>{PERMISSION_LABELS[key]}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <UserPlus size={15} />
                  <span>{submitting ? 'جارٍ الإرسال...' : 'إرسال دعوة الموظف'}</span>
                </button>
              </div>
            </form>
          </section>

          <section className="panel">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">أعضاء الفريق الحاليون</h2>
                <p className="panel-subtitle">{members.length} عضو نشط في متجر {store.name}</p>
              </div>
            </div>

            <div tabIndex={0} role="region" aria-label="جدول الموظفين" className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>الموظف</th>
                    <th>البريد الإلكتروني</th>
                    <th>الدور</th>
                    <th>الحالة</th>
                    <th>إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.uid}>
                      <th>{m.displayName}</th>
                      <td data-label="البريد" dir="ltr" style={{ textAlign: 'right' }}>
                        {m.email}
                      </td>
                      <td data-label="الدور">
                        <span className={`badge ${m.role === 'owner' ? 'badge-emerald' : 'badge-blue'}`}>
                          {ROLE_LABELS[m.role]}
                        </span>
                      </td>
                      <td data-label="الحالة">
                        <span className={`badge ${m.active ? 'badge-emerald' : 'badge-muted'}`}>
                          {m.active ? 'نشط' : 'موقوف'}
                        </span>
                      </td>
                      <td data-label="إجراء">
                        {m.role === 'owner' || (member.role === 'manager' && m.role === 'manager') ? (
                          <span style={{ color: 'var(--muted-foreground)', fontSize: 11.5 }}>محمي</span>
                        ) : (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => void updateMemberAccess(m.uid, m.role, m.permissions, !m.active)}
                            >
                              {m.active ? 'تعطيل' : 'تفعيل'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => void removeMember(m.uid)}
                              aria-label={`إزالة ${m.displayName}`}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {invites.length > 0 && (
            <section className="panel">
              <div className="panel-header">
                <h2 className="panel-title">الدعوات المعلّقة</h2>
              </div>
              <ul className="item-list">
                {invites.map((inv) => (
                  <li key={inv.id} className="item-row">
                    <div>
                      <strong>{inv.displayName}</strong>
                      <span>
                        {inv.email} · {ROLE_LABELS[inv.role]}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => void revokeInvite(inv.id)}
                    >
                      إلغاء الدعوة
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
