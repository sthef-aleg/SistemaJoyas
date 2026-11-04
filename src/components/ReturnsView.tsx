import React, { useState } from 'react';
import { 
  RotateCcw, Plus, Search, CheckCircle2, AlertOctagon, 
  ArrowRightLeft, FileText, Check, X, ShieldAlert, Sparkles 
} from 'lucide-react';
import { 
  Product, Sale, ReturnRecord, ReturnReason, ReturnResolution, 
  REASON_LABELS, CATEGORY_LABELS, UserRole
} from '../types/jewelry';
import { formatMoney, formatDate, StoreSettings } from '../utils/storage';

interface ReturnsViewProps {
  products: Product[];
  sales: Sale[];
  returns: ReturnRecord[];
  onRegisterReturn: (
    newReturn: ReturnRecord, 
    updatedProducts: Product[],
    updatedSales: Sale[]
  ) => Promise<void>;
  settings: StoreSettings;
  userRole: UserRole;
}

export const ReturnsView: React.FC<ReturnsViewProps> = ({
  products,
  sales,
  returns,
  onRegisterReturn,
  settings,
  userRole
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');

  // Form State for new return
  const [selectedSaleId, setSelectedSaleId] = useState<string>('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [selectedColorVariantId, setSelectedColorVariantId] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [reason, setReason] = useState<ReturnReason>('cambio_talle');
  const [resolution, setResolution] = useState<ReturnResolution>('reingreso_stock');
  const [isExchange, setIsExchange] = useState<boolean>(true);
  const [exchangedProductId, setExchangedProductId] = useState<string>('');
  const [exchangedColorVariantId, setExchangedColorVariantId] = useState<string>('');
  const [refundAmount, setRefundAmount] = useState<number>(0);
  const [differenceAmount, setDifferenceAmount] = useState<number>(0);
  const [customerName, setCustomerName] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  // Filter returns
  const filteredReturns = returns.filter(r => 
    r.productName.toLowerCase().includes(searchFilter.toLowerCase()) ||
    r.sku.toLowerCase().includes(searchFilter.toLowerCase()) ||
    r.returnNumber.toLowerCase().includes(searchFilter.toLowerCase()) ||
    (r.customerName && r.customerName.toLowerCase().includes(searchFilter.toLowerCase()))
  );
  const selectedSale = sales.find(sale => sale.id === selectedSaleId);
  const returnableProducts = selectedSale
    ? products.filter(product => selectedSale.items.some(item => item.productId === product.id))
    : products;

  // When a sale is selected in the modal
  const returnableItems = returnableProducts.flatMap(product => {
    const soldItems = selectedSale?.items.filter(item => item.productId === product.id) || [];
    if (product.colorVariants?.length) {
      return product.colorVariants
        .filter(variant => !selectedSale || soldItems.some(item => item.colorVariantId === variant.id))
        .map(variant => ({
          product,
          variantId: variant.id,
          key: `${product.id}|${variant.id}`,
          label: `${product.sku} - ${product.name} · ${variant.color} (${formatMoney(variant.sellingPrice, settings.currencySymbol)})`
        }));
    }

    if (selectedSale && !soldItems.some(item => !item.colorVariantId)) {
      return [];
    }

    return [{
      product,
      variantId: '',
      key: `${product.id}|`,
      label: `${product.sku} - ${product.name} (${formatMoney(product.sellingPrice, settings.currencySymbol)})`
    }];
  });

  const handleSelectSale = (saleId: string) => {
    setSelectedSaleId(saleId);
    const sale = sales.find(s => s.id === saleId);
    if (sale && sale.items.length > 0) {
      const firstItem = sale.items[0];
      setSelectedProductId(firstItem.productId);
      setSelectedColorVariantId(firstItem.colorVariantId || '');
      setSelectedSize(firstItem.size || '');
      setRefundAmount(firstItem.unitPrice);
      setCustomerName(sale.customerName || '');
    }
  };

  // When return product changes
  const handleSelectProduct = (productId: string, colorVariantId = '') => {
    setSelectedProductId(productId);
    setSelectedColorVariantId(colorVariantId);
    const prod = products.find(p => p.id === productId);
    if (prod) {
      setRefundAmount(prod.colorVariants?.find(variant => variant.id === colorVariantId)?.sellingPrice ?? prod.sellingPrice);
      if (prod.hasSizes && prod.sizes && prod.sizes.length > 0) {
        setSelectedSize(prod.sizes[0].size);
      } else {
        setSelectedSize('');
      }
    }
  };

  // Calculate exchange difference
  const handleExchangeProductSelect = (newProdId: string, colorVariantId = '') => {
    setExchangedProductId(newProdId);
    setExchangedColorVariantId(colorVariantId);
    const currentProd = products.find(p => p.id === selectedProductId);
    const newProd = products.find(p => p.id === newProdId);

    if (currentProd && newProd) {
      const currentPrice = currentProd.colorVariants?.find(variant => variant.id === selectedColorVariantId)?.sellingPrice
        ?? currentProd.sellingPrice;
      const newPrice = newProd.colorVariants?.find(variant => variant.id === colorVariantId)?.sellingPrice
        ?? newProd.sellingPrice;
      const diff = newPrice - currentPrice;
      setDifferenceAmount(diff);
      if (diff > 0) {
        setRefundAmount(0);
      } else {
        setRefundAmount(Math.abs(diff));
      }
    }
  };

  const handleOpenModal = () => {
    setIsModalOpen(true);
    setSelectedSaleId('');
    if (products.length > 0) {
      setSelectedProductId(products[0].id);
      setSelectedColorVariantId(products[0].colorVariants?.[0]?.id || '');
      setRefundAmount(products[0].sellingPrice);
    }
    setQuantity(1);
    setReason('cambio_talle');
    setResolution('reingreso_stock');
    setIsExchange(true);
    setExchangedProductId('');
    setExchangedColorVariantId('');
    setDifferenceAmount(0);
    setCustomerName('');
    setNotes('');
    setFormError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (userRole === 'vendedor' && !selectedSaleId) {
      setFormError('Selecciona la venta original para registrar la devolución.');
      return;
    }
    if (!selectedProductId) {
      setFormError('Por favor selecciona la joya que se devuelve.');
      return;
    }

    const returnedProd = products.find(p => p.id === selectedProductId);
    if (!returnedProd) return;

    const exchangeProd = isExchange && exchangedProductId 
      ? products.find(p => p.id === exchangedProductId) 
      : null;
    const returnedColorVariant = returnedProd.colorVariants?.find(variant => variant.id === selectedColorVariantId);
    const exchangedColorVariant = exchangeProd?.colorVariants?.find(variant => variant.id === exchangedColorVariantId);

    const returnNumber = `DEV-${Math.floor(1000 + Math.random() * 9000)}`;

    const newReturnRecord: ReturnRecord = {
      id: `ret-${Date.now()}`,
      returnNumber,
      date: new Date().toISOString(),
      saleId: selectedSaleId || undefined,
      ticketNumber: selectedSaleId ? sales.find(s => s.id === selectedSaleId)?.ticketNumber : undefined,
      productId: returnedProd.id,
      productName: returnedProd.name,
      sku: returnedProd.sku,
      size: selectedSize || undefined,
      colorVariantId: returnedColorVariant?.id,
      color: returnedColorVariant?.color,
      quantity,
      refundAmount: isExchange ? (differenceAmount < 0 ? Math.abs(differenceAmount) : 0) : refundAmount,
      reason,
      resolution,
      notes: notes.trim() || undefined,
      customerName: customerName.trim() || undefined,
      exchangedForProductId: exchangeProd ? exchangeProd.id : undefined,
      exchangedForColorVariantId: exchangedColorVariant?.id,
      exchangedForProductName: exchangeProd ? exchangeProd.name : undefined,
      differenceAmount: isExchange ? differenceAmount : -refundAmount
    };

    // Calculate updated products stock:
    // 1. If resolution is 'reingreso_stock', add back `quantity` to returnedProd.
    // 2. If isExchange and exchangeProd, decrement 1 from exchangeProd stock.
    const updatedProducts = products.map(prod => {
      let stockDelta = 0;
      let newSizes = prod.sizes;
      let newColorVariants = prod.colorVariants;

      // Returning item
      if (prod.id === returnedProd.id && resolution === 'reingreso_stock') {
        stockDelta += quantity;
        if (prod.hasSizes && prod.sizes && selectedSize) {
          newSizes = prod.sizes.map(s => 
            s.size === selectedSize ? { ...s, stock: s.stock + quantity } : s
          );
        }
        if (returnedColorVariant && prod.colorVariants) {
          newColorVariants = prod.colorVariants.map(variant =>
            variant.id === returnedColorVariant.id
              ? { ...variant, stock: variant.stock + quantity }
              : variant
          );
        }
      }

      // Exchanged item leaving
      if (exchangeProd && prod.id === exchangeProd.id) {
        stockDelta -= 1;
        if (prod.hasSizes && prod.sizes) {
          newSizes = prod.sizes.map((s, idx) => 
            idx === 0 && s.stock > 0 ? { ...s, stock: s.stock - 1 } : s
          );
        }
        if (exchangedColorVariant && newColorVariants) {
          newColorVariants = newColorVariants.map(variant =>
            variant.id === exchangedColorVariant.id
              ? { ...variant, stock: Math.max(0, variant.stock - 1) }
              : variant
          );
        }
      }

      if (stockDelta !== 0 || newSizes !== prod.sizes || newColorVariants !== prod.colorVariants) {
        return {
          ...prod,
          stock: Math.max(0, prod.stock + stockDelta),
          sizes: newSizes,
          colorVariants: newColorVariants,
          updatedAt: new Date().toISOString()
        };
      }

      return prod;
    });

    // Mark sale as returned if linked
    const updatedSales = sales.map(s => {
      if (s.id === selectedSaleId) {
        return {
          ...s,
          status: 'devolucion_parcial' as const
        };
      }
      return s;
    });

    try {
      await onRegisterReturn(newReturnRecord, updatedProducts, updatedSales);
      setIsModalOpen(false);
    } catch (error) {
      console.error('Return submission failed:', error);
      setFormError('No se pudo registrar la devolución. Revisa la venta y el stock antes de intentarlo nuevamente.');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Page Title & Main Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
            Devoluciones & Cambios de Talle
          </h1>
          <div className="flex items-center gap-2 text-xs text-stone-500 mt-1">
            <span>{returns.length} gestiones registradas</span>
            <span aria-hidden="true">·</span>
            <span>Garantías de fábrica, cambios de medida y reingreso automático al stock</span>
          </div>
        </div>

        <button
          onClick={handleOpenModal}
          className="px-4 py-2.5 text-xs font-semibold tracking-wide uppercase bg-stone-900 text-amber-100 hover:bg-stone-800 rounded-lg transition-colors shadow-sm flex items-center gap-2 whitespace-nowrap self-start sm:self-auto"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Registrar Devolución / Cambio</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-stone-200">
          <div className="flex items-center justify-between text-stone-500 text-xs mb-1">
            <span>Total Devoluciones / Cambios</span>
            <RotateCcw className="w-4 h-4 text-stone-400" />
          </div>
          <p className="font-mono text-2xl font-bold text-stone-900 tabular-nums">
            {returns.length}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">
            {returns.filter(r => r.reason === 'cambio_talle').length} cambios por talle o modelo
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200">
          <div className="flex items-center justify-between text-stone-500 text-xs mb-1">
            <span>Reintegradas al Stock Vendible</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-mono text-2xl font-bold text-emerald-800 tabular-nums">
            {returns.filter(r => r.resolution === 'reingreso_stock').length} piezas
          </p>
          <p className="text-[11px] text-stone-500 mt-1">
            Piezas en perfecto estado vueltas a inventario
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200">
          <div className="flex items-center justify-between text-stone-500 text-xs mb-1">
            <span>Bajas por Defectos / Garantía</span>
            <ShieldAlert className="w-4 h-4 text-rose-600" />
          </div>
          <p className="font-mono text-2xl font-bold text-rose-800 tabular-nums">
            {returns.filter(r => r.resolution === 'baja_defectuoso').length} piezas
          </p>
          <p className="text-[11px] text-stone-500 mt-1">
            Para reclamo y reposición al proveedor
          </p>
        </div>
      </div>

      {/* Search and Table */}
      <div className="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden space-y-3 p-4">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-stone-400" />
          <input
            type="text"
            value={searchFilter}
            onChange={e => setSearchFilter(e.target.value)}
            placeholder="Buscar por Nro de Devolución, SKU, joya o cliente..."
            className="w-full pl-9 pr-4 py-2 border border-stone-200 rounded-lg text-xs outline-none focus:border-amber-600"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-200 text-stone-600 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-3">Nro / Fecha</th>
                <th className="py-3 px-3">Joya Devuelta</th>
                <th className="py-3 px-3">Motivo</th>
                <th className="py-3 px-3">Destino de Stock</th>
                <th className="py-3 px-3">Resolución / Cambio</th>
                <th className="py-3 px-3 text-right">Diferencia / Reembolso</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-stone-800">
              {filteredReturns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-stone-400">
                    <RotateCcw className="w-8 h-8 mx-auto text-stone-300 mb-2" />
                    <p className="text-xs font-medium text-stone-500">No hay devoluciones registradas</p>
                  </td>
                </tr>
              ) : (
                filteredReturns.map(ret => (
                  <tr key={ret.id} className="hover:bg-stone-50/60 transition-colors">
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="font-mono font-bold text-stone-900 block">{ret.returnNumber}</span>
                      <span className="text-[11px] text-stone-500">{formatDate(ret.date)}</span>
                      {ret.ticketNumber && (
                        <span className="text-[10px] text-amber-700 font-mono block">Ticket: {ret.ticketNumber}</span>
                      )}
                    </td>

                    <td className="py-3 px-3">
                      <span className="font-semibold text-stone-900 block">{ret.productName}</span>
                      <div className="flex items-center gap-1.5 text-[11px] text-stone-500">
                        <span className="font-mono">{ret.sku}</span>
                        {ret.size && <span>· Talle {ret.size}</span>}
                        {ret.color && <span>· Color {ret.color}</span>}
                        <span>· {ret.quantity} u.</span>
                      </div>
                      {ret.customerName && (
                        <span className="text-[10px] text-stone-500 block">Cliente: {ret.customerName}</span>
                      )}
                    </td>

                    <td className="py-3 px-3">
                      <span className="font-medium text-stone-800 block">
                        {REASON_LABELS[ret.reason]}
                      </span>
                      {ret.notes && (
                        <p className="text-[11px] text-stone-500 italic max-w-xs line-clamp-1">
                          "{ret.notes}"
                        </p>
                      )}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      {ret.resolution === 'reingreso_stock' ? (
                        <span className="text-[11px] font-medium text-emerald-800 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Reingresó al Stock (+{ret.quantity})</span>
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-rose-800 flex items-center gap-1">
                          <AlertOctagon className="w-3.5 h-3.5 text-rose-600" />
                          <span>Baja por Falla / Defecto</span>
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3">
                      {ret.exchangedForProductName ? (
                        <div className="text-xs">
                          <span className="text-stone-500 text-[10px] block">Cambio por:</span>
                          <span className="font-medium text-stone-900">{ret.exchangedForProductName}</span>
                        </div>
                      ) : (
                        <span className="text-stone-500 text-xs">Reembolso / Nota de Crédito</span>
                      )}
                    </td>

                    <td className="py-3 px-3 text-right whitespace-nowrap font-mono tabular-nums">
                      {ret.differenceAmount && ret.differenceAmount > 0 ? (
                        <span className="text-emerald-700 font-semibold block">
                          +Cobrado {formatMoney(ret.differenceAmount, settings.currencySymbol)}
                        </span>
                      ) : ret.differenceAmount && ret.differenceAmount < 0 ? (
                        <span className="text-rose-700 font-semibold block">
                          -Devuelto {formatMoney(Math.abs(ret.differenceAmount), settings.currencySymbol)}
                        </span>
                      ) : (
                        <span className="text-stone-500 font-medium block">
                          Sin diferencia ({settings.currencySymbol} 0)
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Registrar Devolución / Cambio */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full my-6 border border-stone-200 overflow-hidden">
            
            <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-stone-50/60">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-amber-700" />
                <h3 className="font-display font-bold text-stone-900 text-base">
                  Registrar Devolución o Cambio
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-stone-400 hover:text-stone-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              {formError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs">
                  {formError}
                </div>
              )}

              {/* Step 1: Optional Link to Existing Sale */}
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Venta Previa Asociada {userRole === 'admin' ? '(Opcional)' : '(Obligatoria)'}:
                </label>
                <select
                  value={selectedSaleId}
                  onChange={e => handleSelectSale(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white outline-none"
                >
                  <option value="">(Devolución sin comprobante registrado)</option>
                  {userRole === 'admin' && <option value="">(Devolución sin comprobante registrado)</option>}
                  {sales.map(s => (
                    <option key={s.id} value={s.id}>
                      Ticket {s.ticketNumber} · {formatDate(s.date)} · {s.customerName || 'Cliente'} ({formatMoney(s.total, settings.currencySymbol)})
                    </option>
                  ))}
                </select>
              </div>

              {/* Step 2: Product Being Returned */}
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Joya que el Cliente Devuelve:
                </label>
                <select
                  value={`${selectedProductId}|${selectedColorVariantId}`}
                  onChange={e => {
                    const [productId, colorVariantId = ''] = e.target.value.split('|');
                    handleSelectProduct(productId, colorVariantId);
                  }}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white outline-none"
                  required
                >
                  {returnableItems.map(item => (
                    <option key={item.key} value={item.key}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Quantity and Size */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Cantidad:</label>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={e => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg font-mono outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Talle Devuelto (Si aplica):</label>
                  <input
                    type="text"
                    placeholder="Ej: 16"
                    value={selectedSize}
                    onChange={e => setSelectedSize(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg outline-none"
                  />
                </div>
              </div>

              {/* Reason */}
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Motivo del Cambio o Devolución:</label>
                <select
                  value={reason}
                  onChange={e => setReason(e.target.value as ReturnReason)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white outline-none"
                >
                  <option value="cambio_talle">Cambio de Talle (Anillo / Medida de Pulsera)</option>
                  <option value="falla_broche">Falla de Fábrica / Broche / Reclamo de Garantía</option>
                  <option value="cambio_modelo">Cambio por Otro Modelo / Regalo</option>
                  <option value="disconformidad">Disconformidad Estética</option>
                  <option value="devolucion_dinero">Cancelación y Devolución del Dinero</option>
                </select>
              </div>

              {/* Stock Resolution */}
              <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg space-y-2">
                <span className="block font-semibold text-stone-800">
                  ¿Qué hacemos con la joya recibida?
                </span>
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="resolution"
                      checked={resolution === 'reingreso_stock'}
                      onChange={() => setResolution('reingreso_stock')}
                      className="text-amber-600 focus:ring-amber-500"
                    />
                    <span>
                      <strong>Reingresar a Stock Vendible:</strong> la joya está en perfecto estado y vuelve a la venta (+{quantity} al stock).
                    </span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="resolution"
                      checked={resolution === 'baja_defectuoso'}
                      onChange={() => setResolution('baja_defectuoso')}
                      className="text-amber-600 focus:ring-amber-500"
                    />
                    <span>
                      <strong>Dar de Baja por Falla:</strong> pieza rota / defectuosa. NO vuelve a la venta (queda separada para garantía del proveedor).
                    </span>
                  </label>
                </div>
              </div>

              {/* Exchange or Refund */}
              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-stone-800">
                  <input
                    type="checkbox"
                    checked={isExchange}
                    onChange={e => setIsExchange(e.target.checked)}
                    className="rounded text-amber-600 focus:ring-amber-500"
                  />
                  <span>¿El cliente se lleva otra joya a cambio en este momento?</span>
                </label>

                {isExchange ? (
                  <div className="p-3 bg-amber-50/50 border border-amber-200/80 rounded-lg space-y-2">
                    <label className="block text-stone-700 font-medium">Joya que se entrega en cambio:</label>
                    <select
                      value={`${exchangedProductId}|${exchangedColorVariantId}`}
                      onChange={e => {
                        const [productId, colorVariantId = ''] = e.target.value.split('|');
                        handleExchangeProductSelect(productId, colorVariantId);
                      }}
                      className="w-full px-2.5 py-1.5 border border-stone-300 rounded bg-white outline-none"
                    >
                      <option value="">(Seleccionar joya de reemplazo)</option>
                      {products.flatMap(product => product.colorVariants?.length
                        ? product.colorVariants.map(variant => (
                          <option key={`${product.id}|${variant.id}`} value={`${product.id}|${variant.id}`} disabled={variant.stock <= 0}>
                            {product.sku} - {product.name} · {variant.color} ({formatMoney(variant.sellingPrice, settings.currencySymbol)}) {variant.stock <= 0 ? '· AGOTADO' : ''}
                          </option>
                        ))
                        : (
                          <option key={product.id} value={`${product.id}|`} disabled={product.stock <= 0}>
                            {product.sku} - {product.name} ({formatMoney(product.sellingPrice, settings.currencySymbol)}) {product.stock <= 0 ? '· AGOTADO' : ''}
                          </option>
                        ))}
                    </select>

                    <div className="flex items-center justify-between pt-1 font-semibold text-xs">
                      <span>Diferencia económica:</span>
                      <span className={`font-mono tabular-nums ${differenceAmount > 0 ? 'text-emerald-700' : differenceAmount < 0 ? 'text-rose-700' : 'text-stone-800'}`}>
                        {differenceAmount > 0
                          ? `Cliente debe abonar: +${formatMoney(differenceAmount, settings.currencySymbol)}`
                          : differenceAmount < 0
                            ? `A favor del cliente: ${formatMoney(Math.abs(differenceAmount), settings.currencySymbol)}`
                            : `Mismo valor (${settings.currencySymbol} 0 de diferencia)`}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg space-y-1">
                    <label className="block text-stone-700 font-medium">Monto a Reembolsar al Cliente ({settings.currencySymbol}):</label>
                    <input
                      type="number"
                      value={refundAmount}
                      onChange={e => setRefundAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                      className="w-full px-2.5 py-1.5 border border-stone-300 rounded font-mono outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Customer and Notes */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Nombre del Cliente:</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={e => setCustomerName(e.target.value)}
                    placeholder="Ej: Sofia Gómez"
                    className="w-full px-2.5 py-1.5 border border-stone-300 rounded outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Observaciones / Motivo:</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="Ej: Le quedó chico talle 16, cambió por 17"
                    className="w-full px-2.5 py-1.5 border border-stone-300 rounded outline-none"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-stone-600 hover:text-stone-900"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 font-semibold bg-stone-900 text-amber-100 hover:bg-stone-800 rounded-lg flex items-center gap-1.5 shadow-sm"
                >
                  <Check className="w-4 h-4" />
                  <span>Confirmar Devolución & Actualizar Stock</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
