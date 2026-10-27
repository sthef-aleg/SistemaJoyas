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
  adminPin: string; // PIN de 4 dígitos para proteger costos y reportes
}

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'Sthefy Joyas en Acero',
  slogan: 'Joyas en Acero Quirúrgico 316L & Bijouterie Fina',
  logoUrl: '/assets/aistudio/J_e_w_e_l_s_joyas_6a287bcc.png',
  address: 'Asunción, Paraguay',
  phone: '+595 981 123 456',
  instagram: '@sthefy.joyasenacero',
  defaultMinStock: 3,
  currencySymbol: '₲',
  taxRatePercent: 0,
  ticketFooterMessage: '¡Gracias por elegir Sthefy Joyas en Acero! Piezas en acero quirúrgico 316L hipoalergénicas e inalterables. Cambios dentro de los 15 días con este comprobante.',
  adminPin: '1234'
};

export const getStoredRole = (): 'admin' | 'vendedor' => {
  try {
    const raw = localStorage.getItem('sthefy_active_role_v1');
    return (raw === 'vendedor') ? 'vendedor' : 'admin';
  } catch (e) {
    return 'admin';
  }
};

export const saveStoredRole = (role: 'admin' | 'vendedor') => {
  try {
    localStorage.setItem('sthefy_active_role_v1', role);
  } catch (e) {
    console.error('Error saving role', e);
  }
};

export const getStoredProducts = (): Product[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(AGOSTO_ORDER_PRODUCTS));
      return AGOSTO_ORDER_PRODUCTS;
    }
    const parsed: Product[] = JSON.parse(raw);
    // Sanitize any legacy stock image paths that were generated in previous turns
    return parsed.map(p => {
      if (p.imageUrl && p.imageUrl.startsWith('/src/assets/images/')) {
        return { ...p, imageUrl: '' };
      }
      return p;
    });
  } catch (e) {
    console.error('Error loading products from localStorage', e);
    return AGOSTO_ORDER_PRODUCTS;
  }
};

export const saveStoredProducts = (products: Product[]) => {
  try {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  } catch (e) {
    console.error('Error saving products', e);
  }
};

export const getStoredSales = (): Sale[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SALES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(INITIAL_SALES));
      return INITIAL_SALES;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Error loading sales', e);
    return INITIAL_SALES;
  }
};

export const saveStoredSales = (sales: Sale[]) => {
  try {
    localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(sales));
  } catch (e) {
    console.error('Error saving sales', e);
  }
};

export const getStoredReturns = (): ReturnRecord[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.RETURNS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.RETURNS, JSON.stringify(INITIAL_RETURNS));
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
    localStorage.setItem(STORAGE_KEYS.RETURNS, JSON.stringify(returns));
  } catch (e) {
    console.error('Error saving returns', e);
  }
};

export const getStoredAdjustments = (): StockAdjustment[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ADJUSTMENTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.ADJUSTMENTS, JSON.stringify(INITIAL_ADJUSTMENTS));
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
    localStorage.setItem(STORAGE_KEYS.ADJUSTMENTS, JSON.stringify(adjustments));
  } catch (e) {
    console.error('Error saving adjustments', e);
  }
};

export const getStoredSettings = (): StoreSettings => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
      return DEFAULT_SETTINGS;
    }
    const parsed = JSON.parse(raw);
    // Ensure Guaraníes symbol and Sthefy brand
    if (parsed.currencySymbol === '$' || !parsed.currencySymbol) {
      parsed.currencySymbol = '₲';
    }
    if (parsed.storeName?.includes('AUREA') || !parsed.storeName) {
      parsed.storeName = 'Sthefy Joyas en Acero';
    }
    if (!parsed.logoUrl) {
      parsed.logoUrl = '/assets/aistudio/J_e_w_e_l_s_joyas_6a287bcc.png';
    }
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(parsed));
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch (e) {
    return DEFAULT_SETTINGS;
  }
};

export const saveStoredSettings = (settings: StoreSettings) => {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch (e) {
    console.error('Error saving settings', e);
  }
};

export const resetAllDataToDemo = () => {
  localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(AGOSTO_ORDER_PRODUCTS));
  localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(INITIAL_SALES));
  localStorage.setItem(STORAGE_KEYS.RETURNS, JSON.stringify(INITIAL_RETURNS));
  localStorage.setItem(STORAGE_KEYS.ADJUSTMENTS, JSON.stringify(INITIAL_ADJUSTMENTS));
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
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
