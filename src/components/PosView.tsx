import React, { useState, useMemo } from 'react';
import { 
  Search, Plus, Minus, Trash2, ShoppingBag, CreditCard, 
  Banknote, ArrowRightLeft, DollarSign, Sparkles, Check, 
  AlertCircle, Tag, User, Phone, CheckCircle2
} from 'lucide-react';
import { Product, Sale, SaleItem, PaymentMethod, CATEGORY_LABELS, MATERIAL_LABELS, PAYMENT_LABELS, UserRole } from '../types/jewelry';
import { formatMoney, StoreSettings } from '../utils/storage';

interface PosViewProps {
  products: Product[];
  userRole: UserRole;
  onCompleteSale: (sale: Sale, updatedProducts: Product[]) => Promise<void>;
  settings: StoreSettings;
}

export const PosView: React.FC<PosViewProps> = ({
  products,
  userRole,
  onCompleteSale,
  settings
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  // Cart State
  const [priceTier, setPriceTier] = useState<'minorista' | 'mayorista'>('minorista');
  const [cart, setCart] = useState<SaleItem[]>([]);
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('efectivo');
  
  // Payment Details
  const [cashGiven, setCashGiven] = useState<string>('');
  const [transferRef, setTransferRef] = useState<string>('');
  const [cardInstallments, setCardInstallments] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mixedCash, setMixedCash] = useState<string>('');
  const [mixedTransfer, setMixedTransfer] = useState<string>('');

  // Customer Details
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  // Ring size selection modal or temp state
  const [sizePickerProduct, setSizePickerProduct] = useState<Product | null>(null);

  const handleSwitchPriceTier = (newTier: 'minorista' | 'mayorista') => {
    setPriceTier(newTier);
    if (cart.length > 0) {
      setCart(prev => prev.map(item => {
        const prod = products.find(p => p.id === item.productId);
        if (!prod) return item;
        const colorVariant = prod.colorVariants?.find(variant => variant.id === item.colorVariantId);
        const newUnitPrice = newTier === 'mayorista' && prod.wholesalePrice && prod.wholesalePrice > 0
          ? prod.wholesalePrice
          : colorVariant?.sellingPrice ?? prod.sellingPrice;
        return {
          ...item,
          unitPrice: newUnitPrice,
          subtotal: item.quantity * newUnitPrice
        };
      }));
    }
  };

  // Filter available products
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchSearch = 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCat = selectedCategory === 'all' || p.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [products, searchQuery, selectedCategory]);

  // Cart Calculations
  const cartSubtotal = useMemo(() => {
    return cart.reduce((acc, item) => acc + item.subtotal, 0);
  }, [cart]);

  const calculatedDiscount = useMemo(() => {
    if (discountPercent > 0) {
      return (cartSubtotal * discountPercent) / 100;
    }
    return Math.min(cartSubtotal, discountAmount);
  }, [cartSubtotal, discountPercent, discountAmount]);

  const cartTotal = Math.max(0, cartSubtotal - calculatedDiscount);

  const cartCostTotal = useMemo(() => {
    return cart.reduce((acc, item) => acc + (item.unitCost * item.quantity), 0);
  }, [cart]);

  const estimatedProfit = cartTotal - cartCostTotal;
  const estimatedMargin = cartTotal > 0 ? ((estimatedProfit / cartTotal) * 100).toFixed(0) : '0';

  // Cash change calculation
  const cashNum = parseFloat(cashGiven) || 0;
  const changeDue = Math.max(0, cashNum - cartTotal);

  // Add product to cart
  const handleAddToCart = (product: Product, size?: string, colorVariantId?: string) => {
    if (product.colorVariants?.length && !colorVariantId) {
      setSizePickerProduct(product);
      return;
    }

    // If product has sizes and none passed, open size picker
    if (product.hasSizes && product.sizes && !size) {
      setSizePickerProduct(product);
      return;
    }

    // Determine current stock limit
    const colorVariant = product.colorVariants?.find(variant => variant.id === colorVariantId);
    let availableStock = colorVariant?.stock ?? product.stock;
    if (size && product.sizes) {
      const sizeObj = product.sizes.find(s => s.size === size);
      availableStock = sizeObj ? sizeObj.stock : 0;
    }

    if (availableStock <= 0) return;

    setCart(prev => {
      const existingIdx = prev.findIndex(item => 
        item.productId === product.id
        && (size ? item.size === size : !item.size)
        && (colorVariantId ? item.colorVariantId === colorVariantId : !item.colorVariantId)
      );

      if (existingIdx > -1) {
        const existing = prev[existingIdx];
        if (existing.quantity >= availableStock) {
          // Limit reached
          return prev;
        }
        const updated = [...prev];
        const newQty = existing.quantity + 1;
        updated[existingIdx] = {
          ...existing,
          quantity: newQty,
          subtotal: newQty * existing.unitPrice
        };
        return updated;
      } else {
        const activePrice = (priceTier === 'mayorista' && product.wholesalePrice && product.wholesalePrice > 0)
          ? product.wholesalePrice
          : colorVariant?.sellingPrice ?? product.sellingPrice;

        const newItem: SaleItem = {
          productId: product.id,
          sku: product.sku,
          productName: product.name,
          category: product.category,
          material: product.material,
          unitCost: product.costPrice,
          unitPrice: activePrice,
          quantity: 1,
          size: size,
          colorVariantId: colorVariant?.id,
          color: colorVariant?.color,
          subtotal: activePrice
        };
        return [...prev, newItem];
      }
    });

    if (sizePickerProduct) {
      setSizePickerProduct(null);
    }
  };

  const handleUpdateQuantity = (index: number, newQty: number) => {
    if (newQty <= 0) {
      handleRemoveItem(index);
      return;
    }

    const item = cart[index];
    const originalProd = products.find(p => p.id === item.productId);
    if (!originalProd) return;

    let maxStock = originalProd.stock;
    const colorVariant = originalProd.colorVariants?.find(variant => variant.id === item.colorVariantId);
    if (colorVariant) maxStock = colorVariant.stock;
    if (item.size && originalProd.sizes) {
      const sizeObj = originalProd.sizes.find(s => s.size === item.size);
      if (sizeObj) maxStock = sizeObj.stock;
    }

    if (newQty > maxStock) return;

    setCart(prev => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        quantity: newQty,
        subtotal: newQty * updated[index].unitPrice
      };
      return updated;
    });
  };

  const handleRemoveItem = (index: number) => {
    setCart(prev => prev.filter((_, i) => i !== index));
  };

  const handleClearCart = () => {
    setCart([]);
    setDiscountPercent(0);
    setDiscountAmount(0);
    setCashGiven('');
    setTransferRef('');
    setCustomerName('');
    setCustomerPhone('');
  };

  // Submit Sale
  const handleFinalizeSale = async () => {
    if (cart.length === 0 || isSubmitting) return;

    // Check cash amount if cash payment
    if (paymentMethod === 'efectivo' && cashNum > 0 && cashNum < cartTotal) {
      alert('El monto en efectivo ingresado es menor al total a cobrar.');
      return;
    }

    const ticketNumber = `TK-${Math.floor(1000 + Math.random() * 9000)}`;

    const newSale: Sale = {
      id: `sale-${Date.now()}`,
      ticketNumber,
      date: new Date().toISOString(),
      items: [...cart],
      subtotal: cartSubtotal,
      discountTotal: calculatedDiscount,
      total: cartTotal,
      costTotal: cartCostTotal,
      netProfit: estimatedProfit,
      priceTier: userRole === 'admin' ? priceTier : 'minorista',
      paymentMethod,
      paymentDetails: {
        cashAmount: paymentMethod === 'efectivo' ? (cashNum || cartTotal) : undefined,
        changeGiven: paymentMethod === 'efectivo' ? changeDue : undefined,
        transferReference: transferRef.trim() || undefined,
        cardInstallments: paymentMethod === 'tarjeta_credito' ? cardInstallments : undefined,
        cardAmount: paymentMethod === 'tarjeta_debito' || paymentMethod === 'tarjeta_credito' ? cartTotal : undefined
      },
      customerName: customerName.trim() || undefined,
      customerPhone: customerPhone.trim() || undefined,
      status: 'completada'
    };

    // Calculate updated products stock
    const updatedProducts = products.map(prod => {
      const cartItemsForThis = cart.filter(ci => ci.productId === prod.id);
      if (cartItemsForThis.length === 0) return prod;

      const totalDeducted = cartItemsForThis.reduce((acc, ci) => acc + ci.quantity, 0);
      const newStock = Math.max(0, prod.stock - totalDeducted);

      let newSizes = prod.sizes;
      if (prod.hasSizes && prod.sizes) {
        newSizes = prod.sizes.map(s => {
          const itemForSize = cartItemsForThis.find(ci => ci.size === s.size);
          if (itemForSize) {
            return { ...s, stock: Math.max(0, s.stock - itemForSize.quantity) };
          }
          return s;
        });
      }

      return {
        ...prod,
        stock: newStock,
        sizes: newSizes,
        updatedAt: new Date().toISOString()
      };
    });

    setIsSubmitting(true);
    try {
      await onCompleteSale(newSale, updatedProducts);
      handleClearCart();
    } catch (error) {
      console.error('Sale submission failed:', error);
      alert('No se pudo registrar la venta. Revisa el stock y la conexión antes de intentarlo nuevamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      
      {/* Top Banner & Quick Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
            Punto de Venta (POS)
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Registro rápido de ventas de mostrador con descuento de stock inmediato y comprobantes
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {userRole === 'admin' && (
            <div className="flex items-center bg-stone-100 p-1 rounded-lg border border-stone-200 text-xs">
            <button
              type="button"
              onClick={() => handleSwitchPriceTier('minorista')}
              className={`px-3 py-1 rounded-md font-semibold transition-colors ${
                priceTier === 'minorista' 
                  ? 'bg-stone-900 text-amber-100 shadow-2xs' 
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Minorista (Público)
            </button>
            <button
              type="button"
              onClick={() => handleSwitchPriceTier('mayorista')}
              className={`px-3 py-1 rounded-md font-semibold transition-colors ${
                priceTier === 'mayorista' 
                  ? 'bg-amber-800 text-amber-100 shadow-2xs' 
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Mayorista (Reventa)
            </button>
            </div>
          )}
          <div className="text-xs text-stone-500 hidden sm:block">
            <strong className="font-mono text-stone-800">{products.length} productos</strong>
          </div>
        </div>
      </div>

      {/* Main 2-Column POS Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Catalog Search & Product Cards (lg:col-span-7) */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Search & Category Filter */}
          <div className="bg-white p-4 rounded-xl border border-stone-200 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Buscar joya por nombre o código SKU..."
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

            {/* Category tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto text-xs pt-0.5">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors font-medium ${
                  selectedCategory === 'all'
                    ? 'bg-stone-900 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                Todos ({products.length})
              </button>
              {Object.entries(CATEGORY_LABELS).map(([catKey, catLabel]) => {
                const count = products.filter(p => p.category === catKey).length;
                if (count === 0) return null;
                return (
                  <button
                    key={catKey}
                    onClick={() => setSelectedCategory(catKey)}
                    className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors font-medium ${
                      selectedCategory === catKey
                        ? 'bg-stone-900 text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {catLabel} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Catalog Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            {filteredProducts.map(product => {
              const isOutOfStock = product.stock <= 0;
              const isLowStock = !isOutOfStock && product.stock <= product.minStockAlert;

              return (
                <div
                  key={product.id}
                  className={`bg-white rounded-xl border border-stone-200 overflow-hidden shadow-2xs flex flex-col justify-between transition-all group ${
                    isOutOfStock ? 'opacity-60 bg-stone-50' : 'hover:border-amber-400 hover:shadow-xs'
                  }`}
                >
                  {/* Image container */}
                  <div className="relative aspect-4/3 bg-stone-100 overflow-hidden">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-300">
                        <Sparkles className="w-6 h-6" />
                      </div>
                    )}
                    
                    {/* Stock badge overlay */}
                    <div className="absolute top-2 right-2">
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded shadow-xs ${
                        isOutOfStock 
                          ? 'bg-rose-600 text-white' 
                          : isLowStock 
                            ? 'bg-amber-500 text-stone-950' 
                            : 'bg-stone-900/80 text-white backdrop-blur-xs'
                      }`}>
                        {isOutOfStock ? 'Agotado' : `${product.stock} disp.`}
                      </span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-3 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-[10px] font-mono text-stone-500 uppercase">
                        <span>{product.sku}</span>
                        <span>{CATEGORY_LABELS[product.category]}</span>
                      </div>
                      <h4 className="font-semibold text-xs text-stone-900 mt-1 line-clamp-2 leading-tight">
                        {product.name}
                      </h4>
                      <p className="text-[11px] text-stone-500 mt-0.5 truncate">
                        {MATERIAL_LABELS[product.material]}
                      </p>
                    </div>

                    <div className="pt-2.5 mt-2 border-t border-stone-100 flex items-center justify-between">
                      <div>
                        <span className="block text-[10px] text-stone-400">
                          {priceTier === 'mayorista' ? 'Mayorista' : 'Minorista'}
                        </span>
                        <span className="font-mono text-sm font-bold text-stone-900 tabular-nums">
                          {formatMoney(
                            priceTier === 'mayorista' && product.wholesalePrice && product.wholesalePrice > 0
                              ? product.wholesalePrice
                              : product.colorVariants?.length
                                ? Math.min(...product.colorVariants.map(variant => variant.sellingPrice))
                                : product.sellingPrice,
                            settings.currencySymbol
                          )}
                        </span>
                      </div>

                      <button
                        onClick={() => handleAddToCart(product)}
                        disabled={isOutOfStock}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1 transition-colors ${
                          isOutOfStock 
                            ? 'bg-stone-200 text-stone-400 cursor-not-allowed' 
                            : 'bg-stone-900 text-amber-100 hover:bg-stone-800'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{product.colorVariants?.length ? 'Color' : product.hasSizes ? 'Talle' : 'Agregar'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

        </div>

        {/* Right Column: Active Cart & Checkout (lg:col-span-5) */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-stone-200 shadow-sm p-5 space-y-4 sticky top-22">
          
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-amber-700" />
              <h3 className="font-semibold text-stone-900 text-sm">
                Bolsa de Venta Actual
              </h3>
            </div>
            {cart.length > 0 && (
              <button
                onClick={handleClearCart}
                className="text-xs text-rose-600 hover:text-rose-800 font-medium"
              >
                Vaciar Bolsa
              </button>
            )}
          </div>

          {/* Cart Item List */}
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {cart.length === 0 ? (
              <div className="py-10 text-center text-stone-400 space-y-1">
                <ShoppingBag className="w-8 h-8 mx-auto text-stone-300" />
                <p className="text-xs font-medium text-stone-500">La bolsa está vacía</p>
                <p className="text-[11px]">Selecciona joyas del catálogo para registrar la venta</p>
              </div>
            ) : (
              cart.map((item, idx) => (
                <div 
                  key={`${item.productId}-${item.colorVariantId || 'std'}-${item.size || 'std'}`}
                  className="p-2.5 bg-stone-50 rounded-lg border border-stone-200/80 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-stone-900 truncate">{item.productName}</p>
                    <div className="flex items-center gap-2 text-[11px] text-stone-500 mt-0.5">
                      <span className="font-mono">{item.sku}</span>
                      {item.size && (
                        <span className="font-semibold text-stone-700 bg-stone-200 px-1.5 py-0.2 rounded text-[10px]">
                          Talle {item.size}
                        </span>
                      )}
                      {item.color && (
                        <span className="font-semibold text-stone-700 bg-amber-100 px-1.5 py-0.2 rounded text-[10px]">
                          {item.color}
                        </span>
                      )}
                      <span>· {formatMoney(item.unitPrice, settings.currencySymbol)} c/u</span>
                    </div>
                  </div>

                  {/* Quantity Stepper */}
                  <div className="flex items-center gap-1.5 shrink-0 bg-white border border-stone-300 rounded-md p-0.5">
                    <button
                      onClick={() => handleUpdateQuantity(idx, item.quantity - 1)}
                      className="p-1 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center font-mono font-bold text-xs text-stone-900">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => handleUpdateQuantity(idx, item.quantity + 1)}
                      className="p-1 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Subtotal */}
                  <div className="text-right shrink-0">
                    <span className="font-mono font-bold text-stone-900 block tabular-nums">
                      {formatMoney(item.subtotal, settings.currencySymbol)}
                    </span>
                    <button
                      onClick={() => handleRemoveItem(idx)}
                      className="text-stone-400 hover:text-rose-600 text-[10px] mt-0.5"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Cart Discounts & Totals */}
          {cart.length > 0 && (
            <div className="space-y-3 pt-3 border-t border-stone-200">
              
              {/* Optional Discount Input */}
              <div className="flex items-center gap-2 text-xs">
                <span className="text-stone-600 font-medium shrink-0">Descuento:</span>
                <div className="flex items-center gap-1 flex-1">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    placeholder="%"
                    value={discountPercent || ''}
                    onChange={e => {
                      setDiscountPercent(Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)));
                      setDiscountAmount(0);
                    }}
                    className="w-16 px-2 py-1 border border-stone-200 rounded font-mono text-center text-xs outline-none"
                  />
                  <span className="text-stone-400 text-xs">%</span>
                  <span className="text-stone-300 mx-1">o</span>
                  <span className="text-stone-400 text-xs font-mono">{settings.currencySymbol}</span>
                  <input
                    type="number"
                    min="0"
                    placeholder="Monto fijo"
                    value={discountAmount || ''}
                    onChange={e => {
                      setDiscountAmount(Math.max(0, parseFloat(e.target.value) || 0));
                      setDiscountPercent(0);
                    }}
                    className="flex-1 px-2 py-1 border border-stone-200 rounded font-mono text-xs outline-none"
                  />
                </div>
              </div>

              {/* Totals Breakdown */}
              <div className="p-3 bg-stone-50 rounded-lg space-y-1.5 text-xs">
                <div className="flex justify-between text-stone-600">
                  <span>Subtotal:</span>
                  <span className="font-mono tabular-nums">{formatMoney(cartSubtotal, settings.currencySymbol)}</span>
                </div>
                {calculatedDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Descuento aplicado:</span>
                    <span className="font-mono tabular-nums">-{formatMoney(calculatedDiscount, settings.currencySymbol)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-stone-900 pt-1.5 border-t border-stone-200">
                  <span>Total a Cobrar:</span>
                  <span className="font-mono text-lg text-stone-900 tabular-nums">
                    {formatMoney(cartTotal, settings.currencySymbol)}
                  </span>
                </div>
                {userRole === 'admin' && (
                  <div className="flex justify-between text-[11px] text-stone-500 pt-0.5">
                    <span>Ganancia estimada de esta venta:</span>
                    <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                      +{formatMoney(estimatedProfit, settings.currencySymbol)} ({estimatedMargin}%)
                    </span>
                  </div>
                )}
              </div>

              {/* Payment Method Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-stone-800">
                  Forma de Pago
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['efectivo', 'transferencia', 'tarjeta_debito', 'tarjeta_credito'] as PaymentMethod[]).map(pm => (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setPaymentMethod(pm)}
                      className={`p-2 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors ${
                        paymentMethod === pm
                          ? 'border-amber-500 bg-amber-50/50 text-stone-900 font-semibold'
                          : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                      }`}
                    >
                      {pm === 'efectivo' && <Banknote className="w-3.5 h-3.5 text-emerald-600" />}
                      {pm === 'transferencia' && <ArrowRightLeft className="w-3.5 h-3.5 text-sky-600" />}
                      {pm === 'tarjeta_debito' && <CreditCard className="w-3.5 h-3.5 text-indigo-600" />}
                      {pm === 'tarjeta_credito' && <CreditCard className="w-3.5 h-3.5 text-purple-600" />}
                      <span className="truncate">{PAYMENT_LABELS[pm]}</span>
                    </button>
                  ))}
                </div>

                {/* Cash Payment Details (Calculates Vuelto) */}
                {paymentMethod === 'efectivo' && (
                  <div className="p-3 bg-amber-50/40 border border-amber-200/80 rounded-lg space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-stone-700 font-medium">Paga con billetes ({settings.currencySymbol}):</label>
                      <input
                        type="number"
                        placeholder="Ej: 100000"
                        value={cashGiven}
                        onChange={e => setCashGiven(e.target.value)}
                        className="w-32 px-2 py-1 border border-stone-300 rounded font-mono text-right text-xs outline-none"
                      />
                    </div>
                    {cashNum > 0 && (
                      <div className="flex justify-between items-center pt-1 border-t border-amber-200/60 font-semibold">
                        <span className="text-stone-700">Vuelto a entregar:</span>
                        <span className={`font-mono text-sm tabular-nums ${cashNum >= cartTotal ? 'text-emerald-700' : 'text-rose-600'}`}>
                          {cashNum >= cartTotal 
                            ? formatMoney(changeDue, settings.currencySymbol)
                            : `Faltan ${formatMoney(cartTotal - cashNum, settings.currencySymbol)}`}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Transfer Details */}
                {paymentMethod === 'transferencia' && (
                  <div className="p-3 bg-sky-50/50 border border-sky-200/80 rounded-lg space-y-1.5 text-xs">
                    <label className="block text-stone-700 font-medium">Comprobante / Transferencia SIPAP o QR:</label>
                    <input
                      type="text"
                      placeholder="Ej: SIPAP-9832 o QR Bancard"
                      value={transferRef}
                      onChange={e => setTransferRef(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-stone-300 rounded text-xs bg-white outline-none"
                    />
                  </div>
                )}

                {/* Credit card installments */}
                {paymentMethod === 'tarjeta_credito' && (
                  <div className="p-3 bg-purple-50/50 border border-purple-200/80 rounded-lg space-y-1.5 text-xs">
                    <label className="block text-stone-700 font-medium">Plan de Cuotas:</label>
                    <select
                      value={cardInstallments}
                      onChange={e => setCardInstallments(parseInt(e.target.value) || 1)}
                      className="w-full px-2.5 py-1.5 border border-stone-300 rounded text-xs bg-white outline-none"
                    >
                      <option value="1">1 Cuota ({formatMoney(cartTotal, settings.currencySymbol)})</option>
                      <option value="3">3 Cuotas fijas ({formatMoney(cartTotal / 3, settings.currencySymbol)} c/u)</option>
                      <option value="6">6 Cuotas fijas ({formatMoney(cartTotal / 6, settings.currencySymbol)} c/u)</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Customer Contact (Optional) */}
              <div className="space-y-1.5 pt-1">
                <span className="text-xs font-semibold text-stone-700 block">Datos del Cliente (Opcional):</span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Nombre"
                    value={customerName}
                    onChange={e => setCustomerName(e.target.value)}
                    className="px-2.5 py-1.5 border border-stone-200 rounded text-xs outline-none"
                  />
                  <input
                    type="tel"
                    placeholder="WhatsApp / Teléfono"
                    value={customerPhone}
                    onChange={e => setCustomerPhone(e.target.value)}
                    className="px-2.5 py-1.5 border border-stone-200 rounded text-xs outline-none"
                  />
                </div>
              </div>

              {/* Finalize Button */}
              <button
                onClick={handleFinalizeSale}
                disabled={isSubmitting}
                className="w-full py-3 px-4 bg-stone-900 text-amber-100 hover:bg-stone-800 font-semibold text-xs tracking-wider uppercase rounded-xl transition-colors shadow-md flex items-center justify-center gap-2 mt-2"
              >
                <CheckCircle2 className="w-4 h-4 text-amber-400" />
                <span>{isSubmitting ? 'Registrando venta...' : `Cobrar y Emitir Comprobante (${formatMoney(cartTotal, settings.currencySymbol)})`}</span>
              </button>

            </div>
          )}

        </div>

      </div>

      {/* Size and color picker */}
      {sizePickerProduct && (
        <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full p-5 border border-stone-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <h4 className="font-semibold text-sm text-stone-900">
                {sizePickerProduct.colorVariants?.length ? 'Seleccionar color' : 'Seleccionar talle de anillo'}
              </h4>
              <button onClick={() => setSizePickerProduct(null)} className="text-stone-400 hover:text-stone-700">
                ✕
              </button>
            </div>
            <div>
              <p className="text-xs font-semibold text-stone-800">{sizePickerProduct.name}</p>
              <p className="text-[11px] text-stone-500 font-mono mt-0.5">{sizePickerProduct.sku}</p>
            </div>
            {sizePickerProduct.colorVariants?.length ? (
              <div className="space-y-1.5">
                <span className="text-xs text-stone-600 block">Colores disponibles:</span>
                <div className="grid grid-cols-2 gap-2">
                  {sizePickerProduct.colorVariants.map(variant => (
                    <button
                      key={variant.id}
                      disabled={variant.stock <= 0}
                      onClick={() => handleAddToCart(sizePickerProduct, undefined, variant.id)}
                      className="p-3 rounded-lg border border-stone-300 hover:border-amber-600 hover:bg-amber-50/50 text-left disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <span className="block font-bold text-xs">{variant.color}</span>
                      <span className="block text-[10px] text-stone-500">{variant.stock} disp. · {formatMoney(variant.sellingPrice, settings.currencySymbol)}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <span className="text-xs text-stone-600 block">Talles con disponibilidad:</span>
                <div className="grid grid-cols-3 gap-2">
                  {sizePickerProduct.sizes?.map(s => (
                    <button
                      key={s.size}
                      disabled={s.stock <= 0}
                      onClick={() => handleAddToCart(sizePickerProduct, s.size)}
                      className={`p-2 rounded-lg border text-center transition-all ${
                        s.stock <= 0
                          ? 'border-stone-200 bg-stone-50 text-stone-300 cursor-not-allowed line-through'
                          : 'border-stone-300 hover:border-amber-600 hover:bg-amber-50/50 text-stone-900'
                      }`}
                    >
                      <span className="block font-bold text-xs">Talle {s.size}</span>
                      <span className="block text-[10px] text-stone-500">{s.stock} disp.</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
