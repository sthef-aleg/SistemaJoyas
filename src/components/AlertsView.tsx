import React, { useState, useMemo } from 'react';
import { 
  AlertTriangle, AlertCircle, PackageCheck, Send, 
  Printer, ArrowUpRight, Copy, Check, Sparkles, Filter 
} from 'lucide-react';
import { Product, JewelryCategory, CATEGORY_LABELS, MATERIAL_LABELS, UserRole } from '../types/jewelry';
import { formatMoney, StoreSettings } from '../utils/storage';

interface AlertsViewProps {
  products: Product[];
  userRole: UserRole;
  onOpenAdjustModal: (product: Product) => void;
  settings: StoreSettings;
  onUpdateDefaultMinStock: (newVal: number) => void;
}

export const AlertsView: React.FC<AlertsViewProps> = ({
  products,
  userRole,
  onOpenAdjustModal,
  settings,
  onUpdateDefaultMinStock
}) => {
  const [filterType, setFilterType] = useState<'all' | 'out' | 'low'>('all');
  const [copiedSupplier, setCopiedSupplier] = useState<string | null>(null);
  const [targetRestockLevel, setTargetRestockLevel] = useState<number>(10);

  // Identify all alert products
  const alertProducts = useMemo(() => {
    return products.filter(p => p.stock <= p.minStockAlert).sort((a, b) => a.stock - b.stock);
  }, [products]);

  const outOfStockProducts = useMemo(() => {
    return alertProducts.filter(p => p.stock === 0);
  }, [alertProducts]);

  const lowStockProducts = useMemo(() => {
    return alertProducts.filter(p => p.stock > 0);
  }, [alertProducts]);

  const displayedProducts = useMemo(() => {
    if (filterType === 'out') return outOfStockProducts;
    if (filterType === 'low') return lowStockProducts;
    return alertProducts;
  }, [filterType, alertProducts, outOfStockProducts, lowStockProducts]);

  // Group by Supplier for replenishment orders
  const supplierGroups = useMemo(() => {
    const map = new Map<string, { products: Product[]; totalUnitsToOrder: number; estimatedCost: number }>();

    alertProducts.forEach(prod => {
      const sup = prod.supplier || 'Proveedor General';
      const unitsNeeded = Math.max(1, targetRestockLevel - prod.stock);
      const cost = unitsNeeded * prod.costPrice;

      if (!map.has(sup)) {
        map.set(sup, { products: [], totalUnitsToOrder: 0, estimatedCost: 0 });
      }
      const entry = map.get(sup)!;
      entry.products.push(prod);
      entry.totalUnitsToOrder += unitsNeeded;
      entry.estimatedCost += cost;
    });

    return Array.from(map.entries());
  }, [alertProducts, targetRestockLevel]);

  // Total cost to restock all items
  const totalReplenishmentCost = useMemo(() => {
    return alertProducts.reduce((acc, p) => {
      const units = Math.max(1, targetRestockLevel - p.stock);
      return acc + (units * p.costPrice);
    }, 0);
  }, [alertProducts, targetRestockLevel]);

  // Copy WhatsApp order message for a supplier
  const handleCopyOrderMessage = (supplierName: string, prods: Product[]) => {
    const lines = prods.map(p => {
      const qty = Math.max(1, targetRestockLevel - p.stock);
      return `• [${p.sku}] ${p.name} - Pedir: ${qty} u. (Stock actual: ${p.stock} u.)`;
    }).join('\n');

    const message = `Hola! Te paso el pedido de reposición de joyas para ${settings.storeName}:\n\nProveedor: ${supplierName}\nFecha: ${new Date().toLocaleDateString('es-AR')}\n\n${lines}\n\nFavor de confirmar disponibilidad y plazo de entrega. ¡Gracias!`;

    navigator.clipboard.writeText(message);
    setCopiedSupplier(supplierName);
    setTimeout(() => setCopiedSupplier(null), 3000);
  };

  return (
    <div className="space-y-6">
      
      {/* Title & Threshold setting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
            Radar de Inventario Bajo & Quiebres
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Monitoreo en tiempo real de joyas agotadas y stock crítico con generador de pedidos de reposición
          </p>
        </div>

        {/* Global threshold configure */}
        {userRole === 'admin' && (
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-stone-200 text-xs self-start sm:self-auto">
            <span className="text-stone-600 font-medium">Umbral Mínimo Global:</span>
            <select
              value={settings.defaultMinStock}
              onChange={e => onUpdateDefaultMinStock(parseInt(e.target.value) || 3)}
              className="font-mono font-bold text-stone-900 bg-stone-50 border border-stone-300 rounded px-2 py-0.5 outline-none"
            >
              <option value="2">2 unidades</option>
              <option value="3">3 unidades (Recomendado)</option>
              <option value="4">4 unidades</option>
              <option value="5">5 unidades</option>
            </select>
          </div>
        )}
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={`p-4 rounded-xl border ${outOfStockProducts.length > 0 ? 'bg-rose-50/70 border-rose-200' : 'bg-white border-stone-200'}`}>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className={outOfStockProducts.length > 0 ? 'text-rose-800 font-semibold' : 'text-stone-500'}>
              Joyería Agotada (0 Unidades)
            </span>
            <AlertCircle className={`w-4 h-4 ${outOfStockProducts.length > 0 ? 'text-rose-600' : 'text-stone-400'}`} />
          </div>
          <p className={`font-mono text-2xl font-bold tabular-nums ${outOfStockProducts.length > 0 ? 'text-rose-700' : 'text-stone-800'}`}>
            {outOfStockProducts.length} modelos
          </p>
          <p className="text-[11px] text-stone-500 mt-1">
            Pérdida de ventas inmediata por quiebre de stock
          </p>
        </div>

        <div className={`p-4 rounded-xl border ${lowStockProducts.length > 0 ? 'bg-amber-50/70 border-amber-200' : 'bg-white border-stone-200'}`}>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className={lowStockProducts.length > 0 ? 'text-amber-800 font-semibold' : 'text-stone-500'}>
              Stock Bajo (Bajo Umbral)
            </span>
            <AlertTriangle className={`w-4 h-4 ${lowStockProducts.length > 0 ? 'text-amber-600' : 'text-stone-400'}`} />
          </div>
          <p className={`font-mono text-2xl font-bold tabular-nums ${lowStockProducts.length > 0 ? 'text-amber-700' : 'text-stone-800'}`}>
            {lowStockProducts.length} modelos
          </p>
          <p className="text-[11px] text-stone-500 mt-1">
            Requieren reposición próxima
          </p>
        </div>

        {userRole === 'admin' && (
          <div className="bg-white p-4 rounded-xl border border-stone-200">
            <div className="flex items-center justify-between text-stone-500 text-xs mb-1">
              <span>Costo Reposición Óptima</span>
              <PackageCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="font-mono text-2xl font-bold text-stone-900 tabular-nums">
              {formatMoney(totalReplenishmentCost, settings.currencySymbol)}
            </p>
            <div className="flex items-center gap-1.5 text-[11px] text-stone-500 mt-1">
              <span>Para llevar todos a {targetRestockLevel} u.</span>
            </div>
          </div>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-stone-200">
        <div className="flex items-center gap-1 text-xs">
          <button
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              filterType === 'all' ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            Todas las Alertas ({alertProducts.length})
          </button>
          <button
            onClick={() => setFilterType('out')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              filterType === 'out' ? 'bg-rose-600 text-white' : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            Agotados ({outOfStockProducts.length})
          </button>
          <button
            onClick={() => setFilterType('low')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              filterType === 'low' ? 'bg-amber-500 text-stone-950 font-semibold' : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            Stock Bajo ({lowStockProducts.length})
          </button>
        </div>

        <div className="text-xs text-stone-500 hidden sm:block">
          <span>Nivel objetivo de reposición: </span>
          <input
            type="number"
            min="3"
            max="100"
            value={targetRestockLevel}
            onChange={e => setTargetRestockLevel(Math.max(1, parseInt(e.target.value) || 10))}
            className="w-14 px-1.5 py-0.5 border border-stone-300 rounded font-mono text-xs text-center"
          />
          <span className="ml-1">unidades</span>
        </div>
      </div>

      {/* Alerts Grid / List */}
      {displayedProducts.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-xl border border-stone-200 space-y-2">
          <PackageCheck className="w-10 h-10 mx-auto text-emerald-600" />
          <h3 className="font-semibold text-stone-900 text-sm">¡Inventario Saludable!</h3>
          <p className="text-xs text-stone-500 max-w-md mx-auto">
            No tienes joyas en nivel crítico ni agotadas con los filtros actuales. Todos tus modelos superan el umbral mínimo.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayedProducts.map(product => {
            const isOut = product.stock === 0;
            const unitsToRestock = Math.max(1, targetRestockLevel - product.stock);
            const costToRestock = unitsToRestock * product.costPrice;

            return (
              <div 
                key={product.id}
                className={`bg-white rounded-xl border p-4 shadow-2xs flex flex-col justify-between transition-all ${
                  isOut ? 'border-rose-300 bg-rose-50/20' : 'border-amber-200 bg-amber-50/15'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-16 h-16 rounded-lg bg-stone-100 overflow-hidden border border-stone-200 shrink-0">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-300">
                        <Sparkles className="w-5 h-5" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-bold text-stone-600">{product.sku}</span>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded font-mono ${
                        isOut ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-900'
                      }`}>
                        {isOut ? '0 u. (AGOTADO)' : `${product.stock} u. en tienda`}
                      </span>
                    </div>

                    <h4 className="font-semibold text-stone-900 text-xs mt-1 truncate">
                      {product.name}
                    </h4>

                    <div className="flex items-center gap-2 text-[11px] text-stone-500 mt-0.5">
                      <span>{CATEGORY_LABELS[product.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{MATERIAL_LABELS[product.material]}</span>
                    </div>

                    {product.supplier && (
                      <div className="text-[10px] text-stone-500 mt-1">
                        Proveedor: <strong className="text-stone-700">{product.supplier}</strong>
                      </div>
                    )}

                    {/* Ring sizes breakdown if applicable */}
                    {product.hasSizes && product.sizes && (
                      <div className="flex flex-wrap items-center gap-1 mt-1.5 text-[10px]">
                        {product.sizes.map(s => (
                          <span
                            key={s.size}
                            className={`px-1.5 py-0.5 rounded font-mono font-semibold ${
                              s.stock === 0 
                                ? 'bg-rose-100 text-rose-800 line-through' 
                                : s.stock <= 1 
                                  ? 'bg-amber-100 text-amber-800' 
                                  : 'bg-stone-100 text-stone-700'
                            }`}
                          >
                            T{s.size}: {s.stock}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Restock action bar */}
                <div className="pt-3 mt-3 border-t border-stone-200/80 flex items-center justify-between text-xs">
                  <div className="text-[11px] text-stone-600">
                    <span>Sugerido pedir: </span>
                    <strong className="font-mono text-stone-900">{unitsToRestock} u.</strong>
                    {userRole === 'admin' && (
                      <span className="text-stone-400 ml-1">({formatMoney(costToRestock, settings.currencySymbol)})</span>
                    )}
                  </div>

                  <button
                    onClick={() => onOpenAdjustModal(product)}
                    className="px-3 py-1.5 bg-stone-900 text-amber-100 hover:bg-stone-800 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5 text-amber-400" />
                    <span>Cargar Reposición (+/-)</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Supplier Purchase Order Drafts */}
      {supplierGroups.length > 0 && (
        <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
          <div className="border-b border-stone-100 pb-3">
            <h3 className="font-display font-bold text-base text-stone-900">
              Generador de Pedidos a Proveedores
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Listas de reposición agrupadas para enviar directamente por WhatsApp o imprimir
            </p>
          </div>

          <div className="space-y-4">
            {supplierGroups.map(([supName, data]) => {
              const isCopied = copiedSupplier === supName;

              return (
                <div key={supName} className="p-4 bg-stone-50 rounded-xl border border-stone-200/90 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="font-semibold text-xs text-stone-900 uppercase tracking-wide">
                        {supName}
                      </h4>
                      <p className="text-[11px] text-stone-500">
                        {data.products.length} artículos en reposición · Total a encargar: {data.totalUnitsToOrder} unidades
                        {userRole === 'admin' && ` · Inversión estimada: ${formatMoney(data.estimatedCost, settings.currencySymbol)}`}
                      </p>
                    </div>

                    <button
                      onClick={() => handleCopyOrderMessage(supName, data.products)}
                      className="px-3.5 py-1.5 text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-600 rounded-lg flex items-center gap-1.5 transition-colors shadow-xs self-start sm:self-auto"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? '¡Copiado para WhatsApp!' : 'Copiar Texto para WhatsApp'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                    {data.products.map(p => {
                      const qty = Math.max(1, targetRestockLevel - p.stock);
                      return (
                        <div key={p.id} className="p-2 bg-white rounded border border-stone-200 flex items-center justify-between">
                          <div className="truncate pr-2">
                            <span className="font-mono text-[10px] text-stone-500 block">{p.sku}</span>
                            <span className="font-medium text-stone-900 truncate block text-[11px]">{p.name}</span>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="font-mono font-bold text-stone-900 block">{qty} u.</span>
                            <span className="text-[10px] text-stone-400">quedan {p.stock}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
};
