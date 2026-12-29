import React, { useState, useMemo } from 'react';
import { 
  Plus, Search, SlidersHorizontal, AlertTriangle, 
  Tag, Edit, Trash2, ArrowUpDown, ShieldCheck, Droplet,
  Package, DollarSign, TrendingUp, Sparkles, Camera, CheckCircle2,
  FileSpreadsheet
} from 'lucide-react';
import { Product, JewelryCategory, JewelryMaterial, CATEGORY_LABELS, MATERIAL_LABELS, UserRole } from '../types/jewelry';
import { formatMoney, StoreSettings } from '../utils/storage';
import { InventoryFirebaseGallery } from './InventoryFirebaseGallery';

const hasAllProductPhotos = (product: Product) => product.colorVariants?.length
  ? product.colorVariants.every(variant => variant.photos?.length > 0)
  : Boolean(product.imageUrls?.length || product.imageUrl);

interface InventoryViewProps {
  products: Product[];
  onOpenAddModal: () => void;
  onSelectStoragePhoto: (photoUrl: string) => void;
  onOpenEditModal: (product: Product) => void;
  onOpenAdjustModal: (product: Product) => void;
  onOpenTagModal: (product: Product) => void;
  onOpenPhotoModal: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  settings: StoreSettings;
  userRole: UserRole;
  onOpenExcelModal: () => void;
  onOpenBulkPriceModal?: () => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  products,
  onOpenAddModal,
  onSelectStoragePhoto,
  onOpenEditModal,
  onOpenAdjustModal,
  onOpenTagModal,
  onOpenPhotoModal,
  onDeleteProduct,
  settings,
  userRole,
  onOpenExcelModal,
  onOpenBulkPriceModal
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedMaterial, setSelectedMaterial] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out' | 'normal'>('all');
  const [photoFilter, setPhotoFilter] = useState<'all' | 'pending' | 'with_photo'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'stock' | 'price' | 'sku'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Photo statistics (for tracking catalog photo progress from smartphone)
  const photoStats = useMemo(() => {
    const withPhoto = products.filter(hasAllProductPhotos).length;
    const pending = products.length - withPhoto;
    const percent = products.length > 0 ? Math.round((withPhoto / products.length) * 100) : 0;
    return { withPhoto, pending, percent };
  }, [products]);

  // KPI Calculations
  const inventoryMetrics = useMemo(() => {
    let totalPieces = 0;
    let totalCostValue = 0;
    let totalSellingValue = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    products.forEach(p => {
      totalPieces += p.stock;
      totalCostValue += p.costPrice * p.stock;
      totalSellingValue += p.colorVariants?.length
        ? p.colorVariants.reduce((total, variant) => total + variant.sellingPrice * variant.stock, 0)
        : p.sellingPrice * p.stock;
      if (p.stock === 0) {
        outOfStockCount++;
      } else if (p.stock <= p.minStockAlert) {
        lowStockCount++;
      }
    });

    const potentialProfit = totalSellingValue - totalCostValue;
    const avgMargin = totalSellingValue > 0 ? (potentialProfit / totalSellingValue) * 100 : 0;

    return {
      totalPieces,
      totalCostValue,
      totalSellingValue,
      potentialProfit,
      avgMargin,
      lowStockCount,
      outOfStockCount
    };
  }, [products]);

  // Filtering & Sorting
  const filteredProducts = useMemo(() => {
    return products.filter(item => {
      // Search
      const matchSearch = 
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.supplier && item.supplier.toLowerCase().includes(searchQuery.toLowerCase()));

      // Category
      const matchCat = selectedCategory === 'all' || item.category === selectedCategory;

      // Material
      const matchMat = selectedMaterial === 'all' || item.material === selectedMaterial;

      // Stock status
      let matchStock = true;
      if (stockFilter === 'out') {
        matchStock = item.stock === 0;
      } else if (stockFilter === 'low') {
        matchStock = item.stock > 0 && item.stock <= item.minStockAlert;
      } else if (stockFilter === 'normal') {
        matchStock = item.stock > item.minStockAlert;
      }

      // Photo status
      let matchPhoto = true;
      if (photoFilter === 'pending') {
        matchPhoto = !hasAllProductPhotos(item);
      } else if (photoFilter === 'with_photo') {
        matchPhoto = hasAllProductPhotos(item);
      }

      return matchSearch && matchCat && matchMat && matchStock && matchPhoto;
    }).sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'name') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortBy === 'sku') {
        comparison = a.sku.localeCompare(b.sku);
      } else if (sortBy === 'stock') {
        comparison = a.stock - b.stock;
      } else if (sortBy === 'price') {
        comparison = a.sellingPrice - b.sellingPrice;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }, [products, searchQuery, selectedCategory, selectedMaterial, stockFilter, photoFilter, sortBy, sortOrder]);

  const toggleSort = (field: 'name' | 'stock' | 'price' | 'sku') => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Page Title & Main Action */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-stone-200">
        <div>
          <h1 className="font-display text-xl sm:text-2xl xl:text-3xl font-bold text-stone-900 tracking-tight">
            Control de Stock e Inventario
          </h1>
          <div className="flex items-center gap-2 text-xs text-stone-500 mt-1">
            <span>{products.length} modelos registrados</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{inventoryMetrics.totalPieces} unidades en stock</span>
            <span aria-hidden="true">·</span>
            <span>Joyas de Acero Quirúrgico & Bijouterie Fina</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {(userRole === 'admin' || userRole === 'vendedor') && (
            <button
              onClick={onOpenAddModal}
              className="px-4 py-2 text-xs font-semibold tracking-wide uppercase bg-stone-900 text-amber-100 hover:bg-stone-800 rounded-lg transition-colors shadow-sm flex items-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Nueva Joya / Modelo</span>
            </button>
          )}

          {userRole === 'admin' && (
            <>
              <button
                onClick={onOpenExcelModal}
                className="px-3.5 py-2 text-xs font-semibold bg-emerald-800 text-white hover:bg-emerald-700 rounded-lg transition-colors shadow-2xs flex items-center gap-2 whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>Cargar Pedido Agosto / Excel</span>
              </button>
              {onOpenBulkPriceModal && (
                <button
                  onClick={onOpenBulkPriceModal}
                  className="px-3.5 py-2 text-xs font-semibold bg-white text-stone-800 border border-stone-300 hover:bg-stone-50 rounded-lg transition-colors shadow-2xs flex items-center gap-2 whitespace-nowrap"
                >
                  <TrendingUp className="w-4 h-4 text-amber-700" />
                  <span>Cambiar precios por categoría</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <InventoryFirebaseGallery products={products} onSelectPhoto={onSelectStoragePhoto} />

      {userRole === 'admin' && products.length <= 4 && (
        <div className="p-4 bg-gradient-to-r from-emerald-900 to-[#2d3d27] rounded-xl text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0 border border-amber-400/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-sm text-pink-200">
                ¿Deseas activar tu catálogo real de Agosto?
              </p>
              <p className="text-xs text-stone-200 mt-0.5">
                272 modelos de acero inoxidable 304, dijes italianos, relojes de dama y pulseras con fotos asignadas y precios en ₲.
              </p>
            </div>
          </div>
          <button
            onClick={onOpenExcelModal}
            className="px-4 py-2 bg-amber-400 text-stone-950 hover:bg-amber-300 font-bold text-xs rounded-lg transition-colors shadow-xs shrink-0 whitespace-nowrap"
          >
            Cargar mis 272 Joyas de Agosto
          </button>
        </div>
      )}

      {/* KPI Metrics Strip (Role-protected: Vendedor only sees pieces & selling prices) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-stone-200/90 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs mb-1">
            <span>Unidades en Tienda</span>
            <Package className="w-4 h-4 text-stone-400" />
          </div>
          <p className="font-mono text-2xl font-bold text-stone-900 tabular-nums">
            {inventoryMetrics.totalPieces}
          </p>
          <div className="flex items-center gap-2 text-[11px] text-stone-500 mt-1">
            <span>{inventoryMetrics.outOfStockCount} agotados</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-700 font-medium">{inventoryMetrics.lowStockCount} stock bajo</span>
          </div>
        </div>

        {userRole === 'admin' ? (
          <div className="bg-white p-4 rounded-xl border border-stone-200/90 shadow-2xs">
            <div className="flex items-center justify-between text-stone-500 text-xs mb-1">
              <span>Valor al Costo</span>
              <DollarSign className="w-4 h-4 text-stone-400" />
            </div>
            <p className="font-mono text-2xl font-bold text-stone-900 tabular-nums">
              {formatMoney(inventoryMetrics.totalCostValue, settings.currencySymbol)}
            </p>
            <p className="text-[11px] text-stone-500 mt-1">
              Capital invertido en mercadería
            </p>
          </div>
        ) : (
          <div className="bg-white p-4 rounded-xl border border-stone-200/90 shadow-2xs">
            <div className="flex items-center justify-between text-stone-500 text-xs mb-1">
              <span>Modelos en Catálogo</span>
              <Package className="w-4 h-4 text-stone-400" />
            </div>
            <p className="font-mono text-2xl font-bold text-stone-900 tabular-nums">
              {products.length}
            </p>
            <p className="text-[11px] text-stone-500 mt-1">
              Variedad de diseños para mostrador
            </p>
          </div>
        )}

        <div className="bg-white p-4 rounded-xl border border-stone-200/90 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs mb-1">
            <span>Valor de Venta en Tienda</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-mono text-2xl font-bold text-emerald-800 tabular-nums">
            {formatMoney(inventoryMetrics.totalSellingValue, settings.currencySymbol)}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">
            Recaudación total potencial al público
          </p>
        </div>

        {userRole === 'admin' ? (
          <div className="bg-white p-4 rounded-xl border border-stone-200/90 shadow-2xs">
            <div className="flex items-center justify-between text-stone-500 text-xs mb-1">
              <span>Ganancia Potencial</span>
              <Sparkles className="w-4 h-4 text-amber-600" />
            </div>
            <p className="font-mono text-2xl font-bold text-amber-900 tabular-nums">
              {formatMoney(inventoryMetrics.potentialProfit, settings.currencySymbol)}
            </p>
            <div className="flex items-center gap-1.5 text-[11px] text-stone-500 mt-1">
              <span>Margen promedio:</span>
              <span className="font-mono font-bold text-amber-700 tabular-nums">
                {inventoryMetrics.avgMargin.toFixed(1)}%
              </span>
            </div>
          </div>
        ) : (
          <div className="bg-white p-4 rounded-xl border border-stone-200/90 shadow-2xs">
            <div className="flex items-center justify-between text-stone-500 text-xs mb-1">
              <span>Modo Operativo</span>
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="font-semibold text-base text-stone-800 mt-1">
              Ventas de Mostrador
            </p>
            <p className="text-[11px] text-stone-500 mt-1">
              Precios al público visibles para venta
            </p>
          </div>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-stone-200 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          
          {/* Search box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Buscar por nombre, código SKU o proveedor..."
              className="w-full pl-9 pr-4 py-2 border border-stone-200 rounded-lg text-xs outline-none focus:border-amber-600 focus:ring-1 focus:ring-amber-500/20"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-xs text-stone-400 hover:text-stone-700"
              >
                Limpiar
              </button>
            )}
          </div>

          {/* Secondary Select Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedMaterial}
              onChange={e => setSelectedMaterial(e.target.value)}
              className="px-3 py-2 border border-stone-200 rounded-lg text-xs bg-white text-stone-700 outline-none"
            >
              <option value="all">Todos los Materiales</option>
              {Object.entries(MATERIAL_LABELS).map(([k, label]) => (
                <option key={k} value={k}>{label}</option>
              ))}
            </select>

            <select
              value={stockFilter}
              onChange={e => setStockFilter(e.target.value as any)}
              className="px-3 py-2 border border-stone-200 rounded-lg text-xs bg-white text-stone-700 outline-none"
            >
              <option value="all">Todo el Inventario</option>
              <option value="normal">Stock Normal</option>
              <option value="low">⚠️ Solo Stock Bajo</option>
              <option value="out">🛑 Solo Agotados (0 u.)</option>
            </select>
          </div>
        </div>

        {/* Photo Progress Banner for Smartphone upload workflow */}
        <div className="p-3 bg-amber-50/60 border border-amber-200/80 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-stone-900">
                  Progreso de Fotos ({photoStats.withPhoto} de {products.length})
                </span>
                <span className="font-mono text-[11px] text-amber-900 font-bold">
                  {photoStats.percent}% completado
                </span>
              </div>
              <p className="text-[11px] text-stone-600">
                {products.length === 0
                  ? 'Primero registra una joya; luego podrás asociarle las fotos que ya cargaste en Firebase.'
                  : photoStats.pending > 0
                    ? `${photoStats.pending} joyas pendientes. Abre “Fotos” en una joya para elegir las imágenes que ya cargaste en Firebase.`
                    : '¡Felicitaciones! Todas las joyas del catálogo tienen foto cargada.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Quick Segmented Photo Filter Buttons */}
            <div className="inline-flex rounded-lg border border-stone-200 p-0.5 bg-white shadow-2xs">
              <button
                onClick={() => setPhotoFilter('all')}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                  photoFilter === 'all' ? 'bg-stone-900 text-white font-semibold' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Todas ({products.length})
              </button>
              <button
                onClick={() => setPhotoFilter('pending')}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors flex items-center gap-1 ${
                  photoFilter === 'pending' ? 'bg-amber-600 text-white font-semibold' : 'text-amber-900 hover:text-amber-700'
                }`}
              >
                <Camera className="w-3 h-3" />
                <span>Sin Foto ({photoStats.pending})</span>
              </button>
              <button
                onClick={() => setPhotoFilter('with_photo')}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors flex items-center gap-1 ${
                  photoFilter === 'with_photo' ? 'bg-emerald-700 text-white font-semibold' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <CheckCircle2 className="w-3 h-3" />
                <span>Con Foto ({photoStats.withPhoto})</span>
              </button>
            </div>

            {products.length === 0 && userRole === 'admin' ? (
              <button
                type="button"
                onClick={onOpenAddModal}
                className="px-3 py-1.5 bg-stone-900 text-amber-300 hover:bg-stone-800 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-2xs whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Crear joya para agregar fotos</span>
              </button>
            ) : photoStats.pending > 0 && products.length > 0 ? (
              <button
                onClick={() => {
                  const firstPending = products.find(p => !hasAllProductPhotos(p));
                  if (firstPending) onOpenPhotoModal(firstPending);
                }}
                className="px-3 py-1.5 bg-stone-900 text-amber-300 hover:bg-stone-800 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-2xs whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Subir fotos</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Category Segmented Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-1 pb-0.5 text-xs">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors font-medium ${
              selectedCategory === 'all'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            Todas las Categorías ({products.length})
          </button>
          {Object.entries(CATEGORY_LABELS).map(([catKey, catLabel]) => {
            const count = products.filter(p => p.category === catKey).length;
            if (count === 0 && selectedCategory !== catKey) return null;
            return (
              <button
                key={catKey}
                onClick={() => setSelectedCategory(catKey)}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors font-medium ${
                  selectedCategory === catKey
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {catLabel} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Product Table */}
      <div className="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-200 text-stone-600 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Joya / Modelo</th>
                <th 
                  className="py-3 px-4 cursor-pointer hover:text-stone-900"
                  onClick={() => toggleSort('sku')}
                >
                  <div className="flex items-center gap-1">
                    <span>SKU</span>
                    <ArrowUpDown className="w-3 h-3 text-stone-400" />
                  </div>
                </th>
                <th className="py-3 px-4">Material & Atributos</th>
                <th 
                  className="py-3 px-4 text-right cursor-pointer hover:text-stone-900"
                  onClick={() => toggleSort('price')}
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>{userRole === 'admin' ? 'Costo / Venta' : 'Precio de Venta'}</span>
                    <ArrowUpDown className="w-3 h-3 text-stone-400" />
                  </div>
                </th>
                {userRole === 'admin' && (
                  <th className="py-3 px-4 text-right">Margen</th>
                )}
                <th 
                  className="py-3 px-4 text-center cursor-pointer hover:text-stone-900"
                  onClick={() => toggleSort('stock')}
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>Stock Actual</span>
                    <ArrowUpDown className="w-3 h-3 text-stone-400" />
                  </div>
                </th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-stone-800">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={userRole === 'admin' ? 7 : 6} className="py-12 text-center text-stone-500">
                    <Package className="w-8 h-8 mx-auto text-stone-300 mb-2" />
                    <p className="text-sm font-medium">No se encontraron joyas con los filtros seleccionados</p>
                    <p className="text-xs text-stone-400 mt-1">Prueba restablecer los filtros o registrar un nuevo modelo</p>
                  </td>
                </tr>
              ) : (
                filteredProducts.map(product => {
                  const isOutOfStock = product.stock === 0;
                  const isLowStock = !isOutOfStock && product.stock <= product.minStockAlert;
                  const averageSellingPrice = product.colorVariants?.length && product.stock > 0
                    ? product.colorVariants.reduce((total, variant) => total + variant.sellingPrice * variant.stock, 0) / product.stock
                    : product.sellingPrice;
                  const profit = averageSellingPrice - product.costPrice;
                  const margin = averageSellingPrice > 0 ? ((profit / averageSellingPrice) * 100).toFixed(0) : '0';

                  return (
                    <tr 
                      key={product.id}
                      className="hover:bg-amber-50/30 transition-colors group"
                    >
                      {/* Product Thumbnail & Name */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => onOpenPhotoModal(product)}
                            title="Subir fotos o elegir imágenes ya cargadas en Firebase"
                            aria-label={`Subir o elegir fotos para ${product.name}`}
                            className="w-12 h-12 rounded-xl bg-stone-100 overflow-hidden border border-stone-200 shrink-0 relative group/thumb cursor-pointer hover:border-amber-500 transition-all text-left"
                          >
                            {product.imageUrl ? (
                              <>
                                <img
                                  src={product.imageUrl}
                                  alt={product.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-stone-900/50 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center text-white">
                                  <Camera className="w-3.5 h-3.5 text-amber-300" />
                                </div>
                              </>
                            ) : (
                              <div className="w-full h-full border border-dashed border-amber-300 bg-amber-50/60 hover:bg-amber-100/80 flex flex-col items-center justify-center text-amber-900 transition-colors p-0.5">
                                <Camera className="w-4 h-4 text-amber-700 group-hover/thumb:scale-110 transition-transform" />
                                <span className="text-[8px] font-bold tracking-tight mt-0.5 leading-none">📸 Foto</span>
                              </div>
                            )}
                          </button>
                          <div>
                            <span className="font-semibold text-stone-900 text-xs block leading-tight">
                              {product.name}
                            </span>
                            <div className="flex items-center gap-1.5 text-[11px] text-stone-500 mt-0.5">
                              <span>{CATEGORY_LABELS[product.category]}</span>
                              {product.supplier && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{product.supplier}</span>
                                </>
                              )}
                            </div>
                            {/* Sizes breakdown if ring */}
                            {product.hasSizes && product.sizes && (
                              <div className="flex items-center gap-1 mt-1 text-[10px] text-stone-600 font-mono">
                                <span>Talles:</span>
                                {product.sizes.map(s => (
                                  <span 
                                    key={s.size}
                                    className={`px-1 rounded ${s.stock === 0 ? 'bg-stone-100 text-stone-400 line-through' : 'bg-stone-100 text-stone-800'}`}
                                  >
                                    T{s.size}: {s.stock}
                                  </span>
                                ))}
                              </div>
                            )}
                            {product.colorVariants && product.colorVariants.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1 mt-1 text-[10px]">
                                {product.colorVariants.map(variant => (
                                  <span key={variant.id} className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-100">
                                    {variant.color}: {variant.stock}
                                  </span>
                                ))}
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() => onOpenPhotoModal(product)}
                              aria-label={`Subir o elegir fotos para ${product.name}`}
                              className="mt-1 inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11px] font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 sm:hidden"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              <span>Fotos</span>
                            </button>
                          </div>
                        </div>
                      </td>

                      {/* SKU */}
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-stone-700 whitespace-nowrap">
                        {product.sku}
                      </td>

                      {/* Material & badges */}
                      <td className="py-3 px-4">
                        <div className="text-xs text-stone-800 font-medium">
                          {MATERIAL_LABELS[product.material]}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-stone-500 mt-0.5">
                          {product.waterproof && (
                            <span className="flex items-center gap-0.5 text-sky-700" title="Resistente al agua">
                              <Droplet className="w-3 h-3" />
                              <span>Waterproof</span>
                            </span>
                          )}
                          {product.hypoallergenic && (
                            <span className="flex items-center gap-0.5 text-emerald-700" title="Acero Hipoalergénico">
                              <ShieldCheck className="w-3 h-3" />
                              <span>Hipoalergénico</span>
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Cost & Selling Price */}
                      <td className="py-3 px-4 text-right">
                        <div className="font-mono font-bold text-stone-900 text-xs tabular-nums">
                          {product.colorVariants?.length
                            ? `Desde ${formatMoney(Math.min(...product.colorVariants.map(variant => variant.sellingPrice)), settings.currencySymbol)}`
                            : formatMoney(product.sellingPrice, settings.currencySymbol)}
                        </div>
                        {!product.colorVariants?.length && (product.previousPrice || 0) > product.sellingPrice && (
                          <div className="text-[10px] font-mono text-rose-700 tabular-nums">
                            Antes: <s>{formatMoney(product.previousPrice || 0, settings.currencySymbol)}</s>
                          </div>
                        )}
                        {product.wholesalePrice && product.wholesalePrice > 0 ? (
                          <div className="text-[10px] font-mono text-stone-500 tabular-nums">
                            May: {formatMoney(product.wholesalePrice, settings.currencySymbol)}
                          </div>
                        ) : null}
                        {userRole === 'admin' && (
                          <div className="text-[10px] font-mono text-stone-400 tabular-nums">
                            Costo: {formatMoney(product.costPrice, settings.currencySymbol)}
                          </div>
                        )}
                      </td>

                      {/* Margin % (Admin only) */}
                      {userRole === 'admin' && (
                        <td className="py-3 px-4 text-right">
                          <span className="font-mono font-bold text-amber-800 text-xs tabular-nums">
                            {margin}%
                          </span>
                          <div className="text-[10px] text-emerald-700 font-mono tabular-nums">
                            +{formatMoney(profit, settings.currencySymbol)}
                          </div>
                        </td>
                      )}

                      {/* Stock with Status Badge */}
                      <td className="py-3 px-4 text-center">
                        <div className="inline-flex flex-col items-center">
                          <span className={`font-mono text-sm font-bold tabular-nums ${
                            isOutOfStock ? 'text-rose-600' : isLowStock ? 'text-amber-600' : 'text-stone-900'
                          }`}>
                            {product.stock} u.
                          </span>
                          {isOutOfStock ? (
                            <span className="text-[10px] text-rose-700 font-semibold tracking-wide uppercase">
                              Agotado
                            </span>
                          ) : isLowStock ? (
                            <span className="text-[10px] text-amber-700 font-semibold flex items-center gap-0.5">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              <span>Bajo (mín {product.minStockAlert})</span>
                            </span>
                          ) : (
                            <span className="text-[10px] text-stone-400">
                              Mín: {product.minStockAlert}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onOpenPhotoModal(product)}
                            title="Subir fotos o elegir imágenes ya cargadas en Firebase"
                            aria-label={`Subir o elegir fotos para ${product.name}`}
                            className={`inline-flex items-center gap-1.5 px-2 py-1.5 rounded transition-colors text-[11px] ${
                              product.imageUrl 
                                ? 'text-stone-600 hover:text-amber-800 hover:bg-amber-50'
                                : 'text-amber-900 bg-amber-100/90 hover:bg-amber-200 font-semibold shadow-2xs'
                            }`}
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <span>Fotos</span>
                          </button>
                          {userRole === 'admin' && (
                            <button
                              onClick={() => onOpenAdjustModal(product)}
                              title="Ajustar stock rápido (+/-)"
                              className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded transition-colors"
                            >
                              <ArrowUpDown className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => onOpenTagModal(product)}
                            title="Imprimir etiquetas de precio / código"
                            className="p-1.5 text-stone-500 hover:text-amber-700 hover:bg-amber-50 rounded transition-colors"
                          >
                            <Tag className="w-3.5 h-3.5" />
                          </button>
                          {userRole === 'admin' && (
                            <>
                              <button
                                onClick={() => onOpenEditModal(product)}
                                title="Editar joya"
                                className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded transition-colors"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => onDeleteProduct(product.id)}
                                title="Eliminar de inventario"
                                className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
