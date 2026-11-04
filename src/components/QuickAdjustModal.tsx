import React, { useEffect, useState } from 'react';
import { X, Check, ArrowUpRight, ArrowDownRight, Package } from 'lucide-react';
import { Product, StockAdjustment } from '../types/jewelry';

interface QuickAdjustModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  onConfirmAdjust: (updatedProduct: Product, adjustment: StockAdjustment) => void;
}

export const QuickAdjustModal: React.FC<QuickAdjustModalProps> = ({
  isOpen,
  onClose,
  product,
  onConfirmAdjust
}) => {
  const [adjustType, setAdjustType] = useState<'add' | 'subtract' | 'set'>('add');
  const [quantity, setQuantity] = useState<number>(5);
  const [reason, setReason] = useState<StockAdjustment['reason']>('recepcion_compra');
  const [note, setNote] = useState('');
  const [selectedColorVariantId, setSelectedColorVariantId] = useState('');

  useEffect(() => {
    setSelectedColorVariantId(product?.colorVariants?.[0]?.id || '');
  }, [product?.id]);

  if (!isOpen || !product) return null;

  const selectedColorVariant = product.colorVariants?.find(variant => variant.id === selectedColorVariantId);
  const currentStock = selectedColorVariant?.stock ?? product.stock;
  let newStock = currentStock;

  if (adjustType === 'add') {
    newStock = currentStock + (Number(quantity) || 0);
  } else if (adjustType === 'subtract') {
    newStock = Math.max(0, currentStock - (Number(quantity) || 0));
  } else {
    newStock = Math.max(0, Number(quantity) || 0);
  }

  const difference = newStock - currentStock;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const adjustmentRecord: StockAdjustment = {
      id: `adj-${Date.now()}`,
      productId: product.id,
      colorVariantId: selectedColorVariant?.id,
      color: selectedColorVariant?.color,
      productName: product.name,
      sku: product.sku,
      date: new Date().toISOString(),
      previousStock: currentStock,
      newStock: newStock,
      difference: difference,
      reason: reason,
      note: note.trim()
    };

    const updatedColorVariants = selectedColorVariant
      ? product.colorVariants?.map(variant => variant.id === selectedColorVariant.id
        ? { ...variant, stock: newStock }
        : variant)
      : product.colorVariants;
    const updatedProduct: Product = {
      ...product,
      stock: selectedColorVariant && updatedColorVariants
        ? updatedColorVariants.reduce((total, variant) => total + variant.stock, 0)
        : newStock,
      colorVariants: updatedColorVariants,
      updatedAt: new Date().toISOString()
    };

    onConfirmAdjust(updatedProduct, adjustmentRecord);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white text-stone-900 rounded-xl shadow-2xl max-w-md w-full border border-stone-200 overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-stone-100 bg-stone-50/60">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-amber-700" />
            <h3 className="font-semibold text-stone-900 text-sm">
              Ajuste Rápido de Stock
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-stone-700 p-1 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-sm">
          <div>
            <span className="text-[11px] font-mono text-stone-500 uppercase">{product.sku}</span>
            <p className="font-medium text-stone-900 text-sm">{product.name}</p>
            {product.colorVariants && product.colorVariants.length > 0 && (
              <label className="block mt-2 text-xs font-medium text-stone-700">
                Color que se ajusta
                <select
                  value={selectedColorVariantId}
                  onChange={event => setSelectedColorVariantId(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2"
                >
                  {product.colorVariants.map(variant => (
                    <option key={variant.id} value={variant.id}>{variant.color} · {variant.stock} u.</option>
                  ))}
                </select>
              </label>
            )}
            <p className="text-xs text-stone-500 mt-0.5">
              Stock actual{selectedColorVariant ? ` (${selectedColorVariant.color})` : ''}: <strong className="font-mono text-stone-800">{currentStock} u.</strong>
            </p>
          </div>

          {/* Operation selector */}
          <div className="grid grid-cols-3 gap-1 bg-stone-100 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => { setAdjustType('add'); setReason('recepcion_compra'); }}
              className={`py-1.5 text-xs font-semibold rounded-md flex items-center justify-center gap-1 transition-colors ${
                adjustType === 'add' ? 'bg-white text-emerald-800 shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
              <span>Ingreso (+)</span>
            </button>
            <button
              type="button"
              onClick={() => { setAdjustType('subtract'); setReason('rotura_defectuoso'); }}
              className={`py-1.5 text-xs font-semibold rounded-md flex items-center justify-center gap-1 transition-colors ${
                adjustType === 'subtract' ? 'bg-white text-rose-800 shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <ArrowDownRight className="w-3.5 h-3.5 text-rose-600" />
              <span>Egreso (-)</span>
            </button>
            <button
              type="button"
              onClick={() => { setAdjustType('set'); setReason('ajuste_inventario'); }}
              className={`py-1.5 text-xs font-semibold rounded-md flex items-center justify-center gap-1 transition-colors ${
                adjustType === 'set' ? 'bg-white text-amber-800 shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <span>Fijar Total</span>
            </button>
          </div>

          {/* Quantity */}
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              {adjustType === 'set' ? 'Nuevo Stock Total Exacto' : 'Cantidad a Modificar'}
            </label>
            <input
              type="number"
              min="0"
              value={quantity}
              onChange={e => setQuantity(Math.max(0, parseInt(e.target.value) || 0))}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg font-mono text-sm font-semibold focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none"
              required
            />
          </div>

          {/* Reason */}
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">Motivo del Ajuste</label>
            <select
              value={reason}
              onChange={e => setReason(e.target.value as StockAdjustment['reason'])}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none"
            >
              <option value="recepcion_compra">Recepción de Mercadería / Pedido Proveedor</option>
              <option value="ajuste_inventario">Conteo Físico / Corrección de Inventario</option>
              <option value="rotura_defectuoso">Rotura / Joya Defectuosa / Garantía</option>
              <option value="devolucion">Devolución de Cliente</option>
              <option value="otro">Otro Motivo</option>
            </select>
          </div>

          {/* Optional note */}
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">Nota o Referencia (Opcional)</label>
            <input
              type="text"
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="Ej: Factura Proveedor #3320 o conteo mensual"
              className="w-full px-3 py-1.5 border border-stone-300 rounded-lg text-xs outline-none"
            />
          </div>

          {/* Result preview */}
          <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg flex items-center justify-between text-xs">
            <span className="text-stone-600">Stock resultante en góndola:</span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-stone-400 line-through">{currentStock} u.</span>
              <span className="font-mono font-bold text-stone-900 text-sm">{newStock} u.</span>
              <span className={`font-mono text-xs font-semibold ${difference >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                ({difference >= 0 ? `+${difference}` : difference})
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-medium text-stone-600 hover:text-stone-800 rounded-md"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-semibold bg-stone-900 text-amber-100 hover:bg-stone-800 rounded-lg transition-colors flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Aplicar Ajuste</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
