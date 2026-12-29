import { Product, Sale, ReturnRecord, StockAdjustment } from '../types/jewelry';
import { INITIAL_SALES, INITIAL_RETURNS, INITIAL_ADJUSTMENTS } from '../data/initialData';
import { AGOSTO_ORDER_PRODUCTS } from '../data/agostoOrderData';

const STORAGE_KEYS = {
  PRODUCTS: 'sthefy_products_py_v5',
  SALES: 'sthefy_sales_py_v2',
  RETURNS: 'sthefy_returns_py_v2',
  ADJUSTMENTS: 'sthefy_adjustments_py_v2',
  SETTINGS: 'sthefy_settings_py_v2',
};

let storageUser: { uid: string; role: 'admin' | 'vendedor' } | null = null;

const scopedKey = (key: string) => (
  storageUser ? `${key}:${storageUser.uid}` : key
);

const hideProductFinancials = (products: Product[]) => products.map(({ costPrice, wholesalePrice, ...product }) => ({
  ...product,
  costPrice: 0,
  wholesalePrice: undefined
}));

const hideSaleFinancials = (sales: Sale[]) => sales.map(sale => ({
  ...sale,
  costTotal: 0,
  netProfit: 0,
  items: sale.items.map(({ unitCost, ...item }) => ({ ...item, unitCost: 0 }))
}));

export const setStorageUser = (uid: string, role: 'admin' | 'vendedor') => {
  storageUser = { uid, role };

  if (role !== 'admin') return;

  try {
    Object.values(STORAGE_KEYS).forEach(key => {
      const scoped = `${key}:${uid}`;
      if (!localStorage.getItem(scoped)) {
        const legacy = localStorage.getItem(key);
        if (legacy) localStorage.setItem(scoped, legacy);
      }
    });
  } catch (error) {
    console.error('Error preparing account-specific storage:', error);
  }
};

export interface StoreSettings {
  storeName: string;
  slogan: string;
  logoUrl?: string;
  address: string;
  phone: string;
  instagram: string;
  defaultMinStock: number;
  currencySymbol: string;
  taxRatePercent: number;
  ticketFooterMessage: string;
}

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'STHEFY Jewels',
  slogan: 'Joyas en Acero Quirúrgico 316L & Bijouterie Fina',
  logoUrl: '/assets/aistudio/J_e_w_e_l_s_joyas_6a287bcc.png',
  address: 'Asunción, Paraguay',
  phone: '+595 981 123 456',
  instagram: '@sthefy.joyasenacero',
  defaultMinStock: 3,
  currencySymbol: '₲',
  taxRatePercent: 0,
  ticketFooterMessage: '¡Gracias por elegir STHEFY Jewels! Piezas en acero quirúrgico 316L hipoalergénicas e inalterables. Cambios dentro de los 15 días con este comprobante.'
};

export const getStoredProducts = (): Product[] => {
  try {
    const key = scopedKey(STORAGE_KEYS.PRODUCTS);
    const raw = localStorage.getItem(key);
    if (!raw) {
      const defaults = storageUser?.role === 'vendedor'
        ? hideProductFinancials(AGOSTO_ORDER_PRODUCTS)
        : AGOSTO_ORDER_PRODUCTS;
      localStorage.setItem(key, JSON.stringify(defaults));
      return defaults;
    }
    const parsed: Product[] = JSON.parse(raw);
    // Sanitize any legacy stock image paths that were generated in previous turns
    const products = parsed.map(p => {
      if (p.imageUrl && p.imageUrl.startsWith('/src/assets/images/')) {
        return { ...p, imageUrl: '' };
      }
      return p;
    });
    return storageUser?.role === 'vendedor' ? hideProductFinancials(products) : products;
  } catch (e) {
    console.error('Error loading products from localStorage', e);
    return AGOSTO_ORDER_PRODUCTS;
  }
};

export const saveStoredProducts = (products: Product[]) => {
  try {
    const safeProducts = hideProductFinancials(products);
    localStorage.setItem(scopedKey(STORAGE_KEYS.PRODUCTS), JSON.stringify(safeProducts));
  } catch (e) {
    console.error('Error saving products', e);
  }
};

export const getStoredSales = (): Sale[] => {
  try {
    const key = scopedKey(STORAGE_KEYS.SALES);
    const raw = localStorage.getItem(key);
    if (!raw) {
      const defaults = storageUser?.role === 'vendedor'
        ? hideSaleFinancials(INITIAL_SALES)
        : INITIAL_SALES;
      localStorage.setItem(key, JSON.stringify(defaults));
      return defaults;
    }
    const sales: Sale[] = JSON.parse(raw);
    return storageUser?.role === 'vendedor' ? hideSaleFinancials(sales) : sales;
  } catch (e) {
    console.error('Error loading sales', e);
    return INITIAL_SALES;
  }
};

