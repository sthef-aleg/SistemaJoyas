import React, { useState } from 'react';
import { X, Printer, Tag } from 'lucide-react';
import { Product, MATERIAL_LABELS, CATEGORY_LABELS } from '../types/jewelry';
import { formatMoney } from '../utils/storage';

interface JewelryTagModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  currencySymbol: string;
}

export const JewelryTagModal: React.FC<JewelryTagModalProps> = ({
  isOpen,
  onClose,
  product,
  currencySymbol
}) => {
  const [tagCount, setTagCount] = useState<number>(1);
  const [selectedSize, setSelectedSize] = useState<string>('');

  if (!isOpen || !product) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white text-stone-900 rounded-xl shadow-2xl max-w-lg w-full border border-stone-200 overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-stone-100 bg-stone-50/60 no-print">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-amber-700" />
            <h3 className="font-semibold text-stone-900 text-sm">
              Etiquetas de Precio para Joyería
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-stone-700 p-1 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Configuration (no-print) */}
        <div className="p-5 space-y-4 no-print border-b border-stone-100">
          <div className="flex items-center justify-between text-xs text-stone-600">
            <span>Formato adaptado para cartón de aretes / etiqueta colgante de joya.</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-stone-700 font-medium mb-1">Cantidad de copias a imprimir:</label>
              <input
                type="number"
                min="1"
                max="24"
                value={tagCount}
                onChange={e => setTagCount(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full px-2.5 py-1.5 border border-stone-300 rounded font-mono text-xs outline-none"
              />
            </div>

            {product.hasSizes && product.sizes && (
              <div>
                <label className="block text-stone-700 font-medium mb-1">Talle a especificar en etiqueta:</label>
                <select
                  value={selectedSize}
                  onChange={e => setSelectedSize(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-stone-300 rounded text-xs bg-white outline-none"
                >
                  <option value="">(Todos / Estándar)</option>
                  {product.sizes.map(s => (
                    <option key={s.size} value={s.size}>Talle {s.size}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Printable Preview Area */}
        <div className="p-6 bg-stone-100 flex flex-wrap gap-4 items-center justify-center max-h-96 overflow-y-auto">
          {Array.from({ length: tagCount }).map((_, idx) => (
            <div
              key={idx}
              className="w-64 p-3 bg-white border border-stone-300 rounded-md shadow-xs text-center flex flex-col justify-between"
              style={{ minHeight: '120px' }}
            >
              <div className="border-b border-stone-200 pb-1.5 mb-1.5 flex items-center justify-between px-1">
                <div className="flex items-center gap-1.5 text-left">
                  <div className="w-5 h-5 rounded-full overflow-hidden border border-stone-200 bg-[#45583b] shrink-0">
                    <img
                      src="/assets/aistudio/J_e_w_e_l_s_joyas_6a287bcc.png"
                      alt="STHEFY Jewels"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold tracking-wider text-stone-900 block leading-tight">
                      STHEFY JEWELS
                    </span>
                    <span className="text-[8px] text-pink-700 font-medium block leading-tight">
                      Acero Quirúrgico
                    </span>
                  </div>
                </div>
                <span className="text-[8px] text-stone-500 max-w-24 truncate text-right">
                  {MATERIAL_LABELS[product.material]}
                </span>
              </div>

              <div className="my-1">
                <h4 className="font-semibold text-xs text-stone-900 leading-tight line-clamp-2">
                  {product.name}
                </h4>
                {selectedSize && (
                  <span className="inline-block mt-0.5 text-[10px] font-bold text-stone-700 bg-stone-100 px-1.5 py-0.2 rounded">
                    Talle {selectedSize}
                  </span>
                )}
              </div>

              {/* Barcode & Price */}
              <div className="pt-1.5 border-t border-dashed border-stone-200">
                {/* Simulated Barcode lines */}
                <div className="flex justify-center items-center gap-[2px] h-5 mb-1 px-4">
                  {[3, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 3, 1, 2, 3, 1, 1, 2, 3].map((w, i) => (
                    <div
                      key={i}
                      className="bg-stone-900 h-full"
                      style={{ width: `${w}px` }}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono text-stone-600 px-1">
                  <span>{product.sku}</span>
                  <span className="font-bold text-stone-900 text-xs">
                    {formatMoney(product.sellingPrice, currencySymbol)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-stone-100 bg-stone-50/60 no-print">
          <span className="text-xs text-stone-500">
            Vista previa de impresión ({tagCount} etiqueta{tagCount > 1 ? 's' : ''})
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs text-stone-600 hover:text-stone-800"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-1.5 text-xs font-semibold bg-stone-900 text-amber-100 hover:bg-stone-800 rounded-lg flex items-center gap-1.5 shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir Etiquetas</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
