import React, { useState, useRef } from 'react';
import { X, Camera, Image as ImageIcon, Trash2, Check, ArrowRight, ArrowLeft, Loader2, Sparkles, Tag } from 'lucide-react';
import { Product, CATEGORY_LABELS, MATERIAL_LABELS } from '../types/jewelry';
import { compressImageFile } from '../utils/imageCompressor';

interface JewelryPhotoModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  products: Product[];
  onSavePhoto: (productId: string, imageUrl: string) => void;
  onSelectProduct: (product: Product) => void;
}

export const JewelryPhotoModal: React.FC<JewelryPhotoModalProps> = ({
  isOpen,
  onClose,
  product,
  products,
  onSavePhoto,
  onSelectProduct
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState('');

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  // Sync preview when product changes
  React.useEffect(() => {
    if (product) {
      setPreviewUrl(product.imageUrl || '');
      setSuccessMsg('');
    }
  }, [product]);

  if (!isOpen || !product) return null;

  // Find next and previous products without photos for fast sequential capture
  const pendingPhotoProducts = products.filter(p => !p.imageUrl);
  const currentIdxInAll = products.findIndex(p => p.id === product.id);
  const nextPendingProduct = products.find((p, idx) => idx > currentIdxInAll && !p.imageUrl) 
    || products.find(p => p.id !== product.id && !p.imageUrl);

  const prevProduct = currentIdxInAll > 0 ? products[currentIdxInAll - 1] : null;
  const nextProduct = currentIdxInAll < products.length - 1 ? products[currentIdxInAll + 1] : null;

  const handleFileSelected = async (file: File) => {
    try {
      setIsProcessing(true);
      setSuccessMsg('');
      const compressed = await compressImageFile(file, 800, 0.82);
      setPreviewUrl(compressed);
      // Auto-save immediately so user never loses their snapshot
      onSavePhoto(product.id, compressed);
      setSuccessMsg('¡Foto guardada correctamente!');
      setTimeout(() => setSuccessMsg(''), 2500);
    } catch (err) {
      console.error('Error compressing image:', err);
      alert('Hubo un problema al procesar la foto. Intenta nuevamente.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCameraChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelected(file);
    }
    // reset input so the same file or retake triggers onChange
    e.target.value = '';
  };

  const handleRemovePhoto = () => {
    if (confirm('¿Deseas quitar la foto de esta joya?')) {
      setPreviewUrl('');
      onSavePhoto(product.id, '');
      setSuccessMsg('Foto eliminada');
      setTimeout(() => setSuccessMsg(''), 2000);
    }
  };

  const handleSaveAndNext = () => {
    if (nextPendingProduct) {
      onSelectProduct(nextPendingProduct);
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-stone-200 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-stone-900 text-white">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-amber-400" />
            <h2 className="font-semibold text-sm tracking-wide">
              Fotografía de Joya
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Product Details Header */}
        <div className="px-5 py-3.5 bg-stone-50 border-b border-stone-200 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono text-stone-500 mb-0.5">
              <span className="font-bold text-stone-800">{product.sku}</span>
              <span aria-hidden="true">·</span>
              <span>{CATEGORY_LABELS[product.category]}</span>
              <span aria-hidden="true">·</span>
              <span>{MATERIAL_LABELS[product.material]}</span>
            </div>
            <h3 className="font-semibold text-stone-900 text-sm leading-snug">
              {product.name}
            </h3>
          </div>
          
          <div className="shrink-0 text-right">
            <span className="text-[10px] uppercase font-mono block text-stone-400">Stock</span>
            <span className="text-xs font-mono font-bold text-stone-800 tabular-nums">
              {product.stock} unid.
            </span>
          </div>
        </div>

        {/* Image Preview / Capture Area */}
        <div className="p-5 space-y-4">
          <div className="relative aspect-4/3 sm:aspect-16/10 rounded-xl bg-stone-100 border-2 border-dashed border-stone-300 overflow-hidden flex flex-col items-center justify-center group">
            {previewUrl ? (
              <>
                <img
                  src={previewUrl}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain bg-stone-950/5"
                />
                <div className="absolute inset-0 bg-stone-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 p-4">
                  <button
                    onClick={() => cameraInputRef.current?.click()}
                    className="px-3.5 py-2 bg-white text-stone-900 rounded-lg text-xs font-semibold shadow-md hover:bg-stone-100 flex items-center gap-1.5"
                  >
                    <Camera className="w-3.5 h-3.5 text-amber-600" />
                    <span>Volver a tomar</span>
                  </button>
                  <button
                    onClick={handleRemovePhoto}
                    className="px-3 py-2 bg-rose-600 text-white rounded-lg text-xs font-semibold shadow-md hover:bg-rose-700 flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Quitar</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center p-6 space-y-2">
                <div className="w-14 h-14 mx-auto rounded-full bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
                  <Camera className="w-7 h-7" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-stone-800">
                    Sin foto asignada
                  </p>
                  <p className="text-xs text-stone-500 max-w-xs mx-auto mt-0.5">
                    Toma una foto clara de la joya con buena luz usando la cámara de tu celular.
                  </p>
                </div>
              </div>
            )}

            {isProcessing && (
              <div className="absolute inset-0 bg-white/80 backdrop-blur-xs flex flex-col items-center justify-center gap-2">
                <Loader2 className="w-8 h-8 text-amber-700 animate-spin" />
                <span className="text-xs font-semibold text-stone-700">
                  Optimizando y comprimiendo foto...
                </span>
              </div>
            )}
          </div>

          {/* Success banner */}
          {successMsg && (
            <div className="px-3 py-2 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Action Buttons for Mobile Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Hidden native inputs */}
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleCameraChange}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleCameraChange}
              className="hidden"
            />

            {/* Direct Camera Button (Mobile Primary) */}
            <button
              onClick={() => cameraInputRef.current?.click()}
              disabled={isProcessing}
              className="w-full py-3 px-4 bg-stone-900 text-amber-300 hover:bg-stone-800 active:scale-98 rounded-xl font-bold text-xs shadow-sm flex items-center justify-center gap-2 transition-all"
            >
              <Camera className="w-4 h-4 text-amber-400" />
              <span>📸 Tomar Foto con Cámara</span>
            </button>

            {/* Gallery Upload Button */}
            <button
              onClick={() => galleryInputRef.current?.click()}
              disabled={isProcessing}
              className="w-full py-3 px-4 bg-stone-100 text-stone-800 hover:bg-stone-200 active:scale-98 rounded-xl font-semibold text-xs border border-stone-200 flex items-center justify-center gap-2 transition-all"
            >
              <ImageIcon className="w-4 h-4 text-stone-600" />
              <span>🖼️ Elegir de Galería</span>
            </button>
          </div>

          {/* Sequential navigation bar for rapid catalog photography */}
          <div className="pt-2 border-t border-stone-200 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 text-stone-500">
              <button
                disabled={!prevProduct}
                onClick={() => prevProduct && onSelectProduct(prevProduct)}
                className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-100 disabled:opacity-40 disabled:hover:bg-transparent"
                title="Joya anterior"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-mono tabular-nums">
                {currentIdxInAll + 1} de {products.length}
              </span>
              <button
                disabled={!nextProduct}
                onClick={() => nextProduct && onSelectProduct(nextProduct)}
                className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-100 disabled:opacity-40 disabled:hover:bg-transparent"
                title="Siguiente joya"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {nextPendingProduct ? (
              <button
                onClick={handleSaveAndNext}
                className="px-3.5 py-1.5 bg-amber-800 text-white hover:bg-amber-700 rounded-lg font-medium text-xs flex items-center gap-1.5 shadow-2xs"
              >
                <span>Siguiente sin foto ({pendingPhotoProducts.length} pendientes)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={onClose}
                className="px-3.5 py-1.5 bg-stone-900 text-white hover:bg-stone-800 rounded-lg font-medium text-xs"
              >
                Listo / Cerrar
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