export const saveStoredSales = (sales: Sale[]) => {
  try {
    const safeSales = hideSaleFinancials(sales);
    localStorage.setItem(scopedKey(STORAGE_KEYS.SALES), JSON.stringify(safeSales));
  } catch (e) {
    console.error('Error saving sales', e);
  }
};

export const getStoredReturns = (): ReturnRecord[] => {
  try {
    const key = scopedKey(STORAGE_KEYS.RETURNS);
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(INITIAL_RETURNS));
      return INITIAL_RETURNS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Error loading returns', e);
    return INITIAL_RETURNS;
  }
};

export const saveStoredReturns = (returns: ReturnRecord[]) => {
  try {
    localStorage.setItem(scopedKey(STORAGE_KEYS.RETURNS), JSON.stringify(returns));
  } catch (e) {
    console.error('Error saving returns', e);
  }
};

export const getStoredAdjustments = (): StockAdjustment[] => {
  try {
    const key = scopedKey(STORAGE_KEYS.ADJUSTMENTS);
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(INITIAL_ADJUSTMENTS));
      return INITIAL_ADJUSTMENTS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Error loading adjustments', e);
    return INITIAL_ADJUSTMENTS;
  }
};

export const saveStoredAdjustments = (adjustments: StockAdjustment[]) => {
  try {
    localStorage.setItem(scopedKey(STORAGE_KEYS.ADJUSTMENTS), JSON.stringify(adjustments));
  } catch (e) {
    console.error('Error saving adjustments', e);
  }
};

const normalizeBrandName = (text: string): string =>
  text.replace(/\b(?:Sthefy|Stefy|THEFY) (?:Joyas en Acero|Joyas|Jewels)\b/gi, 'STHEFY Jewels');

export const getStoredSettings = (): StoreSettings => {
  try {
    const key = scopedKey(STORAGE_KEYS.SETTINGS);
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(DEFAULT_SETTINGS));
      return DEFAULT_SETTINGS;
    }
    const parsed = JSON.parse(raw);
    // Ensure Guaraníes symbol and Sthefy brand
    if (parsed.currencySymbol === '$' || !parsed.currencySymbol) {
      parsed.currencySymbol = '₲';
    }
    if (parsed.storeName?.includes('AUREA') || !parsed.storeName) {
      parsed.storeName = 'STHEFY Jewels';
    }
    // Corrige nombres anteriores de la marca que quedaron guardados en este navegador
    parsed.storeName = normalizeBrandName(parsed.storeName);
    if (typeof parsed.ticketFooterMessage === 'string') {
      parsed.ticketFooterMessage = normalizeBrandName(parsed.ticketFooterMessage);
    }
    if (!parsed.logoUrl) {
      parsed.logoUrl = '/assets/aistudio/J_e_w_e_l_s_joyas_6a287bcc.png';
    }
    delete parsed.adminPin;
    localStorage.setItem(key, JSON.stringify(parsed));
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch (e) {
    return DEFAULT_SETTINGS;
  }
};

export const saveStoredSettings = (settings: StoreSettings) => {
  try {
    localStorage.setItem(scopedKey(STORAGE_KEYS.SETTINGS), JSON.stringify(settings));
  } catch (e) {
    console.error('Error saving settings', e);
  }
};

export const resetAllDataToDemo = () => {
  localStorage.setItem(scopedKey(STORAGE_KEYS.PRODUCTS), JSON.stringify(AGOSTO_ORDER_PRODUCTS));
  localStorage.setItem(scopedKey(STORAGE_KEYS.SALES), JSON.stringify(INITIAL_SALES));
  localStorage.setItem(scopedKey(STORAGE_KEYS.RETURNS), JSON.stringify(INITIAL_RETURNS));
  localStorage.setItem(scopedKey(STORAGE_KEYS.ADJUSTMENTS), JSON.stringify(INITIAL_ADJUSTMENTS));
  localStorage.setItem(scopedKey(STORAGE_KEYS.SETTINGS), JSON.stringify(DEFAULT_SETTINGS));
};

export const exportSystemBackup = () => {
  const backup = {
    version: '2.0-guaranies',
    exportDate: new Date().toISOString(),
    products: getStoredProducts(),
    sales: getStoredSales(),
    returns: getStoredReturns(),
    adjustments: getStoredAdjustments(),
    settings: getStoredSettings(),
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `backup-sthefy-joyas-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

export const formatMoney = (amount: number, symbol = '₲'): string => {
  // Paraguayan Guaraní doesn't use decimals, formatted with dots e.g. ₲ 85.000
  const formatted = Math.round(amount).toLocaleString('es-PY');
  return `${symbol} ${formatted}`;
};

export const formatDate = (isoString: string): string => {
  if (!isoString) return '';
  const d = new Date(isoString);
  return d.toLocaleDateString('es-PY', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const formatDateOnly = (isoString: string): string => {
  if (!isoString) return '';
  const d = new Date(isoString);
  return d.toLocaleDateString('es-PY', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};
