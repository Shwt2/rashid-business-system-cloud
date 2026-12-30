export type StaffRole = 'owner' | 'manager' | 'cashier' | 'accountant' | 'inventory';

export interface PermissionMap {
  pos: boolean;
  products: boolean;
  purchases: boolean;
  customers: boolean;
  finance: boolean;
  reports: boolean;
  backup: boolean;
  staff: boolean;
  settings: boolean;
}

export const PERMISSION_KEYS: (keyof PermissionMap)[] = [
  'pos',
  'products',
  'purchases',
  'customers',
  'finance',
  'reports',
  'backup',
  'staff',
  'settings',
];

export const PERMISSION_LABELS: Record<keyof PermissionMap, string> = {
  pos: 'نقطة البيع والمبيعات',
  products: 'المنتجات والمخزون',
  purchases: 'المشتريات والموردون',
  customers: 'العملاء والمرتجعات',
  finance: 'الإدارة المالية',
  reports: 'التقارير والإحصائيات',
  backup: 'النسخ الاحتياطي',
  staff: 'إدارة الموظفين',
  settings: 'إعدادات المتجر',
};

export const ROLE_LABELS: Record<StaffRole, string> = {
  owner: 'مالك المتجر',
  manager: 'مدير المتجر',
  cashier: 'كاشير (مبيعات)',
  accountant: 'محاسب',
  inventory: 'مسؤول مخزون',
};

export const DEFAULT_ROLE_PERMISSIONS: Record<StaffRole, PermissionMap> = {
  owner: {
    pos: true,
    products: true,
    purchases: true,
    customers: true,
    finance: true,
    reports: true,
    backup: true,
    staff: true,
    settings: true,
  },
  manager: {
    pos: true,
    products: true,
    purchases: true,
    customers: true,
    finance: true,
    reports: true,
    backup: true,
    staff: true,
    settings: true,
  },
  cashier: {
    pos: true,
    products: false,
    purchases: false,
    customers: true,
    finance: false,
    reports: false,
    backup: false,
    staff: false,
    settings: false,
  },
  accountant: {
    pos: false,
    products: false,
    purchases: false,
    customers: true,
    finance: true,
    reports: true,
    backup: true,
    staff: false,
    settings: false,
  },
  inventory: {
    pos: false,
    products: true,
    purchases: true,
    customers: false,
    finance: false,
    reports: false,
    backup: false,
    staff: false,
    settings: false,
  },
};

export interface CurrencyOption {
  code: string;
  label: string;
  symbol: string;
}

export const CURRENCIES: CurrencyOption[] = [
  { code: 'LYD', label: 'دينار ليبي', symbol: 'د.ل' },
  { code: 'USD', label: 'دولار أمريكي', symbol: '$' },
  { code: 'EUR', label: 'يورو', symbol: '€' },
  { code: 'EGP', label: 'جنيه مصري', symbol: 'ج.م' },
  { code: 'TND', label: 'دينار تونسي', symbol: 'د.ت' },
  { code: 'SAR', label: 'ريال سعودي', symbol: 'ر.س' },
  { code: 'AED', label: 'درهم إماراتي', symbol: 'د.إ' },
];

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  activeStoreId: string | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Store {
  id: string;
  name: string;
  category: string;
  currency: string;
  currencyLabel: string;
  phone: string;
  address: string;
  invoiceFooter: string;
  lowStockThreshold: number;
  taxEnabled: boolean;
  taxRate: number;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Member {
  uid: string;
  email: string;
  displayName: string;
  role: StaffRole;
  active: boolean;
  permissions: PermissionMap;
  invitedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Invite {
  id: string;
  email: string;
  displayName: string;
  role: Exclude<StaffRole, 'owner'>;
  permissions: PermissionMap;
  status: 'pending' | 'accepted' | 'revoked';
  invitedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  category: string;
  costPrice: number;
  salePrice: number;
  quantity: number;
  minStock: number;
  unit: string;
  notes: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  balanceDue: number;
  notes: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  company: string;
  balanceOwed: number;
  notes: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InvoiceItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
  total: number;
}

export type PaymentMethod = 'cash' | 'card' | 'transfer' | 'credit';

export interface Sale {
  id: string;
  invoiceNumber: string;
  type: 'sale' | 'return';
  customerId: string | null;
  customerName: string;
  items: InvoiceItem[];
  subtotal: number;
  discount: number;
  total: number;
  paidAmount: number;
  dueAmount: number;
  paymentMethod: PaymentMethod;
  costTotal: number;
  profit: number;
  notes: string;
  createdBy: string;
  createdByName: string;
  createdAt?: unknown;
}

export interface Purchase {
  id: string;
  invoiceNumber: string;
  supplierId: string | null;
  supplierName: string;
  items: InvoiceItem[];
  total: number;
  paidAmount: number;
  dueAmount: number;
  notes: string;
  createdBy: string;
  createdByName: string;
  createdAt?: unknown;
}

export interface Transaction {
  id: string;
  type: 'expense' | 'income' | 'customer_payment' | 'supplier_payment';
  category: string;
  amount: number;
  description: string;
  paymentMethod: Exclude<PaymentMethod, 'credit'>;
  referenceId: string | null;
  createdBy: string;
  createdByName: string;
  createdAt?: unknown;
}

export interface BackupRecord {
  id: string;
  label: string;
  counts: Record<string, number>;
  createdBy: string;
  createdByName: string;
  createdAt?: unknown;
}

export type PeriodKey = 'today' | 'month' | 'year';

export type ModuleSlug =
  | 'pos'
  | 'products'
  | 'purchases'
  | 'customers'
  | 'finance'
  | 'reports'
  | 'backup';
