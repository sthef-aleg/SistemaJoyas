import React, { useEffect, useMemo, useState } from 'react';
import { X, TrendingUp } from 'lucide-react';
import { CATEGORY_LABELS, JewelryCategory, Product } from '../types/jewelry';

export interface BulkPriceUpdate {
  id: string;
  sellingPrice: number;
  colorVariants?: Product['colorVariants'];
}

interface BulkPriceModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  currencySymbol: string;
  onApply: (updates: BulkPriceUpdate[]) => Promise<void>;
}

const formatAmount = (value: number) => value.toLocaleString('es-PY');

export const BulkPriceModal: React.FC<BulkPriceModalProps> = ({
  isOpen,
  onClose,
  products,
  currencySymbol,
  onApply
}) => {
  const [selected, setSelected] = useState<JewelryCategory[]>([]);
  const [amount, setAmount] = useState<number>(5000);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelected([]);
      setAmount(5000);
      setError(null);
      setDone(null);
    }
  }, [isOpen]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<JewelryCategory, number>();
    products.forEach(product => counts.set(product.category, (counts.get(product.category) || 0) + 1));
    return counts;
  }, [products]);

  const updates = useMemo<BulkPriceUpdate[]>(() => {
    const delta = Number(amount) || 0;
    if (!delta || selected.length === 0) return [];
    return products
      .filter(product => selected.includes(product.category))
      .map(product => ({
        id: product.id,
        sellingPrice: Math.max(0, (Number(product.sellingPrice) || 0) + delta),
        colorVariants: product.colorVariants?.length
          ? product.colorVariants.map(variant => ({
              ...variant,
              sellingPrice: Math.max(0, (Number(variant.sellingPrice) || 0) + delta)
            }))
          : undefined
      }));
  }, [products, selected, amount]);

  if (!isOpen) return null;

  const toggleCategory = (category: JewelryCategory) => {
    setSelected(current => current.includes(category)
      ? current.filter(item => item !== category)
      : [...current, category]);
  };

  const delta = Number(amount) || 0;
  const verb = delta >= 0 ? 'Subir' : 'Bajar';
  const absDelta = formatAmount(Math.abs(delta));
  const selectedLabels = selected.map(category => CATEGORY_LABELS[category]).join(', ');

  const handleApply = async () => {
    if (!updates.length) return;
    const message = `${verb} ${currencySymbol} ${absDelta} el precio de venta de ${updates.length} productos (${selectedLabels})?\n\nTambién cambia en la web y en el punto de venta.`;
    if (!confirm(message)) return;
    setSaving(true);
    setError(null);
    try {
      await onApply(updates);
      setDone(`Listo: ${updates.length} productos actualizados.`);
      setSelected([]);
    } catch (e) {
      console.error('Bulk price update failed:', e);
      setError('No se pudieron guardar los precios. Verifica la conexión y que tu cuenta sea administradora.');
    } finally {
      setSaving(false);
    }
  };

  const preview = updates.slice(0, 6);
  const productById = new Map(products.map(product => [product.id, product]));

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white text-stone-900 rounded-xl shadow-2xl max-w-md w-full border border-stone-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-stone-100 bg-stone-50/60">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-amber-700" />
            <h3 className="font-semibold text-stone-900 text-sm">Cambiar precios por categoría</h3>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-700 p-1 rounded-lg" aria-label="Cerrar">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm">
          <fieldset>
            <legend className="text-xs font-medium text-stone-700 mb-2">Categorías</legend>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(CATEGORY_LABELS) as JewelryCategory[])
                .filter(category => categoryCounts.has(category))
                .map(category => (
                  <label key={category} className="flex items-center gap-2 text-xs border border-stone-200 rounded-lg px-2.5 py-2 cursor-pointer hover:bg-stone-50">
                    <input
                      type="checkbox"
                      checked={selected.includes(category)}
                      onChange={() => toggleCategory(category)}
                    />
                    <span>{CATEGORY_LABELS[category]} <span className="text-stone-400">({categoryCounts.get(category)})</span></span>
                  </label>
                ))}
            </div>
          </fieldset>

          <label className="block text-xs font-medium text-stone-700">
            Monto a sumar ({currencySymbol}). Usa un número negativo para bajar.
            <input
              type="number"
              step={1000}
              value={amount}
              onChange={event => setAmount(Number(event.target.value))}
              className="mt-1 w-full border border-stone-300 rounded-lg px-3 py-2 text-sm"
            />
          </label>

          {preview.length > 0 && (
            <div className="rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs space-y-1">
              <p className="font-medium text-stone-700">Vista previa ({updates.length} productos)</p>
              {preview.map(update => {
                const product = productById.get(update.id);
                return (
                  <p key={update.id} className="flex justify-between gap-2">
                    <span className="truncate">{product?.name}</span>
                    <span className="whitespace-nowrap font-mono">
                      {formatAmount(product?.sellingPrice || 0)} → {formatAmount(update.sellingPrice)}
                    </span>
                  </p>
                );
              })}
              {updates.length > preview.length && (
                <p className="text-stone-400">… y {updates.length - preview.length} más</p>
              )}
            </div>
          )}

          {error && <p className="text-xs text-red-700">{error}</p>}
          {done && <p className="text-xs text-emerald-700">{done}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <button onClick={onClose} className="px-3.5 py-2 text-xs rounded-lg border border-stone-300 hover:bg-stone-50">
              Cerrar
            </button>
            <button
              onClick={handleApply}
              disabled={!updates.length || saving}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-800 text-white hover:bg-emerald-700 disabled:opacity-40"
            >
              {saving ? 'Guardando…' : `${verb} ${currencySymbol} ${absDelta} a ${updates.length} productos`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
