import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  increment,
} from 'firebase/firestore';
import { auth, db, getFirebaseErrorMessage, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import {
  DEFAULT_ROLE_PERMISSIONS,
  type BackupRecord,
  type Customer,
  type Invite,
  type InvoiceItem,
  type Member,
  type PaymentMethod,
  type PermissionMap,
  type Product,
  type Purchase,
  type Sale,
  type StaffRole,
  type Store,
  type Supplier,
  type Transaction,
  type UserProfile,
} from '../lib/types';

export type AuthModalMode = 'signin' | 'signup' | 'reset';

interface CreateStoreInput {
  name: string;
  category: string;
  currency: string;
  currencyLabel: string;
  phone: string;
  address: string;
  lowStockThreshold: number;
}

interface AppContextValue {
  configured: boolean;
  loadingAuth: boolean;
  user: User | null;
  profile: UserProfile | null;
  store: Store | null;
  member: Member | null;
  loadingStore: boolean;
  products: Product[];
  customers: Customer[];
  suppliers: Supplier[];
  sales: Sale[];
  purchases: Purchase[];
  transactions: Transaction[];
  members: Member[];
  invites: Invite[];
  backups: BackupRecord[];
  authModalOpen: boolean;
  authModalMode: AuthModalMode;
  onboardingOpen: boolean;
  toast: string | null;
  showToast: (msg: string) => void;
  openAuthModal: (mode?: AuthModalMode) => void;
  closeAuthModal: () => void;
  setAuthModalMode: (mode: AuthModalMode) => void;
  openOnboarding: () => void;
  closeOnboarding: () => void;
  can: (perm: keyof PermissionMap) => boolean;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (displayName: string, email: string, password: string) => Promise<void>;
  signInGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  createStore: (input: CreateStoreInput) => Promise<void>;
  updateStoreSettings: (patch: Partial<Pick<Store, 'name' | 'category' | 'currency' | 'currencyLabel' | 'phone' | 'address' | 'invoiceFooter' | 'lowStockThreshold' | 'taxEnabled' | 'taxRate'>>) => Promise<void>;
  refreshData: () => Promise<void>;
  saveProduct: (data: Omit<Product, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  removeProduct: (id: string) => Promise<void>;
  saveCustomer: (data: Omit<Customer, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  removeCustomer: (id: string) => Promise<void>;
  saveSupplier: (data: Omit<Supplier, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  removeSupplier: (id: string) => Promise<void>;
  recordSale: (params: {
    type: 'sale' | 'return';
    customerId: string | null;
    customerName: string;
    items: InvoiceItem[];
    discount: number;
    paidAmount: number;
    paymentMethod: PaymentMethod;
    invoiceNumber: string;
    notes: string;
  }) => Promise<void>;
  recordPurchase: (params: {
    supplierId: string | null;
    supplierName: string;
    items: InvoiceItem[];
    paidAmount: number;
    invoiceNumber: string;
    notes: string;
  }) => Promise<void>;
  addTransaction: (params: {
    type: Transaction['type'];
    category: string;
    amount: number;
    description: string;
    paymentMethod: Exclude<PaymentMethod, 'credit'>;
    referenceId?: string | null;
  }) => Promise<void>;
  createInvite: (params: {
    email: string;
    displayName: string;
    role: Exclude<StaffRole, 'owner'>;
    permissions: PermissionMap;
  }) => Promise<void>;
  revokeInvite: (emailLower: string) => Promise<void>;
  updateMemberAccess: (uid: string, role: StaffRole, permissions: PermissionMap, active: boolean) => Promise<void>;
  removeMember: (uid: string) => Promise<void>;
  exportAndLogBackup: (label: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loadingAuth, setLoadingAuth] = useState(isFirebaseConfigured);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [store, setStore] = useState<Store | null>(null);
  const [member, setMember] = useState<Member | null>(null);
  const [loadingStore, setLoadingStore] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [backups, setBackups] = useState<BackupRecord[]>([]);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('signin');
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const openAuthModal = useCallback((mode: AuthModalMode = 'signin') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);
  const openOnboarding = useCallback(() => {
    if (!user) {
      openAuthModal('signup');
      return;
    }
    setOnboardingOpen(true);
  }, [user, openAuthModal]);
  const closeOnboarding = useCallback(() => setOnboardingOpen(false), []);

  // Auth listener
  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setLoadingAuth(false);
      return;
    }
    const firestore = db;
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        setStore(null);
        setMember(null);
        setProducts([]);
        setCustomers([]);
        setSuppliers([]);
        setSales([]);
        setPurchases([]);
        setTransactions([]);
        setMembers([]);
        setInvites([]);
        setBackups([]);
        setLoadingAuth(false);
        return;
      }

      try {
        const userRef = doc(firestore, 'users', nextUser.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        } else {
          const newProfile: UserProfile = {
            uid: nextUser.uid,
            displayName: nextUser.displayName || nextUser.email?.split('@')[0] || 'مستخدم جديد',
            email: (nextUser.email || '').toLowerCase(),
            photoURL: nextUser.photoURL || '',
            activeStoreId: null,
          };
          await setDoc(userRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setProfile(newProfile);
        }
      } catch (err) {
        showToast(getFirebaseErrorMessage(err));
      } finally {
        setLoadingAuth(false);
      }
    });
    return () => unsub();
  }, [showToast]);

  // Listen to active store + membership
  useEffect(() => {
    if (!db || !user || !profile?.activeStoreId) {
      setStore(null);
      setMember(null);
      return;
    }
    const storeId = profile.activeStoreId;
    setLoadingStore(true);
    const unsubStore = onSnapshot(
      doc(db, 'stores', storeId),
      (snap) => {
        if (snap.exists()) {
          setStore({ id: snap.id, ...(snap.data() as Omit<Store, 'id'>) });
        } else {
          setStore(null);
        }
        setLoadingStore(false);
      },
      () => setLoadingStore(false)
    );
    const unsubMember = onSnapshot(
      doc(db, 'stores', storeId, 'members', user.uid),
      (snap) => {
        if (snap.exists()) {
          setMember(snap.data() as Member);
        } else {
          setMember(null);
        }
      },
      () => setMember(null)
    );
    return () => {
      unsubStore();
      unsubMember();
    };
  }, [user, profile?.activeStoreId]);

  const can = useCallback(
    (perm: keyof PermissionMap): boolean => {
      if (!member || !member.active) return false;
      if (member.role === 'owner') return true;
      if (member.role === 'manager' && perm !== 'staff' && perm !== 'settings') return true;
      return Boolean(member.permissions?.[perm]);
    },
    [member]
  );

  // Real-time subcollections
  useEffect(() => {
    if (!db || !store || !member || !member.active) {
      setProducts([]);
      setCustomers([]);
      setSuppliers([]);
      setSales([]);
      setPurchases([]);
      setTransactions([]);
      setMembers([]);
      setInvites([]);
      setBackups([]);
      return;
    }
    const sid = store.id;
    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        query(collection(db, 'stores', sid, 'products'), orderBy('createdAt', 'desc')),
        (snap) => setProducts(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }))),
        () => {}
      )
    );
    unsubs.push(
      onSnapshot(
        query(collection(db, 'stores', sid, 'customers'), orderBy('createdAt', 'desc')),
        (snap) => setCustomers(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Customer, 'id'>) }))),
        () => {}
      )
    );
    unsubs.push(
      onSnapshot(
        query(collection(db, 'stores', sid, 'suppliers'), orderBy('createdAt', 'desc')),
        (snap) => setSuppliers(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Supplier, 'id'>) }))),
        () => {}
      )
    );
    unsubs.push(
      onSnapshot(
        query(collection(db, 'stores', sid, 'sales'), orderBy('createdAt', 'desc')),
        (snap) => setSales(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Sale, 'id'>) }))),
        () => {}
      )
    );
    unsubs.push(
      onSnapshot(
        query(collection(db, 'stores', sid, 'purchases'), orderBy('createdAt', 'desc')),
        (snap) => setPurchases(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Purchase, 'id'>) }))),
        () => {}
      )
    );
    if (can('finance') || can('reports')) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'stores', sid, 'transactions'), orderBy('createdAt', 'desc')),
          (snap) => setTransactions(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Transaction, 'id'>) }))),
          () => {}
        )
      );
    }
    if (member.role === 'owner' || member.role === 'manager') {
      unsubs.push(
        onSnapshot(
          collection(db, 'stores', sid, 'members'),
          (snap) => setMembers(snap.docs.map((d) => d.data() as Member)),
          () => {}
        )
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'stores', sid, 'invites'), where('status', '==', 'pending')),
          (snap) => setInvites(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Invite, 'id'>) }))),
          () => {}
        )
      );
    }
    if (can('backup')) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'stores', sid, 'backups'), orderBy('createdAt', 'desc')),
          (snap) => setBackups(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BackupRecord, 'id'>) }))),
          () => {}
        )
      );
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [store, member, can]);

  const requireDb = () => {
    if (!db || !auth || !isFirebaseConfigured) {
      throw new Error('لم يتم ربط مشروع Firebase بعد. أضف إعدادات Firebase لتفعيل الحفظ السحابي.');
    }
    return { db, auth };
  };

  const signInEmail = useCallback(async (email: string, password: string) => {
    const { auth: a } = requireDb();
    await signInWithEmailAndPassword(a, email.trim(), password);
    setAuthModalOpen(false);
    showToast('تم تسجيل الدخول بنجاح.');
  }, [showToast]);

  const signUpEmail = useCallback(async (displayName: string, email: string, password: string) => {
    const { auth: a, db: f } = requireDb();
    const cred = await createUserWithEmailAndPassword(a, email.trim(), password);
    await updateProfile(cred.user, { displayName: displayName.trim() });
    await setDoc(doc(f, 'users', cred.user.uid), {
      uid: cred.user.uid,
      displayName: displayName.trim(),
      email: email.trim().toLowerCase(),
      photoURL: '',
      activeStoreId: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    setProfile({
      uid: cred.user.uid,
      displayName: displayName.trim(),
      email: email.trim().toLowerCase(),
      activeStoreId: null,
    });
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Optional verification notification
    }
    setAuthModalOpen(false);
    setOnboardingOpen(true);
    showToast('تم إنشاء حسابك. أكمل إعداد مساحة متجرك الآن.');
  }, [showToast]);

  const signInGoogle = useCallback(async () => {
    const { auth: a } = requireDb();
    if (!googleProvider) throw new Error('موفر Google غير مفعّل.');
    await signInWithPopup(a, googleProvider);
    setAuthModalOpen(false);
    showToast('تم تسجيل الدخول عبر Google بنجاح.');
  }, [showToast]);

  const resetPassword = useCallback(async (email: string) => {
    const { auth: a } = requireDb();
    await sendPasswordResetEmail(a, email.trim());
    showToast('تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.');
  }, [showToast]);

  const signOut = useCallback(async () => {
    if (!auth) return;
    await firebaseSignOut(auth);
    showToast('تم تسجيل الخروج.');
  }, [showToast]);

  const createStore = useCallback(
    async (input: CreateStoreInput) => {
      const { db: f } = requireDb();
      if (!user) throw new Error('سجّل الدخول أولاً.');
      const storeRef = doc(collection(f, 'stores'));
      const memberRef = doc(f, 'stores', storeRef.id, 'members', user.uid);
      const userRef = doc(f, 'users', user.uid);

      const batch = writeBatch(f);
      batch.set(storeRef, {
        name: input.name.trim(),
        category: input.category.trim(),
        currency: input.currency,
        currencyLabel: input.currencyLabel,
        phone: input.phone.trim(),
        address: input.address.trim(),
        invoiceFooter: 'شكراً لتعاملكم معنا',
        lowStockThreshold: Math.max(0, Number(input.lowStockThreshold) || 5),
        taxEnabled: false,
        taxRate: 0,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(memberRef, {
        uid: user.uid,
        email: (user.email || '').toLowerCase(),
        displayName: profile?.displayName || user.displayName || 'مالك المتجر',
        role: 'owner' as StaffRole,
        active: true,
        permissions: DEFAULT_ROLE_PERMISSIONS.owner,
        invitedBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(userRef, {
        activeStoreId: storeRef.id,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setProfile((prev) => (prev ? { ...prev, activeStoreId: storeRef.id } : prev));
      setOnboardingOpen(false);
      showToast('تم إنشاء مساحة متجرك المستقلة بنجاح.');
    },
    [user, profile, showToast]
  );

  const updateStoreSettings = useCallback(
    async (patch: Partial<Pick<Store, 'name' | 'category' | 'currency' | 'currencyLabel' | 'phone' | 'address' | 'invoiceFooter' | 'lowStockThreshold' | 'taxEnabled' | 'taxRate'>>) => {
      const { db: f } = requireDb();
      if (!store) throw new Error('لا يوجد متجر مرتبط.');
      await updateDoc(doc(f, 'stores', store.id), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      showToast('تم حفظ إعدادات المتجر.');
    },
    [store, showToast]
  );

  const refreshData = useCallback(async () => {
    if (!db || !store) return;
    await getDocs(query(collection(db, 'stores', store.id, 'sales')));
    showToast('تم تحديث بيانات لوحة التحكم.');
  }, [store, showToast]);

  const saveProduct = useCallback(
    async (data: Omit<Product, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      const { db: f } = requireDb();
      if (!store || !user) throw new Error('سجّل الدخول واربط متجرك أولاً.');
      if (existingId) {
        await updateDoc(doc(f, 'stores', store.id, 'products', existingId), {
          ...data,
          updatedAt: serverTimestamp(),
        });
        showToast('تم تحديث المنتج.');
      } else {
        await addDoc(collection(f, 'stores', store.id, 'products'), {
          ...data,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('تمت إضافة المنتج بنجاح.');
      }
    },
    [store, user, showToast]
  );

  const removeProduct = useCallback(
    async (id: string) => {
      const { db: f } = requireDb();
      if (!store) return;
      await deleteDoc(doc(f, 'stores', store.id, 'products', id));
      showToast('تم حذف المنتج.');
    },
    [store, showToast]
  );

  const saveCustomer = useCallback(
    async (data: Omit<Customer, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      const { db: f } = requireDb();
      if (!store || !user) throw new Error('سجّل الدخول واربط متجرك أولاً.');
      if (existingId) {
        await updateDoc(doc(f, 'stores', store.id, 'customers', existingId), {
          ...data,
          updatedAt: serverTimestamp(),
        });
        showToast('تم تحديث بيانات العميل.');
      } else {
        await addDoc(collection(f, 'stores', store.id, 'customers'), {
          ...data,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('تمت إضافة العميل.');
      }
    },
    [store, user, showToast]
  );

  const removeCustomer = useCallback(
    async (id: string) => {
      const { db: f } = requireDb();
      if (!store) return;
      await deleteDoc(doc(f, 'stores', store.id, 'customers', id));
      showToast('تم حذف العميل.');
    },
    [store, showToast]
  );

  const saveSupplier = useCallback(
    async (data: Omit<Supplier, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      const { db: f } = requireDb();
      if (!store || !user) throw new Error('سجّل الدخول واربط متجرك أولاً.');
      if (existingId) {
        await updateDoc(doc(f, 'stores', store.id, 'suppliers', existingId), {
          ...data,
          updatedAt: serverTimestamp(),
        });
        showToast('تم تحديث بيانات المورد.');
      } else {
        await addDoc(collection(f, 'stores', store.id, 'suppliers'), {
          ...data,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('تمت إضافة المورد.');
      }
    },
    [store, user, showToast]
  );

  const removeSupplier = useCallback(
    async (id: string) => {
      const { db: f } = requireDb();
      if (!store) return;
      await deleteDoc(doc(f, 'stores', store.id, 'suppliers', id));
      showToast('تم حذف المورد.');
    },
    [store, showToast]
  );

  const recordSale = useCallback(
    async (params: {
      type: 'sale' | 'return';
      customerId: string | null;
      customerName: string;
      items: InvoiceItem[];
      discount: number;
      paidAmount: number;
      paymentMethod: PaymentMethod;
      invoiceNumber: string;
      notes: string;
    }) => {
      const { db: f } = requireDb();
      if (!store || !user) throw new Error('سجّل الدخول أولاً.');
      const subtotal = params.items.reduce((s, i) => s + i.total, 0);
      const total = Math.max(0, subtotal - params.discount);
      const costTotal = params.items.reduce((s, i) => s + i.unitCost * i.quantity, 0);
      const paid = Math.min(total, Math.max(0, params.paidAmount));
      const due = Math.max(0, total - paid);
      const profit = params.type === 'sale' ? total - costTotal : -(total - costTotal);

      await runTransaction(f, async (tx) => {
        for (const item of params.items) {
          const pRef = doc(f, 'stores', store.id, 'products', item.productId);
          const pSnap = await tx.get(pRef);
          if (pSnap.exists()) {
            const curQty = Number(pSnap.data().quantity) || 0;
            const nextQty = params.type === 'sale' ? Math.max(0, curQty - item.quantity) : curQty + item.quantity;
            tx.update(pRef, { quantity: nextQty, updatedAt: serverTimestamp() });
          }
        }
        if (params.customerId && due > 0 && params.type === 'sale') {
          tx.update(doc(f, 'stores', store.id, 'customers', params.customerId), {
            balanceDue: increment(due),
            updatedAt: serverTimestamp(),
          });
        }
        const saleRef = doc(collection(f, 'stores', store.id, 'sales'));
        tx.set(saleRef, {
          invoiceNumber: params.invoiceNumber,
          type: params.type,
          customerId: params.customerId,
          customerName: params.customerName || 'عميل نقدي',
          items: params.items,
          subtotal,
          discount: params.discount,
          total,
          paidAmount: paid,
          dueAmount: due,
          paymentMethod: params.paymentMethod,
          costTotal,
          profit,
          notes: params.notes.trim(),
          createdBy: user.uid,
          createdByName: profile?.displayName || user.displayName || 'مستخدم',
          createdAt: serverTimestamp(),
        });
      });
      showToast(params.type === 'sale' ? 'تم تسجيل فاتورة البيع بنجاح.' : 'تم تسجيل المرتجع بنجاح.');
    },
    [store, user, profile, showToast]
  );

  const recordPurchase = useCallback(
    async (params: {
      supplierId: string | null;
      supplierName: string;
      items: InvoiceItem[];
      paidAmount: number;
      invoiceNumber: string;
      notes: string;
    }) => {
      const { db: f } = requireDb();
      if (!store || !user) throw new Error('سجّل الدخول أولاً.');
      const total = params.items.reduce((s, i) => s + i.total, 0);
      const paid = Math.min(total, Math.max(0, params.paidAmount));
      const due = Math.max(0, total - paid);

      await runTransaction(f, async (tx) => {
        for (const item of params.items) {
          const pRef = doc(f, 'stores', store.id, 'products', item.productId);
          const pSnap = await tx.get(pRef);
          if (pSnap.exists()) {
            const curQty = Number(pSnap.data().quantity) || 0;
            tx.update(pRef, {
              quantity: curQty + item.quantity,
              costPrice: item.unitCost,
              updatedAt: serverTimestamp(),
            });
          }
        }
        if (params.supplierId && due > 0) {
          tx.update(doc(f, 'stores', store.id, 'suppliers', params.supplierId), {
            balanceOwed: increment(due),
            updatedAt: serverTimestamp(),
          });
        }
        const purchaseRef = doc(collection(f, 'stores', store.id, 'purchases'));
        tx.set(purchaseRef, {
          invoiceNumber: params.invoiceNumber,
          supplierId: params.supplierId,
          supplierName: params.supplierName || 'مورد مباشر',
          items: params.items,
          total,
          paidAmount: paid,
          dueAmount: due,
          notes: params.notes.trim(),
          createdBy: user.uid,
          createdByName: profile?.displayName || user.displayName || 'مستخدم',
          createdAt: serverTimestamp(),
        });
      });
      showToast('تم تسجيل فاتورة الشراء وتحديث المخزون.');
    },
    [store, user, profile, showToast]
  );

  const addTransaction = useCallback(
    async (params: {
      type: Transaction['type'];
      category: string;
      amount: number;
      description: string;
      paymentMethod: Exclude<PaymentMethod, 'credit'>;
      referenceId?: string | null;
    }) => {
      const { db: f } = requireDb();
      if (!store || !user) throw new Error('سجّل الدخول أولاً.');
      await addDoc(collection(f, 'stores', store.id, 'transactions'), {
        type: params.type,
        category: params.category.trim(),
        amount: params.amount,
        description: params.description.trim(),
        paymentMethod: params.paymentMethod,
        referenceId: params.referenceId ?? null,
        createdBy: user.uid,
        createdByName: profile?.displayName || user.displayName || 'مستخدم',
        createdAt: serverTimestamp(),
      });
      showToast('تم تسجيل الحركة المالية بنجاح.');
    },
    [store, user, profile, showToast]
  );

  const createInvite = useCallback(
    async (params: { email: string; displayName: string; role: Exclude<StaffRole, 'owner'>; permissions: PermissionMap }) => {
      const { db: f } = requireDb();
      if (!store || !user) throw new Error('سجّل الدخول أولاً.');
      const emailLower = params.email.trim().toLowerCase();
      await setDoc(doc(f, 'stores', store.id, 'invites', emailLower), {
        email: emailLower,
        displayName: params.displayName.trim(),
        role: params.role,
        permissions: params.permissions,
        status: 'pending',
        invitedBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('تم إنشاء دعوة الموظف بنجاح.');
    },
    [store, user, showToast]
  );

  const revokeInvite = useCallback(
    async (emailLower: string) => {
      const { db: f } = requireDb();
      if (!store) return;
      await deleteDoc(doc(f, 'stores', store.id, 'invites', emailLower));
      showToast('تم إلغاء الدعوة.');
    },
    [store, showToast]
  );

  const updateMemberAccess = useCallback(
    async (uid: string, role: StaffRole, permissions: PermissionMap, active: boolean) => {
      const { db: f } = requireDb();
      if (!store) return;
      await updateDoc(doc(f, 'stores', store.id, 'members', uid), {
        role,
        permissions,
        active,
        updatedAt: serverTimestamp(),
      });
      showToast('تم تحديث صلاحيات الموظف.');
    },
    [store, showToast]
  );

  const removeMember = useCallback(
    async (uid: string) => {
      const { db: f } = requireDb();
      if (!store) return;
      await deleteDoc(doc(f, 'stores', store.id, 'members', uid));
      showToast('تم إزالة الموظف من المتجر.');
    },
    [store, showToast]
  );

  const exportAndLogBackup = useCallback(
    async (label: string) => {
      if (!store || !user) throw new Error('سجّل الدخول أولاً.');
      const payload = {
        exportedAt: new Date().toISOString(),
        system: 'RASHID BUSINESS SYSTEM',
        store,
        products,
        customers,
        suppliers,
        sales,
        purchases,
        transactions,
        members,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rashid-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);

      if (db) {
        await addDoc(collection(db, 'stores', store.id, 'backups'), {
          label: label.trim() || `نسخة احتياطية ${new Date().toLocaleDateString('ar-LY')}`,
          counts: {
            products: products.length,
            customers: customers.length,
            suppliers: suppliers.length,
            sales: sales.length,
            purchases: purchases.length,
            transactions: transactions.length,
          },
          createdBy: user.uid,
          createdByName: profile?.displayName || user.displayName || 'مستخدم',
          createdAt: serverTimestamp(),
        });
      }
      showToast('تم تحميل النسخة الاحتياطية وتسجيلها بنجاح.');
    },
    [store, user, profile, products, customers, suppliers, sales, purchases, transactions, members, showToast]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      configured: isFirebaseConfigured,
      loadingAuth,
      user,
      profile,
      store,
      member,
      loadingStore,
      products,
      customers,
      suppliers,
      sales,
      purchases,
      transactions,
      members,
      invites,
      backups,
      authModalOpen,
      authModalMode,
      onboardingOpen,
      toast,
      showToast,
      openAuthModal,
      closeAuthModal,
      setAuthModalMode,
      openOnboarding,
      closeOnboarding,
      can,
      signInEmail,
      signUpEmail,
      signInGoogle,
      resetPassword,
      signOut,
      createStore,
      updateStoreSettings,
      refreshData,
      saveProduct,
      removeProduct,
      saveCustomer,
      removeCustomer,
      saveSupplier,
      removeSupplier,
      recordSale,
      recordPurchase,
      addTransaction,
      createInvite,
      revokeInvite,
      updateMemberAccess,
      removeMember,
      exportAndLogBackup,
    }),
    [
      loadingAuth,
      user,
      profile,
      store,
      member,
      loadingStore,
      products,
      customers,
      suppliers,
      sales,
      purchases,
      transactions,
      members,
      invites,
      backups,
      authModalOpen,
      authModalMode,
      onboardingOpen,
      toast,
      showToast,
      openAuthModal,
      closeAuthModal,
      openOnboarding,
      closeOnboarding,
      can,
      signInEmail,
      signUpEmail,
      signInGoogle,
      resetPassword,
      signOut,
      createStore,
      updateStoreSettings,
      refreshData,
      saveProduct,
      removeProduct,
      saveCustomer,
      removeCustomer,
      saveSupplier,
      removeSupplier,
      recordSale,
      recordPurchase,
      addTransaction,
      createInvite,
      revokeInvite,
      updateMemberAccess,
      removeMember,
      exportAndLogBackup,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
