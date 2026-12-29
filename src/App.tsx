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
import { AuthGate } from './components/AuthGate';

import { Product, Sale, ReturnRecord, StockAdjustment } from './types/jewelry';
import { 
  getStoredProducts, saveStoredProducts, 
  getStoredSales, saveStoredSales, 
  getStoredReturns, saveStoredReturns, 
  getStoredAdjustments, saveStoredAdjustments,
  getStoredSettings, saveStoredSettings,
  resetAllDataToDemo, setStorageUser, StoreSettings
} from './utils/storage';
import { ExcelImportModal } from './components/ExcelImportModal';
import { BulkPriceModal, type BulkPriceUpdate } from './components/BulkPriceModal';
import { JewelryPhotoModal } from './components/JewelryPhotoModal';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from './firebase';
import { getAccountLabel, getUserRole } from './utils/accessControl';
import { 
  subscribeToProducts, 
  subscribeToProductFinancials,
  subscribeToSales, 
  subscribeToSaleFinancials,
  subscribeToReturns, 
  subscribeToAdjustments,
  syncProduct, 
  syncProductPhotos,
  bulkUpdateSellingPrices,
  deleteProductFromFirestore,
  syncSale, 
  syncReturn,
  uploadCatalogToFirestore
} from './utils/firestoreService';

