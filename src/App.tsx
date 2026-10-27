import React, { useState, useEffect, useMemo } from 'react';
import { Header, ActiveTab } from './components/Header';
import { InventoryView } from './components/InventoryView';
import { PosView } from './components/PosView';
import { ReturnsView } from './components/ReturnsView';
import { AlertsView } from './components/AlertsView';
import { ReportsView } from './components/ReportsView';
import { OnlineStoreView } from './components/OnlineStoreView';
import { ProductModal } from './components/ProductModal';
import { QuickAdjustModal } from './components/QuickAdjustModal';
import { JewelryTagModal } from './components/JewelryTagModal';
import { ReceiptModal } from './components/ReceiptModal';
import { SettingsModal } from './components/SettingsModal';

import { Product, Sale, ReturnRecord, StockAdjustment, UserRole } from './types/jewelry';
import { 
  getStoredProducts, saveStoredProducts, 
  getStoredSales, saveStoredSales, 
  getStoredReturns, saveStoredReturns, 
  getStoredAdjustments, saveStoredAdjustments,
  getStoredSettings, saveStoredSettings,
  getStoredRole, saveStoredRole,
  resetAllDataToDemo, StoreSettings
} from './utils/storage';
import { ExcelImportModal } from './components/ExcelImportModal';
import { PinModal } from './components/PinModal';
import { JewelryPhotoModal } from './components/JewelryPhotoModal';
import { AiAssistantModal } from './components/AiAssistantModal';
import { Sparkles } from 'lucide-react';
import { 
  subscribeToProducts, 
  subscribeToSales, 
  subscribeToReturns, 
  subscribeToAdjustments,
  syncProduct, 
  syncProductPhoto, 
  deleteProductFromFirestore,
  syncSale, 
  syncReturn,
  isFirestoreCatalogEmpty,
  uploadCatalogToFirestore 
} from './utils/firestoreService';

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [returns, setReturns] = useState<ReturnRecord[]>([]);
  const [adjustments, setAdjustments] = useState<StockAdjustment[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(getStoredSettings());
  const [userRole, setUserRole] = useState<UserRole>(getStoredRole());

  const [activeTab, setActiveTab] = useState<ActiveTab>('inventory');

  // Cloud status state
  const [isCloudSynced, setIsCloudSynced] = useState(false);
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [cloudSyncMessage, setCloudSyncMessage] = useState<string | null>(null);

  // Modals state
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [productToEdit, setProductToEdit] = useState<Product | null>(null);

  const [adjustModalProduct, setAdjustModalProduct] = useState<Product | null>(null);
  const [tagModalProduct, setTagModalProduct] = useState<Product | null>(null);
  const [photoModalProduct, setPhotoModalProduct] = useState<Product | null>(null);
  const [receiptSale, setReceiptSale] = useState<Sale | null>(null);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);

  // Initial load from storage + Real-time listeners from Firestore
  useEffect(() => {
    // 1. Instant local load
    const localProds = getStoredProducts();
    setProducts(localProds);
    setSales(getStoredSales());
    setReturns(getStoredReturns());
    setAdjustments(getStoredAdjustments());
    setSettings(getStoredSettings());
    setUserRole(getStoredRole());

    // 2. Check if cloud database is empty, seed if necessary
    const checkAndSeedCloud = async () => {
      try {
        const isEmpty = await isFirestoreCatalogEmpty();
        if (isEmpty && localProds.length > 0) {
          setIsCloudSyncing(true);
          setCloudSyncMessage(`Subiendo catálogo de ${localProds.length} joyas a la nube...`);
          await uploadCatalogToFirestore(localProds);
          setIsCloudSyncing(false);
          setIsCloudSynced(true);
          setCloudSyncMessage('¡Catálogo sincronizado exitosamente en la nube!');
          setTimeout(() => setCloudSyncMessage(null), 4000);
        } else {
          setIsCloudSynced(true);
        }
      } catch (err) {
        console.warn('Cloud sync initialization notice:', err);
      }
    };
    checkAndSeedCloud();

    // 3. Subscribe to real-time updates from Firestore (any mobile or PC update will reflect immediately)
    const unsubProducts = subscribeToProducts((cloudProducts) => {
      if (cloudProducts && cloudProducts.length > 0) {
        setProducts(cloudProducts);
        saveStoredProducts(cloudProducts);
        setIsCloudSynced(true);
      }
    });

    const unsubSales = subscribeToSales((cloudSales) => {
      if (cloudSales && cloudSales.length > 0) {
        setSales(cloudSales);
        saveStoredSales(cloudSales);
      }
    });

    const unsubReturns = subscribeToReturns((cloudReturns) => {
      if (cloudReturns && cloudReturns.length > 0) {
        setReturns(cloudReturns);
        saveStoredReturns(cloudReturns);
      }
    });

    const unsubAdjustments = subscribeToAdjustments((cloudAdj) => {
      if (cloudAdj && cloudAdj.length > 0) {
        setAdjustments(cloudAdj);
        saveStoredAdjustments(cloudAdj);
      }
    });

    return () => {
      unsubProducts();
      unsubSales();
      unsubReturns();
      unsubAdjustments();
    };
  }, []);

  // Low stock count for badge
  const lowStockCount = useMemo(() => {
    return products.filter(p => p.stock <= p.minStockAlert).length;
  }, [products]);

  // Product CRUD with Cloud Sync
  const handleSaveProduct = async (savedProduct: Product) => {
    let updated: Product[];
    const exists = products.some(p => p.id === savedProduct.id);
    if (exists) {
      updated = products.map(p => p.id === savedProduct.id ? savedProduct : p);
    } else {
      updated = [savedProduct, ...products];
    }
    setProducts(updated);
    saveStoredProducts(updated);

    // Sync to Firestore
    try {
      await syncProduct(savedProduct);
    } catch (e) {
      console.error('Error syncing product to cloud:', e);
    }
  };

  const handleSaveProductPhoto = async (productId: string, imageUrl: string) => {
    const updated = products.map(p => 
      p.id === productId ? { ...p, imageUrl, updatedAt: new Date().toISOString() } : p
    );
    setProducts(updated);
    saveStoredProducts(updated);
    if (photoModalProduct && photoModalProduct.id === productId) {
      setPhotoModalProduct({ ...photoModalProduct, imageUrl });
    }

    // Sync photo directly to Firestore so all connected phones see it immediately!
    try {
      await syncProductPhoto(productId, imageUrl);
    } catch (e) {
      console.error('Error syncing photo to cloud:', e);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!confirm('¿Estás seguro de que deseas eliminar esta joya del catálogo?')) return;
    const updated = products.filter(p => p.id !== productId);
    setProducts(updated);
    saveStoredProducts(updated);

    try {
      await deleteProductFromFirestore(productId);
    } catch (e) {
      console.error('Error deleting product from cloud:', e);
    }
  };

  // Stock Adjustment (+ / -)
  const handleConfirmAdjust = async (updatedProduct: Product, adjustment: StockAdjustment) => {
    const updatedProds = products.map(p => p.id === updatedProduct.id ? updatedProduct : p);
    setProducts(updatedProds);
    saveStoredProducts(updatedProds);

    const updatedAdj = [adjustment, ...adjustments];
    setAdjustments(updatedAdj);
    saveStoredAdjustments(updatedAdj);

    try {
      await syncProduct(updatedProduct);
    } catch (e) {
      console.error('Error updating stock in cloud:', e);
    }
  };

  // Sale Completion from POS with Cloud Sync
  const handleCompleteSale = async (newSale: Sale, updatedProducts: Product[]) => {
    const updatedSales = [newSale, ...sales];
    setSales(updatedSales);
    saveStoredSales(updatedSales);

    setProducts(updatedProducts);
    saveStoredProducts(updatedProducts);

    // Open receipt modal automatically
    setReceiptSale(newSale);

    try {
      await syncSale(newSale, updatedProducts);
    } catch (e) {
      console.error('Error syncing sale to cloud:', e);
    }
  };

  // Return & Exchange Handling with Cloud Sync
  const handleRegisterReturn = async (
    newReturn: ReturnRecord, 
    updatedProducts: Product[],
    updatedSales: Sale[]
  ) => {
    const nextReturns = [newReturn, ...returns];
    setReturns(nextReturns);
    saveStoredReturns(nextReturns);

    setProducts(updatedProducts);
    saveStoredProducts(updatedProducts);

    setSales(updatedSales);
    saveStoredSales(updatedSales);

    try {
      await syncReturn(newReturn, updatedProducts);
    } catch (e) {
      console.error('Error syncing return to cloud:', e);
    }
  };

  // Manual trigger to re-upload full catalog to cloud
  const handleManualUploadCatalog = async () => {
    setIsCloudSyncing(true);
    setCloudSyncMessage(`Subiendo ${products.length} joyas a la base de datos...`);
    try {
      await uploadCatalogToFirestore(products, (count, total) => {
        setCloudSyncMessage(`Subiendo ${count} de ${total} joyas...`);
      });
      setIsCloudSyncing(false);
      setIsCloudSynced(true);
      setCloudSyncMessage('¡Sincronización completa con la nube!');
      setTimeout(() => setCloudSyncMessage(null), 3000);
    } catch (err) {
      setIsCloudSyncing(false);
      alert('Error al sincronizar con la nube. Verifica tu conexión.');
    }
  };

  // Update Settings
  const handleSaveSettings = (newSettings: StoreSettings) => {
    setSettings(newSettings);
    saveStoredSettings(newSettings);
  };

  const handleUpdateDefaultMinStock = (newMin: number) => {
    const updated = { ...settings, defaultMinStock: newMin };
    setSettings(updated);
    saveStoredSettings(updated);
  };

  // Role switching
  const handleToggleRole = () => {
    if (userRole === 'admin') {
      setUserRole('vendedor');
      saveStoredRole('vendedor');
    } else {
      setIsPinModalOpen(true);
    }
  };

  const handleUnlockAdmin = () => {
    setUserRole('admin');
    saveStoredRole('admin');
    setIsPinModalOpen(false);
  };

  // Excel / CSV Import
  const handleImportProducts = (newProducts: Product[], replaceAll: boolean) => {
    let nextList: Product[];
    if (replaceAll) {
      nextList = newProducts;
    } else {
      const map = new Map<string, Product>();
      products.forEach(p => map.set(p.sku.toUpperCase(), p));
      newProducts.forEach(p => map.set(p.sku.toUpperCase(), p));
      nextList = Array.from(map.values());
    }
    setProducts(nextList);
    saveStoredProducts(nextList);
  };

  // Reset to Demo
  const handleResetData = () => {
    resetAllDataToDemo();
    setProducts(getStoredProducts());
    setSales(getStoredSales());
    setReturns(getStoredReturns());
    setAdjustments(getStoredAdjustments());
    setSettings(getStoredSettings());
  };

  return (
    <div className="min-h-screen bg-[#fbfbf9] text-stone-900 flex flex-col font-sans selection:bg-amber-100 selection:text-amber-900">
      
      {/* Top Bar Header with Navigation */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        lowStockCount={lowStockCount}
        settings={settings}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
        userRole={userRole}
        onToggleRole={handleToggleRole}
        onOpenAiAssistant={() => setIsAiModalOpen(true)}
        isCloudSynced={isCloudSynced}
        isCloudSyncing={isCloudSyncing}
      />

      {/* Cloud Sync Status Banner (if syncing or notice) */}
      {cloudSyncMessage && (
        <div className="bg-[#2d3d27] text-amber-200 border-b border-[#45583b] px-4 py-2 text-xs flex items-center justify-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-spin" />
          <span>{cloudSyncMessage}</span>
        </div>
      )}

      {/* Main Workspace Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'inventory' && (
          <InventoryView
            products={products}
            onOpenAddModal={() => {
              setProductToEdit(null);
              setIsProductModalOpen(true);
            }}
            onOpenEditModal={(prod) => {
              setProductToEdit(prod);
              setIsProductModalOpen(true);
            }}
            onOpenAdjustModal={(prod) => setAdjustModalProduct(prod)}
            onOpenTagModal={(prod) => setTagModalProduct(prod)}
            onOpenPhotoModal={(prod) => setPhotoModalProduct(prod)}
            onDeleteProduct={handleDeleteProduct}
            settings={settings}
            userRole={userRole}
            onOpenExcelModal={() => setIsExcelModalOpen(true)}
          />
        )}

        {activeTab === 'pos' && (
          <PosView
            products={products}
            onCompleteSale={handleCompleteSale}
            settings={settings}
          />
        )}

        {activeTab === 'returns' && (
          <ReturnsView
            products={products}
            sales={sales}
            returns={returns}
            onRegisterReturn={handleRegisterReturn}
            settings={settings}
          />
        )}

        {activeTab === 'alerts' && (
          <AlertsView
            products={products}
            onOpenAdjustModal={(prod) => setAdjustModalProduct(prod)}
            settings={settings}
            onUpdateDefaultMinStock={handleUpdateDefaultMinStock}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            sales={sales}
            returns={returns}
            products={products}
            settings={settings}
            userRole={userRole}
            onUnlockAdmin={() => setIsPinModalOpen(true)}
          />
        )}

        {activeTab === 'online_store' && (
          <OnlineStoreView
            products={products}
            settings={settings}
            onUpdateSettings={handleSaveSettings}
            isCloudSynced={isCloudSynced}
          />
        )}
      </main>

      {/* Quiet, Clean Footer */}
      <footer className="mt-auto border-t border-stone-200 bg-white py-4 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
          <div className="flex items-center gap-2.5">
            <div className="w-5 h-5 rounded-full overflow-hidden border border-stone-200 bg-[#45583b] shrink-0">
              <img
                src={settings.logoUrl || '/assets/aistudio/J_e_w_e_l_s_joyas_6a287bcc.png'}
                alt="Stefy"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="font-semibold text-stone-800">{settings.storeName}</span>
            <span aria-hidden="true">·</span>
            <span>Sistema Integral de Stock & Ventas</span>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <span>Acero Quirúrgico 316L & Bijouterie Fina</span>
            <span aria-hidden="true">·</span>
            <span>Local 14 · Control en Tiempo Real</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <ProductModal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        onSave={handleSaveProduct}
        productToEdit={productToEdit}
        defaultMinStock={settings.defaultMinStock}
        userRole={userRole}
      />

      <QuickAdjustModal
        isOpen={!!adjustModalProduct}
        onClose={() => setAdjustModalProduct(null)}
        product={adjustModalProduct}
        onConfirmAdjust={handleConfirmAdjust}
      />

      <JewelryTagModal
        isOpen={!!tagModalProduct}
        onClose={() => setTagModalProduct(null)}
        product={tagModalProduct}
        currencySymbol={settings.currencySymbol}
      />

      <ReceiptModal
        isOpen={!!receiptSale}
        onClose={() => setReceiptSale(null)}
        sale={receiptSale}
        settings={settings}
      />

      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        settings={settings}
        onSaveSettings={handleSaveSettings}
        onResetData={handleResetData}
        onManualSyncCatalog={handleManualUploadCatalog}
      />

      <ExcelImportModal
        isOpen={isExcelModalOpen}
        onClose={() => setIsExcelModalOpen(false)}
        onImportProducts={handleImportProducts}
        currencySymbol={settings.currencySymbol}
      />

      <PinModal
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
        onSuccess={handleUnlockAdmin}
        correctPin={settings.adminPin || '1234'}
      />

      <JewelryPhotoModal
        isOpen={!!photoModalProduct}
        onClose={() => setPhotoModalProduct(null)}
        product={photoModalProduct}
        products={products}
        onSavePhoto={handleSaveProductPhoto}
        onSelectProduct={(p) => setPhotoModalProduct(p)}
      />

      {/* Floating AI Assistant Trigger */}
      <button
        onClick={() => setIsAiModalOpen(true)}
        title="Abrir Asistente Joyera IA (Gemini 3.8 Flash con Búsqueda en Google)"
        className="fixed bottom-5 right-5 z-30 px-3.5 py-3 rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 text-stone-950 shadow-xl hover:shadow-amber-400/30 hover:scale-105 active:scale-95 transition-all flex items-center gap-2 border border-amber-300/80 font-bold group cursor-pointer"
      >
        <Sparkles className="w-5 h-5 fill-stone-950 text-stone-950 animate-pulse" />
        <span className="hidden sm:inline text-xs font-bold tracking-wide">Asistente IA</span>
      </button>

      {/* AI Assistant Modal with Multi-Turn Chat & Search Grounding */}
      <AiAssistantModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        products={products}
        sales={sales}
      />
    </div>
  );
}
