import React, { useState, useEffect, useRef } from 'react';
import { X, Sparkles, Check, AlertCircle, Camera, Image as ImageIcon, Trash2, Loader2 } from 'lucide-react';
import { Product, JewelryCategory, JewelryMaterial, RingSizeStock, CATEGORY_LABELS, MATERIAL_LABELS, UserRole } from '../types/jewelry';
import { compressImageFile } from '../utils/imageCompressor';

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (product: Product) => void;
  productToEdit?: Product | null;
  defaultMinStock: number;
  userRole?: UserRole;
}

const DEFAULT_SIZES = ['15', '16', '17', '18', '19', '20'];

export const ProductModal: React.FC<ProductModalProps> = ({
  isOpen,
  onClose,
  onSave,
  productToEdit,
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
  const [stock, setStock] = useState<number>(5);
  const [minStockAlert, setMinStockAlert] = useState<number>(defaultMinStock);
  const [hasSizes, setHasSizes] = useState<boolean>(false);
  const [sizes, setSizes] = useState<RingSizeStock[]>(
    DEFAULT_SIZES.map(s => ({ size: s, stock: 1 }))
  );
  const [imageUrl, setImageUrl] = useState('');
  const [isCompressingImg, setIsCompressingImg] = useState(false);
  const [description, setDescription] = useState('');
  const [supplier, setSupplier] = useState('');
  const [waterproof, setWaterproof] = useState(true);
  const [hypoallergenic, setHypoallergenic] = useState(true);
  const [error, setError] = useState('');

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsCompressingImg(true);
      const compressed = await compressImageFile(file, 800, 0.82);
      setImageUrl(compressed);
    } catch (err) {
      console.error('Error procesando imagen', err);
      alert('No se pudo procesar la imagen seleccionada');
    } finally {
      setIsCompressingImg(false);
      e.target.value = '';
    }
  };

  useEffect(() => {
    if (productToEdit) {
      setSku(productToEdit.sku);
      setName(productToEdit.name);
      setCategory(productToEdit.category);
      setMaterial(productToEdit.material);
      setCostPrice(productToEdit.costPrice);
      setWholesalePrice(productToEdit.wholesalePrice || 0);
      setSellingPrice(productToEdit.sellingPrice);
      setStock(productToEdit.stock);
      setMinStockAlert(productToEdit.minStockAlert);
      setHasSizes(productToEdit.hasSizes);
      setSizes(productToEdit.sizes && productToEdit.sizes.length > 0 
        ? productToEdit.sizes 
        : DEFAULT_SIZES.map(s => ({ size: s, stock: 0 }))
      );
      setImageUrl(productToEdit.imageUrl || '');
      setDescription(productToEdit.description || '');
      setSupplier(productToEdit.supplier || '');
      setWaterproof(productToEdit.waterproof ?? true);
      setHypoallergenic(productToEdit.hypoallergenic ?? true);
    } else {
      // Default new product
      setSku(`JOY-${Date.now().toString().slice(-4)}`);
      setName('');
      setCategory('anillos');
      setMaterial('acero_quirurgico_316l');
      setCostPrice(25000);
      setWholesalePrice(45000);
      setSellingPrice(65000);
      setStock(5);
      setMinStockAlert(defaultMinStock);
      setHasSizes(false);
      setSizes(DEFAULT_SIZES.map(s => ({ size: s, stock: 1 })));
      setImageUrl('');
      setDescription('');
      setSupplier('Distribuidora Joyas');
      setWaterproof(true);
      setHypoallergenic(true);
    }
    setError('');
  }, [productToEdit, isOpen, defaultMinStock]);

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

  const handleGenerateSku = () => {
    const catCode = category.slice(0, 3).toUpperCase();
    const matCode = material.includes('dorado') ? 'DOR' : material.includes('rose') ? 'ROS' : 'ACE';
    const rand = Math.floor(100 + Math.random() * 900);
    setSku(`${matCode}-${catCode}-${rand}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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

    const newProduct: Product = {
      id: productToEdit ? productToEdit.id : `prod-${Date.now()}`,
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      category,
      material,
      costPrice: Number(costPrice) || 0,
      wholesalePrice: Number(wholesalePrice) || 0,
      sellingPrice: Number(sellingPrice) || 0,
      stock: hasSizes ? sizes.reduce((acc, c) => acc + (Number(c.stock) || 0), 0) : (Number(stock) || 0),
      minStockAlert: Number(minStockAlert) || 0,
      hasSizes,
      sizes: hasSizes ? sizes : undefined,
      imageUrl: imageUrl.trim() || '/src/assets/images/joyas_anillos_acero_1793021293877.jpg',
      description: description.trim(),
      supplier: supplier.trim(),
      waterproof,
      hypoallergenic,
      createdAt: productToEdit ? productToEdit.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    onSave(newProduct);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white text-stone-900 rounded-xl shadow-2xl max-w-2xl w-full my-8 border border-stone-200 overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-stone-50/60">
          <div>
            <h2 className="font-display text-xl font-bold text-stone-900">
              {productToEdit ? 'Editar Joya / Artículo' : 'Registrar Nueva Joya en Inventario'}
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Control de especificaciones, talles, precios de costo y margen de ganancia
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-stone-700 p-1.5 rounded-lg hover:bg-stone-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 text-sm">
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
                  if (val === 'anillos') {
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

          {/* Row 4: Sizes Toggle & Stock */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasSizes}
                  onChange={e => setHasSizes(e.target.checked)}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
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

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-stone-700">Foto de la Joya (Cámara o Galería)</label>
              
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                {/* Thumbnail preview */}
                <div className="w-16 h-16 rounded-xl bg-stone-100 border border-stone-300 overflow-hidden shrink-0 relative group">
                  {imageUrl ? (
                    <>
                      <img src={imageUrl} alt="Vista previa" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImageUrl('')}
                        title="Quitar foto"
                        className="absolute inset-0 bg-stone-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-rose-300 hover:text-rose-100"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 p-1 text-center">
                      <Camera className="w-5 h-5 text-stone-300" />
                      <span className="text-[9px] text-stone-400 mt-0.5">Sin foto</span>
                    </div>
                  )}

                  {isCompressingImg && (
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-xs flex items-center justify-center">
                      <Loader2 className="w-4 h-4 text-amber-700 animate-spin" />
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Hidden inputs */}
                    <input
                      ref={cameraInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleImageFile}
                      className="hidden"
                    />
                    <input
                      ref={galleryInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageFile}
                      className="hidden"
                    />

                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      disabled={isCompressingImg}
                      className="px-3 py-1.5 bg-stone-900 text-amber-300 hover:bg-stone-800 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-2xs"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Tomar con Cámara</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      disabled={isCompressingImg}
                      className="px-3 py-1.5 bg-stone-100 text-stone-700 hover:bg-stone-200 border border-stone-200 rounded-lg text-xs font-medium flex items-center gap-1.5"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-stone-500" />
                      <span>Galería Celular / PC</span>
                    </button>

                    {imageUrl && (
                      <button
                        type="button"
                        onClick={() => setImageUrl('')}
                        className="px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-medium flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Quitar</span>
                      </button>
                    )}
                  </div>

                  <p className="text-[11px] text-stone-500">
                    Las fotos tomadas con el celular se comprimen automáticamente para no saturar memoria.
                  </p>
                </div>
              </div>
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
              className="px-4 py-2 text-xs font-medium text-stone-600 hover:text-stone-800 rounded-lg hover:bg-stone-100 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold tracking-wide bg-stone-900 text-amber-100 hover:bg-stone-800 rounded-lg transition-colors shadow-sm flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>{productToEdit ? 'Guardar Cambios' : 'Registrar Joya'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