export default function App() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [dataReload, setDataReload] = useState(0);
  const [dataUserId, setDataUserId] = useState<string | null>(null);
  const userRole = getUserRole(authUser?.email);
  const [products, setProducts] = useState<Product[]>([]);
  const [productFinancials, setProductFinancials] = useState<Map<string, Pick<Product, 'costPrice' | 'wholesalePrice'>>>(new Map());
  const [sales, setSales] = useState<Sale[]>([]);
  const [saleFinancials, setSaleFinancials] = useState<Map<string, Pick<Sale, 'costTotal' | 'netProfit' | 'items'>>>(new Map());
  const [returns, setReturns] = useState<ReturnRecord[]>([]);
  const [adjustments, setAdjustments] = useState<StockAdjustment[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(getStoredSettings());
  const [activeTab, setActiveTab] = useState<ActiveTab>('inventory');

  // Cloud status state
  const [isCloudSynced, setIsCloudSynced] = useState(false);
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [cloudSyncMessage, setCloudSyncMessage] = useState<string | null>(null);

  // Modals state
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [productToEdit, setProductToEdit] = useState<Product | null>(null);
  const [initialProductPhotoUrl, setInitialProductPhotoUrl] = useState<string | null>(null);

  const [adjustModalProduct, setAdjustModalProduct] = useState<Product | null>(null);
  const [tagModalProduct, setTagModalProduct] = useState<Product | null>(null);
  const [photoModalProduct, setPhotoModalProduct] = useState<Product | null>(null);
  const [receiptSale, setReceiptSale] = useState<Sale | null>(null);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [isBulkPriceModalOpen, setIsBulkPriceModalOpen] = useState(false);

  const visibleProducts = useMemo(() => products.map(product => ({
    ...product,
    ...(userRole === 'admin'
      ? productFinancials.get(product.id)
      : { costPrice: 0, wholesalePrice: undefined })
  })), [products, productFinancials, userRole]);

  const visibleSales = useMemo(() => sales.map(sale => {
    const financial = userRole === 'admin' ? saleFinancials.get(sale.id) : undefined;
    return {
      ...sale,
      costTotal: financial?.costTotal || 0,
      netProfit: financial?.netProfit || 0,
      items: sale.items.map((item, index) => ({
        ...item,
        unitCost: userRole === 'admin' ? financial?.items[index]?.unitCost || 0 : 0
      }))
    };
  }), [sales, saleFinancials, userRole]);

  useEffect(() => onAuthStateChanged(auth, async user => {
    if (!user) {
      setDataUserId(null);
      setAuthUser(null);
      setAuthReady(true);
      return;
    }

    const role = getUserRole(user.email);
    if (!role) {
      setDataUserId(null);
      setAuthUser(null);
      setAuthError('Esta cuenta de Google no tiene permisos para ingresar al sistema.');
      try {
        await signOut(auth);
      } catch (error) {
        console.error('Could not sign out an unauthorized account:', error);
        setAuthError('La cuenta no está autorizada y no se pudo cerrar la sesión.');
      }
      setAuthReady(true);
      return;
    }

    setStorageUser(user.uid, role);
    setAuthError(null);
    setAuthUser(user);
    setAuthReady(true);
  }), []);

  useEffect(() => {
    if (!authUser || !userRole) return;

    let active = true;
    const unsubscribers: Array<() => void> = [];

    const startDataListeners = async () => {
      setDataError(null);
      setDataUserId(null);
      setProducts([]);
      setProductFinancials(new Map());
      setSales([]);
      setSaleFinancials(new Map());

      try {
        const localProducts = getStoredProducts();
        const localSales = getStoredSales();
        const safeProducts = userRole === 'vendedor'
          ? localProducts.map(({ costPrice, wholesalePrice, ...product }) => ({
              ...product,
              costPrice: 0,
              wholesalePrice: undefined
            }))
          : localProducts;
        const safeSales = userRole === 'vendedor'
          ? localSales.map(sale => ({
              ...sale,
              costTotal: 0,
              netProfit: 0,
              items: sale.items.map(({ unitCost, ...item }) => ({ ...item, unitCost: 0 }))
            }))
          : localSales;

        setProducts(safeProducts);
        setSales(safeSales);
        setReturns(getStoredReturns());
        setAdjustments(getStoredAdjustments());
        setSettings(getStoredSettings());

        if (!active) return;
        unsubscribers.push(subscribeToProducts(
          cloudProducts => {
            setProducts(cloudProducts);
            saveStoredProducts(cloudProducts);
            setIsCloudSynced(true);
          },
          error => setDataError(`No se pudo leer el catálogo: ${String(error)}`)
        ));
        unsubscribers.push(subscribeToSales(
          cloudSales => {
            setSales(cloudSales);
            saveStoredSales(cloudSales);
          },
          error => setDataError(`No se pudieron leer las ventas: ${String(error)}`)
        ));
        unsubscribers.push(subscribeToReturns(
          cloudReturns => {
            setReturns(cloudReturns);
            saveStoredReturns(cloudReturns);
          },
          error => setDataError(`No se pudieron leer las devoluciones: ${String(error)}`)
        ));
        unsubscribers.push(subscribeToAdjustments(
          cloudAdjustments => {
            setAdjustments(cloudAdjustments);
            saveStoredAdjustments(cloudAdjustments);
          },
          error => setDataError(`No se pudieron leer los ajustes: ${String(error)}`)
        ));

        if (userRole === 'admin') {
          unsubscribers.push(subscribeToProductFinancials(
            setProductFinancials,
            error => setDataError(`No se pudieron leer los costos del catálogo: ${String(error)}`)
          ));
          unsubscribers.push(subscribeToSaleFinancials(
            setSaleFinancials,
            error => setDataError(`No se pudieron leer los datos financieros de ventas: ${String(error)}`)
          ));
        }
        setDataUserId(authUser.uid);
      } catch (error) {
        console.error('Could not initialize account data:', error);
        if (active) {
          unsubscribers.forEach(unsubscribe => unsubscribe());
          setDataError(`No se pudieron iniciar las suscripciones de datos: ${error instanceof Error ? error.message : String(error)}`);
          setDataUserId(authUser.uid);
        }
      }
    };

    void startDataListeners();
    return () => {
      active = false;
      unsubscribers.forEach(unsubscribe => unsubscribe());
    };
  }, [authUser, userRole, dataReload]);

  // Low stock count for badge
  const lowStockCount = useMemo(() => {
    return visibleProducts.filter(p => p.stock <= p.minStockAlert).length;
  }, [visibleProducts]);

  // Product CRUD with Cloud Sync
  const handleSaveProduct = async (savedProduct: Product) => {
    if (!userRole || (userRole === 'vendedor' && visibleProducts.some(p => p.id === savedProduct.id))) return;
    const previousProducts = visibleProducts;
    const productImageUrls = savedProduct.imageUrls?.length
      ? savedProduct.imageUrls
      : savedProduct.imageUrl ? [savedProduct.imageUrl] : [];
    const publicImageUrls = productImageUrls.filter(url => !url.startsWith('data:'));
    const productToSync = {
      ...savedProduct,
      imageUrl: publicImageUrls[0] || '',
      imageUrls: publicImageUrls
    };
    let updated: Product[];
    const exists = visibleProducts.some(p => p.id === savedProduct.id);
    if (exists) {
      updated = visibleProducts.map(p => p.id === savedProduct.id ? productToSync : p);
    } else {
      updated = [productToSync, ...visibleProducts];
    }
    setProducts(updated);

    try {
      await syncProduct(productToSync, userRole);
      const syncedPhotos = await syncProductPhotos(
        savedProduct.id,
        null,
        productImageUrls,
        userRole
      );
      const savedProductWithPhotos = {
        ...productToSync,
        imageUrl: syncedPhotos.imageUrl,
        imageUrls: syncedPhotos.imageUrls
      };
      const savedProducts = updated.map(product =>
        product.id === savedProduct.id ? savedProductWithPhotos : product
      );
      setProducts(savedProducts);
      saveStoredProducts(savedProducts);
    } catch (e) {
      console.error('Error syncing product to cloud:', e);
      setProducts(previousProducts);
      saveStoredProducts(previousProducts);
      setDataError('No se pudo guardar el producto. Verifica los permisos y la conexión.');
      throw new Error('No se pudo guardar la joya o sus fotos. Verifica la conexión e intenta nuevamente.');
    }
  };

  const handleSaveProductPhotos = async (productId: string, colorVariantId: string | null, photoUrls: string[]) => {
    const syncedPhotos = await syncProductPhotos(productId, colorVariantId, photoUrls, userRole || 'vendedor');
    const updated = visibleProducts.map(p =>
      p.id === productId ? {
        ...p,
        imageUrl: syncedPhotos.imageUrl,
        imageUrls: syncedPhotos.imageUrls,
        colorVariants: syncedPhotos.colorVariants || p.colorVariants,
        updatedAt: new Date().toISOString()
      } : p
    );
    setProducts(updated);
    saveStoredProducts(updated);
    if (photoModalProduct && photoModalProduct.id === productId) {
      setPhotoModalProduct({
        ...photoModalProduct,
        imageUrl: syncedPhotos.imageUrl,
        imageUrls: syncedPhotos.imageUrls,
        colorVariants: syncedPhotos.colorVariants || photoModalProduct.colorVariants
      });
    }
    setDataError(null);
  };

  const handleBulkPriceUpdate = async (updates: BulkPriceUpdate[]) => {
    if (userRole !== 'admin' || updates.length === 0) return;
    await bulkUpdateSellingPrices(updates);
    const byId = new Map(updates.map(update => [update.id, update]));
    const now = new Date().toISOString();
    const updated = visibleProducts.map(product => {
      const update = byId.get(product.id);
      if (!update) return product;
      return {
        ...product,
        sellingPrice: update.sellingPrice,
        colorVariants: update.colorVariants ?? product.colorVariants,
        updatedAt: now
      };
    });
    setProducts(updated);
    saveStoredProducts(updated);
  };

  const handleDeleteProduct = async (productId: string) => {
    if (userRole !== 'admin') return;
    if (!confirm('¿Estás seguro de que deseas eliminar esta joya del catálogo?')) return;
    const updated = visibleProducts.filter(p => p.id !== productId);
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
    const updatedProds = visibleProducts.map(p => p.id === updatedProduct.id ? updatedProduct : p);
    setProducts(updatedProds);
    saveStoredProducts(updatedProds);

    const updatedAdj = [adjustment, ...adjustments];
    setAdjustments(updatedAdj);
    saveStoredAdjustments(updatedAdj);

    try {
      await syncProduct(updatedProduct, userRole || 'vendedor');
    } catch (e) {
      console.error('Error updating stock in cloud:', e);
    }
  };

  // Sale Completion from POS with Cloud Sync
  const handleCompleteSale = async (newSale: Sale, updatedProducts: Product[]) => {
    try {
      await syncSale(newSale);
      setSales(current => [newSale, ...current]);
      setProducts(updatedProducts);
      saveStoredProducts(updatedProducts);
      setReceiptSale(newSale);
    } catch (e) {
      console.error('Error recording sale:', e);
      setDataError('No se pudo registrar la venta. No se actualizó el stock.');
      throw e;
    }
  };

  // Return & Exchange Handling with Cloud Sync
  const handleRegisterReturn = async (
    newReturn: ReturnRecord, 
    updatedProducts: Product[],
    updatedSales: Sale[]
  ) => {
    try {
      await syncReturn(newReturn);
    } catch (e) {
      console.error('Error syncing return to cloud:', e);
      setDataError('No se pudo sincronizar la devolución con la nube.');
      throw e;
    }

    const nextReturns = [newReturn, ...returns];
    setReturns(nextReturns);
    saveStoredReturns(nextReturns);
    setProducts(updatedProducts);
    saveStoredProducts(updatedProducts);
    setSales(updatedSales);
    saveStoredSales(updatedSales);
  };

  // Manual trigger to re-upload full catalog to cloud
  const handleManualUploadCatalog = async () => {
    if (userRole !== 'admin') return;
    setIsCloudSyncing(true);
    setCloudSyncMessage(`Subiendo ${visibleProducts.length} joyas a la base de datos...`);
    try {
      await uploadCatalogToFirestore(visibleProducts, (count, total) => {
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
    if (userRole !== 'admin') return;
    setSettings(newSettings);
    saveStoredSettings(newSettings);
  };

  const handleUpdateDefaultMinStock = (newMin: number) => {
    if (userRole !== 'admin') return;
    const updated = { ...settings, defaultMinStock: newMin };
    setSettings(updated);
    saveStoredSettings(updated);
  };

  // Excel / CSV Import
  const handleImportProducts = (newProducts: Product[], replaceAll: boolean) => {
    if (userRole !== 'admin') return;
    let nextList: Product[];
    if (replaceAll) {
      nextList = newProducts;
    } else {
      const map = new Map<string, Product>();
      visibleProducts.forEach(p => map.set(p.sku.toUpperCase(), p));
      newProducts.forEach(p => map.set(p.sku.toUpperCase(), p));
      nextList = Array.from(map.values());
    }
    setProducts(nextList);
    saveStoredProducts(nextList);
    void uploadCatalogToFirestore(nextList).catch(error => {
      console.error('Error syncing imported products:', error);
      setDataError('El catálogo se importó localmente, pero no se pudo sincronizar con Firebase.');
    });
  };

  // Reset to Demo
  const handleResetData = () => {
    if (userRole !== 'admin') return;
    resetAllDataToDemo();
    setProducts(getStoredProducts());
    setSales(getStoredSales());
    setReturns(getStoredReturns());
    setAdjustments(getStoredAdjustments());
    setSettings(getStoredSettings());
  };

  if (!authReady) {
    return (
      <main className="min-h-screen bg-[#fbfbf9] flex items-center justify-center text-sm text-stone-600">
        Verificando acceso...
      </main>
    );
  }

  if (!authUser || !userRole) {
    return <AuthGate error={authError} />;
  }

  if (dataUserId !== authUser.uid) {
    return (
      <main className="min-h-screen bg-[#fbfbf9] flex flex-col items-center justify-center gap-3 p-6 text-center text-sm text-stone-600">
        <span>{dataError || 'Cargando datos de la cuenta...'}</span>
        {dataError && (
          <button
            onClick={() => {
              setDataError(null);
              setDataReload(value => value + 1);
            }}
            className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-amber-100"
          >
            Reintentar
          </button>
        )}
      </main>
    );
  }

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
        userEmail={authUser.email || ''}
        accountLabel={getAccountLabel(authUser.email || '')}
        onSignOut={() => {
          void signOut(auth).catch((error: unknown) => {
            console.error('Could not sign out:', error);
            setAuthError('No se pudo cerrar la sesión. Intenta nuevamente.');
          });
        }}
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
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4">
        {dataError && (
          <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            {dataError}
          </div>
        )}

        {activeTab === 'inventory' && (
          <InventoryView
            products={visibleProducts}
            onOpenAddModal={() => {
              setProductToEdit(null);
              setInitialProductPhotoUrl(null);
              setIsProductModalOpen(true);
            }}
            onSelectStoragePhoto={(photoUrl) => {
              setProductToEdit(null);
              setInitialProductPhotoUrl(photoUrl);
              setIsProductModalOpen(true);
            }}
            onOpenEditModal={(prod) => {
              setProductToEdit(prod);
              setInitialProductPhotoUrl(null);
              setIsProductModalOpen(true);
            }}
            onOpenAdjustModal={(prod) => setAdjustModalProduct(prod)}
            onOpenTagModal={(prod) => setTagModalProduct(prod)}
            onOpenPhotoModal={(prod) => setPhotoModalProduct(prod)}
            onDeleteProduct={handleDeleteProduct}
            settings={settings}
            userRole={userRole}
            onOpenExcelModal={() => setIsExcelModalOpen(true)}
            onOpenBulkPriceModal={userRole === 'admin' ? () => setIsBulkPriceModalOpen(true) : undefined}
          />
        )}

        {activeTab === 'pos' && (
          <PosView
            products={visibleProducts}
            userRole={userRole}
            onCompleteSale={handleCompleteSale}
            settings={settings}
          />
        )}

        {activeTab === 'returns' && (
          <ReturnsView
            products={visibleProducts}
            sales={visibleSales}
            returns={returns}
            onRegisterReturn={handleRegisterReturn}
            settings={settings}
            userRole={userRole}
          />
        )}

        {activeTab === 'alerts' && (
          <AlertsView
            products={visibleProducts}
            userRole={userRole}
            onOpenAdjustModal={(prod) => setAdjustModalProduct(prod)}
            settings={settings}
            onUpdateDefaultMinStock={handleUpdateDefaultMinStock}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            sales={visibleSales}
            returns={returns}
            products={visibleProducts}
            settings={settings}
            userRole={userRole}
          />
        )}

        {activeTab === 'online_store' && (
          <OnlineStoreView
            products={visibleProducts}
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
                alt="STHEFY Jewels"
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
      {userRole && (
        <ProductModal
          isOpen={isProductModalOpen}
          onClose={() => {
            setIsProductModalOpen(false);
            setInitialProductPhotoUrl(null);
          }}
          onSave={handleSaveProduct}
          productToEdit={productToEdit}
          initialPhotoUrl={initialProductPhotoUrl}
          defaultMinStock={settings.defaultMinStock}
          userRole={userRole}
        />
      )}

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

      {userRole === 'admin' && (
        <SettingsModal
          isOpen={isSettingsModalOpen}
          onClose={() => setIsSettingsModalOpen(false)}
          settings={settings}
          onSaveSettings={handleSaveSettings}
          onResetData={handleResetData}
          onManualSyncCatalog={handleManualUploadCatalog}
        />
      )}

      {userRole === 'admin' && (
        <ExcelImportModal
          isOpen={isExcelModalOpen}
          onClose={() => setIsExcelModalOpen(false)}
          onImportProducts={handleImportProducts}
          currencySymbol={settings.currencySymbol}
        />
      )}

      {userRole === 'admin' && (
        <BulkPriceModal
          isOpen={isBulkPriceModalOpen}
          onClose={() => setIsBulkPriceModalOpen(false)}
          products={visibleProducts}
          currencySymbol={settings.currencySymbol}
          onApply={handleBulkPriceUpdate}
        />
      )}

      <JewelryPhotoModal
        isOpen={!!photoModalProduct}
        onClose={() => setPhotoModalProduct(null)}
        product={photoModalProduct}
        products={visibleProducts}
        onSavePhotos={handleSaveProductPhotos}
        onSelectProduct={(p) => setPhotoModalProduct(p)}
      />

    </div>
  );
}
