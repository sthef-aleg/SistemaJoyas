import React, { useState, useEffect } from 'react';
import { X, Check, AlertCircle, Camera, Trash2, Image as ImageIcon, Loader2 } from 'lucide-react';
import { Product, ProductColorVariant, JewelryCategory, JewelryMaterial, RingSizeStock, CATEGORY_LABELS, MATERIAL_LABELS, UserRole } from '../types/jewelry';
import { compressImageFile } from '../utils/imageCompressor';
import { listUploadedProductPhotos, StoredProductPhoto } from '../utils/firestoreService';

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (product: Product) => void | Promise<void>;
  productToEdit?: Product | null;
  initialPhotoUrl?: string | null;
  defaultMinStock: number;
  userRole?: UserRole;
}

const DEFAULT_SIZES = ['15', '16', '17', '18', '19', '20'];

export const ProductModal: React.FC<ProductModalProps> = ({
  isOpen,
  onClose,
  onSave,
  productToEdit,
  initialPhotoUrl,
  defaultMinStock,
  userRole = 'admin'
}) => {
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<JewelryCategory>('anillos');
  const [material, setMaterial] = useState<JewelryMaterial>('acero_quirurgico_316l');
  const [costPrice, setCostPrice] = useState<number>(3000);
  const [wholesalePrice, setWholesalePrice] = useState<number>(0);
  const [sellingPrice, setSellingPrice] = useState<number>(8500);
  const [previousPrice, setPreviousPrice] = useState<number>(0);
  const [stock, setStock] = useState<number>(5);
  const [minStockAlert, setMinStockAlert] = useState<number>(defaultMinStock);
  const [hasSizes, setHasSizes] = useState<boolean>(false);
  const [sizes, setSizes] = useState<RingSizeStock[]>(
    DEFAULT_SIZES.map(s => ({ size: s, stock: 1 }))
  );
  const [colorVariants, setColorVariants] = useState<ProductColorVariant[]>([]);
  const [description, setDescription] = useState('');
  const [supplier, setSupplier] = useState('');
  const [waterproof, setWaterproof] = useState(true);
  const [hypoallergenic, setHypoallergenic] = useState(true);
  const [productImages, setProductImages] = useState<string[]>([]);
  const [isProcessingImages, setIsProcessingImages] = useState(false);
  const [isPhotoLibraryOpen, setIsPhotoLibraryOpen] = useState(false);
  const [isLoadingPhotoLibrary, setIsLoadingPhotoLibrary] = useState(false);
  const [uploadedPhotos, setUploadedPhotos] = useState<StoredProductPhoto[]>([]);
  const [selectedUploadedPhotoUrls, setSelectedUploadedPhotoUrls] = useState<string[]>([]);
  const [photoLibraryPageToken, setPhotoLibraryPageToken] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (productToEdit) {
      setSku(productToEdit.sku);
      setName(productToEdit.name);
      setCategory(productToEdit.category);
      setMaterial(productToEdit.material);
      setCostPrice(productToEdit.costPrice);
      setWholesalePrice(productToEdit.wholesalePrice || 0);
      setSellingPrice(productToEdit.sellingPrice);
      setPreviousPrice(productToEdit.previousPrice || 0);
      setStock(productToEdit.stock);
      setMinStockAlert(productToEdit.minStockAlert);
      setHasSizes(productToEdit.hasSizes);
      setSizes(productToEdit.sizes && productToEdit.sizes.length > 0 
        ? productToEdit.sizes 
        : DEFAULT_SIZES.map(s => ({ size: s, stock: 0 }))
      );
      setColorVariants(productToEdit.colorVariants || []);
      setDescription(productToEdit.description || '');
      setSupplier(productToEdit.supplier || '');
      setWaterproof(productToEdit.waterproof ?? true);
      setHypoallergenic(productToEdit.hypoallergenic ?? true);
      setProductImages(productToEdit.imageUrls?.length
        ? productToEdit.imageUrls
        : productToEdit.imageUrl ? [productToEdit.imageUrl] : []);
    } else {
      // Default new product
      setSku(`JOY-${Date.now().toString().slice(-4)}`);
      setName('');
      setCategory('anillos');
      setMaterial('acero_quirurgico_316l');
      setCostPrice(25000);
      setWholesalePrice(45000);
      setSellingPrice(65000);
      setPreviousPrice(0);
      setStock(5);
      setMinStockAlert(defaultMinStock);
      setHasSizes(false);
      setSizes(DEFAULT_SIZES.map(s => ({ size: s, stock: 1 })));
      setColorVariants([]);
      setDescription('');
      setSupplier('Distribuidora Joyas');
      setWaterproof(true);
      setHypoallergenic(true);
      setProductImages(initialPhotoUrl ? [initialPhotoUrl] : []);
    }
    setIsProcessingImages(false);
    setIsPhotoLibraryOpen(false);
    setUploadedPhotos([]);
    setSelectedUploadedPhotoUrls([]);
    setPhotoLibraryPageToken(null);
    setIsSaving(false);
    setError('');
  }, [productToEdit, initialPhotoUrl, isOpen, defaultMinStock]);

  // Recalculate total stock if hasSizes is active
  useEffect(() => {
    if (hasSizes) {
      const totalFromSizes = sizes.reduce((acc, curr) => acc + (Number(curr.stock) || 0), 0);
      setStock(totalFromSizes);
    }
  }, [hasSizes, sizes]);

  // Adjust material flags default
  useEffect(() => {
    if (material === 'acero_quirurgico_316l' || material === 'acero_dorado_pvd' || material === 'acero_rose_gold') {
      setWaterproof(true);
      setHypoallergenic(true);
    } else {
      setWaterproof(false);
      setHypoallergenic(false);
    }
  }, [material]);

  if (!isOpen) return null;

  const profitAmount = sellingPrice - costPrice;
  const marginPercent = sellingPrice > 0 ? ((profitAmount / sellingPrice) * 100).toFixed(1) : '0';

  const handleSizeStockChange = (sizeName: string, value: number) => {
    setSizes(prev => prev.map(s => s.size === sizeName ? { ...s, stock: Math.max(0, value) } : s));
  };

  const handleAddCustomSize = (customSize: string) => {
    if (!customSize.trim() || sizes.some(s => s.size === customSize.trim())) return;
    setSizes(prev => [...prev, { size: customSize.trim(), stock: 0 }]);
  };

  const handleAddColorVariant = () => {
    setColorVariants(prev => [...prev, {
      id: `color-${Date.now()}-${prev.length}`,
      color: '',
      stock: 0,
      sellingPrice: Number(sellingPrice) || 0,
      photos: []
    }]);
  };

  const updateColorVariant = (variantId: string, updates: Partial<ProductColorVariant>) => {
    setColorVariants(prev => prev.map(variant =>
      variant.id === variantId ? { ...variant, ...updates } : variant
    ));
  };

  const handleGenerateSku = () => {
    const catCode = category.slice(0, 3).toUpperCase();
    const matCode = material.includes('dorado') ? 'DOR' : material.includes('rose') ? 'ROS' : 'ACE';
    const rand = Math.floor(100 + Math.random() * 900);
    setSku(`${matCode}-${catCode}-${rand}`);
  };

  const handleSelectImages = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = 10 - productImages.length;
    if (files.length > remainingSlots) {
      setError('Puedes agregar hasta 10 fotos por producto.');
      return;
    }
    if (files.some(file => !file.type.startsWith('image/'))) {
      setError('Selecciona solo archivos de imagen.');
      return;
    }

    setError('');
    setIsProcessingImages(true);
    try {
      const compressedImages = await Promise.all(
        files.map(file => compressImageFile(file, 1600, 0.9))
      );
      setProductImages(current => [...current, ...compressedImages]);
    } catch (imageError) {
      console.error('Could not prepare product images:', imageError);
      setError(imageError instanceof Error ? imageError.message : 'No se pudieron preparar las imágenes.');
    } finally {
      setIsProcessingImages(false);
    }
  };

  const loadUploadedPhotos = async (reset = false) => {
    try {
      setIsLoadingPhotoLibrary(true);
      setError('');
      const page = await listUploadedProductPhotos(reset ? undefined : photoLibraryPageToken || undefined);
      setUploadedPhotos(previous => reset ? page.photos : [...previous, ...page.photos]);
      setPhotoLibraryPageToken(page.nextPageToken || null);
      if (reset) setSelectedUploadedPhotoUrls([]);
      setIsPhotoLibraryOpen(true);
    } catch (photoError) {
      console.error('Could not load Firebase Storage photos:', photoError);
      setError('No se pudieron cargar las fotos de Firebase Storage. Verifica tu acceso e inténtalo de nuevo.');
    } finally {
      setIsLoadingPhotoLibrary(false);
    }
  };

  const addSelectedFirebasePhotos = () => {
    const selectedPhotos = uploadedPhotos
      .filter(photo => selectedUploadedPhotoUrls.includes(photo.url))
      .map(photo => photo.url)
      .filter(url => !productImages.includes(url));
    if (productImages.length + selectedPhotos.length > 10) {
      setError('Puedes agregar hasta 10 fotos por producto.');
      return;
    }
    if (selectedPhotos.length === 0) {
      setError('Selecciona al menos una foto nueva de Firebase Storage.');
      return;
    }
    setProductImages(current => [...current, ...selectedPhotos]);
    setSelectedUploadedPhotoUrls([]);
    setIsPhotoLibraryOpen(false);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving || isProcessingImages) return;
    if (!name.trim()) {
      setError('Por favor ingrese el nombre de la joya.');
      return;
    }
    if (!sku.trim()) {
      setError('Por favor indique un código SKU o referencia.');
      return;
    }
    if (userRole === 'admin' && sellingPrice < costPrice) {
      setError('El precio de venta no debería ser inferior al costo.');
      return;
    }
    if (userRole === 'admin' && (colorVariants.length > 0
      ? colorVariants.some(variant => variant.previousPrice && variant.previousPrice <= variant.sellingPrice)
      : previousPrice > 0 && previousPrice <= sellingPrice)) {
      setError('El precio anterior tiene que ser mayor que el precio de venta. Dejalo en 0 si no hay descuento.');
      return;
    }
    if (colorVariants.some(variant => !variant.color.trim())) {
      setError('Indica el color de cada variante o elimínala antes de guardar.');
      return;
    }
    if (new Set(colorVariants.map(variant => variant.color.trim().toLocaleLowerCase())).size !== colorVariants.length) {
      setError('No repitas el mismo color en las variantes.');
      return;
    }
    if (userRole === 'admin' && colorVariants.some(variant => variant.sellingPrice < costPrice)) {
      setError('El precio de venta de cada color no debería ser inferior al costo.');
      return;
    }

    const newProduct: Product = {
      id: productToEdit ? productToEdit.id : `prod-${Date.now()}`,
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      category,
      material,
      costPrice: Number(costPrice) || 0,
      wholesalePrice: Number(wholesalePrice) || 0,
      sellingPrice: colorVariants[0]?.sellingPrice ?? (Number(sellingPrice) || 0),
      // Solo administradoras: las reglas de Firestore no aceptan este campo de vendedores
      previousPrice: userRole === 'admin' ? (colorVariants.length > 0 ? 0 : previousPrice) : undefined,
      stock: colorVariants.length > 0
        ? colorVariants.reduce((total, variant) => total + Math.max(0, Number(variant.stock) || 0), 0)
        : hasSizes ? sizes.reduce((acc, c) => acc + (Number(c.stock) || 0), 0) : (Number(stock) || 0),
      minStockAlert: Number(minStockAlert) || 0,
      hasSizes,
      sizes: hasSizes ? sizes : undefined,
      colorVariants: colorVariants.length > 0
        ? colorVariants.map(variant => ({
          ...variant,
          color: variant.color.trim(),
          stock: Math.max(0, Number(variant.stock) || 0),
          sellingPrice: Math.max(0, Number(variant.sellingPrice) || 0),
          photos: variant.photos || []
        }))
        : undefined,
      imageUrl: productImages[0] || colorVariants[0]?.photos[0],
      imageUrls: productImages,
      description: description.trim(),
      supplier: supplier.trim(),
      waterproof,
      hypoallergenic,
      createdAt: productToEdit ? productToEdit.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    setIsSaving(true);
    setError('');
    try {
      await onSave(newProduct);
      onClose();
    } catch (saveError) {
      console.error('Could not save product:', saveError);
      setError(saveError instanceof Error
        ? saveError.message
        : 'No se pudo guardar la joya. Verifica la conexión e intenta nuevamente.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="product-modal-title" className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-start sm:items-center justify-center p-2 sm:p-4 overflow-y-auto overscroll-contain">
      <div className="bg-white text-stone-900 rounded-xl shadow-2xl max-w-2xl w-full my-auto sm:my-8 border border-stone-200 overflow-hidden flex flex-col max-h-[calc(100dvh-1rem)] sm:max-h-[calc(100dvh-2rem)]">
        
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 px-4 sm:px-6 py-3 sm:py-4 border-b border-stone-100 bg-stone-50/60">
          <div>
            <h2 id="product-modal-title" className="font-display text-xl font-bold text-stone-900">
              {productToEdit ? 'Editar Joya / Artículo' : 'Registrar Nueva Joya en Inventario'}
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Control de especificaciones, talles, precios de costo y margen de ganancia
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar formulario de joya"
            className="text-stone-400 hover:text-stone-700 p-1.5 rounded-lg hover:bg-stone-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-5 text-sm">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Row 1: SKU & Name */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-stone-700">Código SKU / Ref</label>
                <button
                  type="button"
                  onClick={handleGenerateSku}
                  className="text-[11px] text-amber-700 hover:text-amber-800 underline font-medium"
                >
                  Generar
                </button>
              </div>
              <input
                type="text"
                value={sku}
                onChange={e => setSku(e.target.value)}
                placeholder="Ej: AC-ANI-05"
                className="w-full px-3 py-2 border border-stone-300 rounded-lg font-mono text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none uppercase"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">Nombre o Modelo de la Joya</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Ej: Gargantilla Espiga 40cm Acero Dorado PVD"
                className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none"
                required
              />
            </div>
          </div>

          {/* Row 2: Category & Material */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Categoría</label>
              <select
                value={category}
                onChange={e => {
                  const val = e.target.value as JewelryCategory;
                  setCategory(val);
                  if (val === 'anillos' && colorVariants.length === 0) {
                    setHasSizes(true);
                  }
                }}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none bg-white"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Material / Acabado</label>
              <select
                value={material}
                onChange={e => setMaterial(e.target.value as JewelryMaterial)}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none bg-white"
              >
                {Object.entries(MATERIAL_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 3: Pricing & Margin Calculation */}
          <div className="p-4 bg-stone-50 border border-stone-200/80 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-800 uppercase tracking-wide">
                {userRole === 'admin' ? 'Estructura de Precios (Minorista & Mayorista)' : 'Precio al Público'}
              </span>
              {userRole === 'admin' && (
                <span className="text-xs text-stone-500">Cálculo en tiempo real en ₲</span>
              )}
            </div>

            {userRole === 'admin' ? (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">Costo Compra (₲)</label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-2 text-stone-400 font-mono text-xs">₲</span>
                    <input
                      type="number"
                      min="0"
                      step="500"
                      value={costPrice}
                      onChange={e => setCostPrice(Math.max(0, Number(e.target.value)))}
                      className="w-full pl-6 pr-2 py-1.5 border border-stone-300 rounded-lg font-mono text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">Precio Mayorista (₲)</label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-2 text-stone-400 font-mono text-xs">₲</span>
                    <input
                      type="number"
                      min="0"
                      step="500"
                      value={wholesalePrice}
                      onChange={e => setWholesalePrice(Math.max(0, Number(e.target.value)))}
                      placeholder="Opcional"
                      className="w-full pl-6 pr-2 py-1.5 border border-stone-300 rounded-lg font-mono text-xs text-stone-700 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">Venta Minorista (₲)</label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-2 text-stone-400 font-mono text-xs">₲</span>
                    <input
                      type="number"
                      min="0"
                      step="500"
                      value={sellingPrice}
                      onChange={e => setSellingPrice(Math.max(0, Number(e.target.value)))}
                      className="w-full pl-6 pr-2 py-1.5 border border-stone-300 rounded-lg font-mono text-xs font-bold text-stone-900 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="bg-white p-2 rounded-lg border border-stone-200 flex flex-col justify-center">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-stone-500">Ganancia:</span>
                    <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                      +₲ {profitAmount.toLocaleString('es-PY')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] mt-0.5">
                    <span className="text-stone-500">Margen:</span>
                    <span className="font-mono font-bold text-amber-700 tabular-nums">
                      {marginPercent}%
                    </span>
                  </div>
                </div>
                {colorVariants.length === 0 && (
                  <div className="sm:col-span-4">
                    <label htmlFor="product-previous-price" className="block text-[11px] font-medium text-stone-600 mb-1">
                      Precio anterior (₲) · solo si está en descuento
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="relative w-40">
                        <span className="absolute left-2.5 top-2 text-stone-400 font-mono text-xs">₲</span>
                        <input
                          id="product-previous-price"
                          type="number"
                          min="0"
                          step="500"
                          value={previousPrice}
                          onChange={e => setPreviousPrice(Math.max(0, Number(e.target.value) || 0))}
                          className="w-full pl-6 pr-2 py-1.5 border border-stone-300 rounded-lg font-mono text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none"
                        />
                      </div>
                      <span className="text-[11px] text-stone-500">
                        {previousPrice > sellingPrice
                          ? `En la web: ₲ ${previousPrice.toLocaleString('es-PY')} tachado y ₲ ${sellingPrice.toLocaleString('es-PY')} (-${Math.round((1 - sellingPrice / previousPrice) * 100)}%)`
                          : 'Dejalo en 0 si no hay descuento.'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Precio de Venta al Mostrador (₲)</label>
                <div className="relative max-w-xs">
                  <span className="absolute left-3 top-2 text-stone-400 font-mono text-xs">₲</span>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={sellingPrice}
                    onChange={e => setSellingPrice(Math.max(0, Number(e.target.value)))}
                    className="w-full pl-7 pr-3 py-1.5 border border-stone-300 rounded-lg font-mono text-xs font-bold text-stone-900 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none"
                    required
                  />
                </div>
                <p className="text-[11px] text-stone-400 mt-1">
                  Precio visible para clientes y venta en caja
                </p>
              </div>
            )}
          </div>

          {!hasSizes && (
            <section className="p-4 border border-amber-200 bg-amber-50/50 rounded-xl space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs font-bold text-stone-800">Colores y existencias</h3>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    Cada color tendrá su propio stock y precio. Podrás agregar sus fotos desde el botón de cámara del inventario.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddColorVariant}
                  className="shrink-0 px-3 py-2 rounded-lg bg-stone-900 text-amber-100 text-xs font-semibold"
                >
                  + Agregar color
                </button>
              </div>
              {colorVariants.length > 0 && (
                <div className="space-y-2">
                  {colorVariants.map((variant, index) => (
                    <div key={variant.id} className={`grid grid-cols-1 ${userRole === 'admin' ? 'sm:grid-cols-[1fr_80px_120px_120px_auto]' : 'sm:grid-cols-[1fr_100px_140px_auto]'} gap-2 items-end bg-white p-3 rounded-lg border border-stone-200`}>
                      <label className="text-[11px] font-medium text-stone-600">
                        Color {index + 1}
                        <input
                          value={variant.color}
                          onChange={event => updateColorVariant(variant.id, { color: event.target.value })}
                          placeholder="Ej.: Dorado"
                          className="mt-1 w-full px-2.5 py-2 border border-stone-300 rounded-lg text-xs"
                          maxLength={40}
                          required
                        />
                      </label>
                      <label className="text-[11px] font-medium text-stone-600">
                        Stock
                        <input
                          type="number"
                          min="0"
                          value={variant.stock}
                          onChange={event => updateColorVariant(variant.id, { stock: Math.max(0, Number(event.target.value) || 0) })}
                          className="mt-1 w-full px-2.5 py-2 border border-stone-300 rounded-lg text-xs font-mono"
                        />
                      </label>
                      <label className="text-[11px] font-medium text-stone-600">
                        Precio venta (₲)
                        <input
                          type="number"
                          min="0"
                          value={variant.sellingPrice}
                          onChange={event => updateColorVariant(variant.id, { sellingPrice: Math.max(0, Number(event.target.value) || 0) })}
                          className="mt-1 w-full px-2.5 py-2 border border-stone-300 rounded-lg text-xs font-mono"
                        />
                      </label>
                      {userRole === 'admin' && (
                        <label className="text-[11px] font-medium text-stone-600">
                          Precio anterior (₲)
                          <input
                            type="number"
                            min="0"
                            value={variant.previousPrice || 0}
                            onChange={event => updateColorVariant(variant.id, { previousPrice: Math.max(0, Number(event.target.value) || 0) })}
                            className="mt-1 w-full px-2.5 py-2 border border-stone-300 rounded-lg text-xs font-mono"
                          />
                        </label>
                      )}
                      <button
                        type="button"
                        onClick={() => setColorVariants(prev => prev.filter(item => item.id !== variant.id))}
                        className="h-9 px-3 rounded-lg text-rose-700 bg-rose-50 hover:bg-rose-100 text-xs font-semibold"
                        aria-label={`Quitar color ${variant.color || index + 1}`}
                      >
                        Quitar
                      </button>
                    </div>
                  ))}
                  <p className="text-[11px] font-semibold text-stone-600">
                    Stock total de colores: {colorVariants.reduce((total, variant) => total + (Number(variant.stock) || 0), 0)}
                  </p>
                </div>
              )}
            </section>
          )}

          {/* Row 4: Sizes Toggle & Stock */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasSizes}
                  onChange={e => setHasSizes(e.target.checked)}
                  disabled={colorVariants.length > 0}
                  className="rounded text-amber-600 focus:ring-amber-500"
                />
                <span className="text-xs font-semibold text-stone-800">
                  ¿Este artículo tiene talles o medidas individuales? (Ej: Anillos 15 a 21)
                </span>
              </label>
            </div>

            {hasSizes ? (
              <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg space-y-2">
                <p className="text-[11px] text-stone-500">
                  Ingresa las unidades disponibles por cada número de talle. El stock total se calcula automáticamente:
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {sizes.map(s => (
                    <div key={s.size} className="bg-white p-2 rounded border border-stone-200 text-center">
                      <span className="block text-[11px] font-bold text-stone-600">Talle {s.size}</span>
                      <input
                        type="number"
                        min="0"
                        value={s.stock}
                        onChange={e => handleSizeStockChange(s.size, parseInt(e.target.value) || 0)}
                        className="w-full text-center mt-1 py-1 border border-stone-200 rounded text-xs font-mono font-semibold"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : colorVariants.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <span className="block text-xs font-semibold text-stone-700">Stock total por color</span>
                  <span className="font-mono text-lg font-bold text-stone-900">
                    {colorVariants.reduce((total, variant) => total + (Number(variant.stock) || 0), 0)} unidades
                  </span>
                </div>
                <label className="block text-xs font-semibold text-stone-700">
                  Alerta de Stock Mínimo (Umbral)
                  <input
                    type="number"
                    min="0"
                    value={minStockAlert}
                    onChange={e => setMinStockAlert(Math.max(0, parseInt(e.target.value) || 0))}
                    className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg font-mono text-xs"
                    required
                  />
                </label>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Stock Total en Tienda
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stock}
                    onChange={e => setStock(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg font-mono text-xs font-semibold focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Alerta de Stock Mínimo (Umbral)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={minStockAlert}
                    onChange={e => setMinStockAlert(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg font-mono text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none"
                    required
                  />
                  <span className="text-[10px] text-stone-500 mt-0.5 block">
                    Avisar cuando queden {minStockAlert} unidades o menos
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Row 5: Product Features & Supplier */}
          <div className="grid grid-cols-1 gap-4 pt-1">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Proveedor / Mayorista</label>
              <input
                type="text"
                value={supplier}
                onChange={e => setSupplier(e.target.value)}
                placeholder="Ej: Distribuidora Nova Joyas"
                className="w-full px-3 py-2 border border-stone-300 rounded-lg text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700">Fotos del producto</label>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    Agrega fotos para reconocer el artículo mientras completas sus datos.
                  </p>
                </div>
                <label className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  isProcessingImages
                    ? 'cursor-wait border-stone-200 bg-stone-100 text-stone-400'
                    : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                }`}>
                  <Camera className="h-4 w-4" />
                  {isProcessingImages ? 'Preparando...' : 'Agregar fotos'}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={isProcessingImages || isSaving || productImages.length >= 10}
                    onChange={event => void handleSelectImages(event)}
                    className="sr-only"
                  />
                </label>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void loadUploadedPhotos(true)}
                  disabled={isLoadingPhotoLibrary || isSaving || productImages.length >= 10}
                  className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-50 disabled:cursor-wait disabled:opacity-50"
                >
                  {isLoadingPhotoLibrary
                    ? <Loader2 className="h-4 w-4 animate-spin" />
                    : <ImageIcon className="h-4 w-4" />}
                  Elegir de Firebase Storage
                </button>
                {isPhotoLibraryOpen && (
                  <button
                    type="button"
                    onClick={() => setIsPhotoLibraryOpen(false)}
                    className="px-2 py-2 text-xs text-stone-500 hover:text-stone-800"
                  >
                    Cerrar galería
                  </button>
                )}
              </div>
              {isPhotoLibraryOpen && (
                <div className="mt-3 space-y-3 rounded-lg border border-stone-200 bg-stone-50 p-3">
                  <p className="text-xs text-stone-600">
                    Selecciona fotos ya cargadas en Firebase Storage para este producto.
                  </p>
                  {isLoadingPhotoLibrary && uploadedPhotos.length === 0 ? (
                    <div className="flex items-center justify-center gap-2 py-8 text-xs text-stone-500">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Cargando fotos...
                    </div>
                  ) : uploadedPhotos.length > 0 ? (
                    <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
                      {uploadedPhotos.map(photo => {
                        const selected = selectedUploadedPhotoUrls.includes(photo.url);
                        return (
                          <button
                            key={photo.url}
                            type="button"
                            onClick={() => setSelectedUploadedPhotoUrls(current =>
                              selected
                                ? current.filter(url => url !== photo.url)
                                : [...current, photo.url]
                            )}
                            aria-pressed={selected}
                            title={photo.name}
                            className={`relative aspect-square overflow-hidden rounded-lg border-2 bg-white ${
                              selected ? 'border-amber-600 ring-2 ring-amber-200' : 'border-transparent hover:border-stone-300'
                            }`}
                          >
                            <img src={photo.url} alt={photo.name} className="h-full w-full object-cover" loading="lazy" />
                            {selected && (
                              <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-700 text-white">
                                <Check className="h-3 w-3" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="py-4 text-center text-xs text-stone-500">
                      No se encontraron fotos compatibles en la carpeta principal de Firebase Storage.
                    </p>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    {photoLibraryPageToken && (
                      <button
                        type="button"
                        onClick={() => void loadUploadedPhotos()}
                        disabled={isLoadingPhotoLibrary}
                        className="rounded-lg px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-200 disabled:opacity-50"
                      >
                        Cargar más fotos
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={addSelectedFirebasePhotos}
                      disabled={selectedUploadedPhotoUrls.length === 0 || isLoadingPhotoLibrary}
                      className="ml-auto rounded-lg bg-amber-800 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                      Agregar seleccionadas ({selectedUploadedPhotoUrls.length})
                    </button>
                  </div>
                </div>
              )}
              {productImages.length > 0 ? (
                <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">
                  {productImages.map((image, index) => (
                    <div key={`${index}-${image.slice(0, 32)}`} className="group relative aspect-square overflow-hidden rounded-lg border border-stone-200 bg-stone-50">
                      <img src={image} alt={`Foto ${index + 1} del producto`} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setProductImages(current => current.filter((_, imageIndex) => imageIndex !== index))}
                        disabled={isSaving}
                        aria-label={`Quitar foto ${index + 1}`}
                        className="absolute right-1 top-1 rounded-md bg-white/95 p-1.5 text-rose-700 shadow-sm transition-colors hover:bg-rose-50 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-3 flex min-h-24 items-center justify-center rounded-lg border border-dashed border-stone-300 bg-stone-50 text-xs text-stone-400">
                  Todavía no agregaste fotos
                </div>
              )}
            </div>
          </div>

          {/* Properties Checkbox */}
          <div className="flex items-center gap-6 pt-1 text-xs text-stone-700">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={waterproof}
                onChange={e => setWaterproof(e.target.checked)}
                className="rounded text-amber-600 focus:ring-amber-500"
              />
              <span>Waterproof (Resistente al agua/piscina)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={hypoallergenic}
                onChange={e => setHypoallergenic(e.target.checked)}
                className="rounded text-amber-600 focus:ring-amber-500"
              />
              <span>Hipoalergénico (Acero quirúrgico certificado)</span>
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving || isProcessingImages}
              className="px-4 py-2 text-xs font-medium text-stone-600 hover:text-stone-800 rounded-lg hover:bg-stone-100 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving || isProcessingImages}
              className="px-5 py-2 text-xs font-semibold tracking-wide bg-stone-900 text-amber-100 hover:bg-stone-800 rounded-lg transition-colors shadow-sm flex items-center gap-2 disabled:cursor-wait disabled:opacity-60"
            >
              <Check className="w-4 h-4" />
              <span>{isSaving ? 'Guardando...' : productToEdit ? 'Guardar Cambios' : 'Registrar Joya'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
