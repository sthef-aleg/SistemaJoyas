export type JewelryCategory = 
  | 'anillos'
  | 'collares'
  | 'aros'
  | 'pulseras'
  | 'pulseras_italianos'
  | 'tobilleras'
  | 'dijes'
  | 'charms_italianos'
  | 'sets'
  | 'relojes'
  | 'ninos'
  | 'accesorios';

export type UserRole = 'admin' | 'vendedor';

export type JewelryMaterial = 
  | 'acero_quirurgico_316l'
  | 'acero_dorado_pvd'
  | 'acero_rose_gold'
  | 'bijouterie_fina'
  | 'cristal_strass'
  | 'perlas_fantasia'
  | 'tela'
  | 'plastico'
  | 'metal'
  | 'aleacion'
  | 'resina'
  | 'materiales_mixtos';

export interface RingSizeStock {
  size: string; // ej: "15", "16", "17", "18", "19", "20", "22", "Ajustable"
  stock: number;
}

export interface ProductColorVariant {
  id: string;
  color: string;
  stock: number;
  sellingPrice: number;
  previousPrice?: number;     // Precio antes del descuento (0 = sin descuento)
  photos: string[];
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: JewelryCategory;
  material: JewelryMaterial;
  costPrice: number;          // Precio de costo de compra mayorista
  sellingPrice: number;       // Precio de venta minorista al público
  previousPrice?: number;     // Precio antes del descuento (0 = sin descuento)
  wholesalePrice?: number;    // Precio mayorista (reventa / docena)
  stock: number;              // Stock total
  minStockAlert: number;     // Umbral de stock mínimo (ej: 3)
  hasSizes: boolean;         // Si tiene talles (anillos)
  sizes?: RingSizeStock[];
  imageUrl?: string;
  imageUrls?: string[];
  colorVariants?: ProductColorVariant[];
  barcode?: string;
  description?: string;
  supplier?: string;
  waterproof?: boolean;      // Si es resistente al agua (acero quirúrgico)
  hypoallergenic?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SaleItem {
  productId: string;
  sku: string;
  productName: string;
  category: JewelryCategory;
  material: JewelryMaterial;
  unitCost: number;
  unitPrice: number;
  quantity: number;
  size?: string;
  colorVariantId?: string;
  color?: string;
  discountPercent?: number;
  subtotal: number;
}

export type PaymentMethod = 
  | 'efectivo'
  | 'transferencia'
  | 'tarjeta_debito'
  | 'tarjeta_credito'
  | 'mixto';

export interface PaymentDetails {
  cashAmount?: number;
  transferAmount?: number;
  cardAmount?: number;
  changeGiven?: number;
  transferReference?: string;
  cardInstallments?: number;
}

export interface Sale {
  id: string;
  ticketNumber: string;
  date: string; // ISO string
  items: SaleItem[];
  subtotal: number;
  discountTotal: number;
  total: number;
  costTotal: number;
  netProfit: number;
  paymentMethod: PaymentMethod;
  paymentDetails?: PaymentDetails;
  customerName?: string;
  customerPhone?: string;
  status: 'completada' | 'devolucion_parcial' | 'devuelta_total';
  priceTier?: 'minorista' | 'mayorista';
  notes?: string;
}

export type ReturnReason = 
  | 'cambio_talle'
  | 'falla_broche'
  | 'cambio_modelo'
  | 'disconformidad'
  | 'devolucion_dinero';

export type ReturnResolution = 
  | 'reingreso_stock'      // La joya vuelve al stock vendible
  | 'baja_defectuoso';     // Se aparta por rotura / garantía de fábrica

export interface ReturnRecord {
  id: string;
  returnNumber: string;
  date: string;
  saleId?: string;
  ticketNumber?: string;
  productId: string;
  productName: string;
  sku: string;
  size?: string;
  colorVariantId?: string;
  color?: string;
  quantity: number;
  refundAmount: number;
  reason: ReturnReason;
  resolution: ReturnResolution;
  notes?: string;
  customerName?: string;
  exchangedForProductId?: string;
  exchangedForColorVariantId?: string;
  exchangedForProductName?: string;
  differenceAmount?: number; // Diferencia cobrada (+) o devuelta (-)
}

export interface StockAdjustment {
  id: string;
  productId: string;
  colorVariantId?: string;
  color?: string;
  productName: string;
  sku: string;
  date: string;
  previousStock: number;
  newStock: number;
  difference: number;
  reason: 'recepcion_compra' | 'ajuste_inventario' | 'rotura_defectuoso' | 'devolucion' | 'otro';
  note?: string;
}

export const CATEGORY_LABELS: Record<JewelryCategory, string> = {
  anillos: 'Anillos',
  collares: 'Collares & Cadenas',
  aros: 'Aros & Argollas',
  pulseras: 'Pulseras & Dijes Italianos',
  pulseras_italianos: 'Pulseras Italian Charms',
  tobilleras: 'Tobilleras',
  dijes: 'Dijes & Medallas',
  charms_italianos: 'Charms Italianos',
  sets: 'Sets & Conjuntos',
  relojes: 'Relojes de Acero',
  ninos: 'Accesorios para Niños',
  accesorios: 'Accesorios & Packaging'
};

export const MATERIAL_LABELS: Record<JewelryMaterial, string> = {
  acero_quirurgico_316l: 'Acero Quirúrgico 316L',
  acero_dorado_pvd: 'Acero Dorado PVD',
  acero_rose_gold: 'Acero Rose Gold',
  bijouterie_fina: 'Bijouterie Fina Enchapada',
  cristal_strass: 'Bijou Cristal & Strass',
  perlas_fantasia: 'Perlas Cultivadas / Bijou',
  tela: 'Tela',
  plastico: 'Plástico',
  metal: 'Metal',
  aleacion: 'Aleación',
  resina: 'Resina',
  materiales_mixtos: 'Materiales mixtos'
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia / QR',
  tarjeta_debito: 'Tarjeta Débito',
  tarjeta_credito: 'Tarjeta Crédito',
  mixto: 'Pago Mixto'
};

export const REASON_LABELS: Record<ReturnReason, string> = {
  cambio_talle: 'Cambio de Talle',
  falla_broche: 'Falla de Fábrica / Broche',
  cambio_modelo: 'Cambio de Modelo / Regalo',
  disconformidad: 'Disconformidad Estética',
  devolucion_dinero: 'Cancelación / Devolución'
};
