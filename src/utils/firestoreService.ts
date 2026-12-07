import { 
  collection, 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  getDocs,
  getDoc,
  writeBatch,
  deleteField
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { deleteObject, getDownloadURL, list, ref, uploadString } from 'firebase/storage';
import { db, functions, handleFirestoreError, OperationType, storage } from '../firebase';
import { Product, ProductColorVariant, Sale, ReturnRecord, StockAdjustment, UserRole } from '../types/jewelry';

const PRODUCTS_COLLECTION = 'products';
const SALES_COLLECTION = 'sales';
const RETURNS_COLLECTION = 'returns';
const ADJUSTMENTS_COLLECTION = 'adjustments';
const PRODUCT_FINANCIALS_COLLECTION = 'productFinancials';
const PRODUCT_PRIVATE_COLLECTION = 'productPrivate';
const SALE_FINANCIALS_COLLECTION = 'saleFinancials';

export interface StoredProductPhoto {
  name: string;
  url: string;
}

export async function listUploadedProductPhotos(pageToken?: string): Promise<{
  photos: StoredProductPhoto[];
  nextPageToken?: string;
}> {
  const result = await list(ref(storage), {
    maxResults: 24,
    ...(pageToken ? { pageToken } : {})
  });
  const imageItems = result.items.filter(item => /\.(jpe?g|png|webp)$/i.test(item.name));
  const photos = await Promise.all(imageItems.map(async item => ({
    name: item.name,
    url: await getDownloadURL(item)
  })));
  return { photos, nextPageToken: result.nextPageToken };
}

/**
 * Real-time listener for products catalog
 */
export function subscribeToProducts(
  onData: (products: Product[]) => void,
  onError?: (err: unknown) => void
) {
  const colRef = collection(db, PRODUCTS_COLLECTION);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items: Product[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        items.push({
          ...data,
          id: docSnap.id,
          costPrice: 0,
          wholesalePrice: undefined
        } as Product);
      });
      // Sort alphabetically or by SKU
      items.sort((a, b) => a.sku.localeCompare(b.sku, undefined, { numeric: true }));
      onData(items);
    },
    (error) => {
      console.error('Error subscribing to products:', error);
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.GET, PRODUCTS_COLLECTION);
    }
  );
}

/**
 * Datos internos del producto (proveedor). Solo usuarios autorizados del sistema.
 */
export function subscribeToProductPrivate(
  onData: (privateData: Map<string, Pick<Product, 'supplier'>>) => void,
  onError?: (err: unknown) => void
) {
  return onSnapshot(
    collection(db, PRODUCT_PRIVATE_COLLECTION),
    (snapshot) => {
      const privateData = new Map<string, Pick<Product, 'supplier'>>();
      snapshot.forEach((docSnap) => {
        const supplier = docSnap.data().supplier;
        if (typeof supplier === 'string') privateData.set(docSnap.id, { supplier });
      });
      onData(privateData);
    },
    (error) => {
      console.error('Error subscribing to product private data:', error);
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.GET, PRODUCT_PRIVATE_COLLECTION);
    }
  );
}

/**
 * Mueve el proveedor de los productos públicos a productPrivate (una sola vez, solo admin).
 * Devuelve cuántos productos se movieron y cuántos fallaron.
 */
export async function migrateSupplierToPrivate(): Promise<{ moved: number; failed: number }> {
  const snapshot = await getDocs(collection(db, PRODUCTS_COLLECTION));
  const pending = snapshot.docs.filter(docSnap => 'supplier' in docSnap.data());
  let moved = 0;
  let failed = 0;
  for (const docSnap of pending) {
    const supplier = String(docSnap.data().supplier || '').slice(0, 200);
    try {
      const updatedAt = new Date().toISOString();
      if (supplier) {
        await setDoc(doc(db, PRODUCT_PRIVATE_COLLECTION, docSnap.id), { supplier, updatedAt }, { merge: true });
      }
      await updateDoc(doc(db, PRODUCTS_COLLECTION, docSnap.id), { supplier: deleteField(), updatedAt });
      moved++;
    } catch (error) {
      console.error('No se pudo mover el proveedor de', docSnap.id, error);
      failed++;
    }
  }
  return { moved, failed };
}

export function subscribeToProductFinancials(
  onData: (financials: Map<string, Pick<Product, 'costPrice' | 'wholesalePrice'>>) => void,
  onError?: (err: unknown) => void
) {
  return onSnapshot(
    collection(db, PRODUCT_FINANCIALS_COLLECTION),
    (snapshot) => {
      const financials = new Map<string, Pick<Product, 'costPrice' | 'wholesalePrice'>>();
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        financials.set(docSnap.id, {
          costPrice: Number(data.costPrice) || 0,
          wholesalePrice: Number(data.wholesalePrice) || undefined
        });
      });
      onData(financials);
    },
    (error) => {
      console.error('Error subscribing to product financials:', error);
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.GET, PRODUCT_FINANCIALS_COLLECTION);
    }
  );
}

/**
 * Real-time listener for sales
 */
export function subscribeToSales(
  onData: (sales: Sale[]) => void,
  onError?: (err: unknown) => void
) {
  const colRef = collection(db, SALES_COLLECTION);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items: Sale[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        items.push({
          ...data,
          id: docSnap.id,
          costTotal: 0,
          netProfit: 0,
          items: (data.items || []).map((item: Sale['items'][number]) => ({
            ...item,
            unitCost: 0
          }))
        } as Sale);
      });
      items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      onData(items);
    },
    (error) => {
      console.error('Error subscribing to sales:', error);
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.GET, SALES_COLLECTION);
    }
  );
}

export function subscribeToSaleFinancials(
  onData: (financials: Map<string, Pick<Sale, 'costTotal' | 'netProfit' | 'items'>>) => void,
  onError?: (err: unknown) => void
) {
  return onSnapshot(
    collection(db, SALE_FINANCIALS_COLLECTION),
    (snapshot) => {
      const financials = new Map<string, Pick<Sale, 'costTotal' | 'netProfit' | 'items'>>();
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        financials.set(docSnap.id, {
          costTotal: Number(data.costTotal) || 0,
          netProfit: Number(data.netProfit) || 0,
          items: data.items || []
        });
      });
      onData(financials);
    },
    (error) => {
      console.error('Error subscribing to sale financials:', error);
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.GET, SALE_FINANCIALS_COLLECTION);
    }
  );
}

/**
 * Real-time listener for returns
 */
export function subscribeToReturns(
  onData: (returns: ReturnRecord[]) => void,
  onError?: (err: unknown) => void
) {
  const colRef = collection(db, RETURNS_COLLECTION);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items: ReturnRecord[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as ReturnRecord);
      });
      items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      onData(items);
    },
    (error) => {
      console.error('Error subscribing to returns:', error);
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.GET, RETURNS_COLLECTION);
    }
  );
}

/**
 * Real-time listener for adjustments
 */
export function subscribeToAdjustments(
  onData: (adj: StockAdjustment[]) => void,
  onError?: (err: unknown) => void
) {
  const colRef = collection(db, ADJUSTMENTS_COLLECTION);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items: StockAdjustment[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as StockAdjustment);
      });
      items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      onData(items);
    },
    (error) => {
      console.error('Error subscribing to adjustments:', error);
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.GET, ADJUSTMENTS_COLLECTION);
    }
  );
}

/**
 * Save or update a product in Firestore
 */
export async function syncProduct(product: Product, userRole: UserRole): Promise<void> {
  const docPath = `${PRODUCTS_COLLECTION}/${product.id}`;
  try {
    const docRef = doc(db, PRODUCTS_COLLECTION, product.id);
    const updatedAt = new Date().toISOString();
    const privateRef = doc(db, PRODUCT_PRIVATE_COLLECTION, product.id);
    if (userRole === 'admin') {
      const { costPrice, wholesalePrice, supplier, ...productFields } = product;
      const publicProduct = Object.fromEntries(
        Object.entries(productFields).filter(([, value]) => value !== undefined)
      );
      const batch = writeBatch(db);
      batch.set(docRef, {
        ...publicProduct,
        costPrice: deleteField(),
        wholesalePrice: deleteField(),
        supplier: deleteField(),
        updatedAt
      }, { merge: true });
      batch.set(privateRef, { supplier: (supplier || '').slice(0, 200), updatedAt }, { merge: true });
      batch.set(doc(db, PRODUCT_FINANCIALS_COLLECTION, product.id), {
        costPrice,
        wholesalePrice: wholesalePrice || 0,
        updatedAt
      }, { merge: true });
      await batch.commit();
    } else {
      const { costPrice, wholesalePrice, supplier, ...productFields } = product;
      const publicProduct = Object.fromEntries(
        Object.entries(productFields).filter(([, value]) => value !== undefined)
      );
      await setDoc(docRef, {
        ...publicProduct,
        updatedAt
      });
      if (supplier) {
        await setDoc(privateRef, { supplier: supplier.slice(0, 200), updatedAt }, { merge: true });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

/**
 * Update photo of a product specifically
 */
export async function syncProductPhotos(
  productId: string,
  colorVariantId: string | null,
  photoUrls: string[],
  userRole: UserRole
): Promise<{ imageUrl: string; imageUrls: string[]; colorVariants?: ProductColorVariant[] }> {
  const docPath = `${PRODUCTS_COLLECTION}/${productId}`;
  const docRef = doc(db, PRODUCTS_COLLECTION, productId);
  const uploadedPhotoRefs: ReturnType<typeof ref>[] = [];
  try {
    const productSnapshot = await getDoc(docRef);
    if (!productSnapshot.exists()) {
      throw new Error(`No existe el producto ${productId} en Firestore.`);
    }
    const productData = productSnapshot.data();
    const previousPhotos = colorVariantId
      ? ((productData.colorVariants || []).find((variant: ProductColorVariant) => variant.id === colorVariantId)?.photos || [])
      : (productData.imageUrls?.length ? productData.imageUrls : productData.imageUrl ? [productData.imageUrl] : []);
    const uploadedPhotos: string[] = [];
    for (const photoUrl of photoUrls) {
      if (!photoUrl.startsWith('data:')) {
        uploadedPhotos.push(photoUrl);
        continue;
      }
      const photoRef = ref(storage, `products/${productId}/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`);
      uploadedPhotoRefs.push(photoRef);
      const uploadedPhoto = await uploadString(photoRef, photoUrl, 'data_url', { contentType: 'image/jpeg' });
      uploadedPhotos.push(await getDownloadURL(uploadedPhoto.ref));
    }

    let updatedVariants = productData.colorVariants as ProductColorVariant[] | undefined;
    let imageUrls = productData.imageUrls || [];
    if (colorVariantId) {
      if (!Array.isArray(updatedVariants) || !updatedVariants.some(variant => variant.id === colorVariantId)) {
        throw new Error('No se encontró el color seleccionado para guardar sus fotos.');
      }
      updatedVariants = updatedVariants.map(variant =>
        variant.id === colorVariantId ? { ...variant, photos: uploadedPhotos } : variant
      );
      imageUrls = updatedVariants.flatMap(variant => variant.photos || []);
    } else {
      imageUrls = uploadedPhotos;
    }

    const imageUrl = colorVariantId
      ? updatedVariants?.find(variant => variant.id === colorVariantId)?.photos[0]
        || updatedVariants?.flatMap(variant => variant.photos || [])[0]
        || ''
      : uploadedPhotos[0] || '';

    if (userRole === 'vendedor') {
      const savePhotos = httpsCallable(functions, 'updateProductPhotos');
      await savePhotos({ productId, colorVariantId, photoUrls: uploadedPhotos });
    } else {
      await updateDoc(docRef, {
        ...(colorVariantId ? { colorVariants: updatedVariants } : { imageUrls }),
        imageUrl: imageUrl || '',
        updatedAt: new Date().toISOString()
      });
    }

    const retainedPhotos = new Set(uploadedPhotos);
    const productPhotoRefs: ReturnType<typeof ref>[] = previousPhotos.flatMap((photoUrl: string): ReturnType<typeof ref>[] => {
      if (retainedPhotos.has(photoUrl) || !photoUrl.startsWith('https://firebasestorage.googleapis.com/')) {
        return [];
      }
      const photoRef = ref(storage, photoUrl);
      return photoRef.fullPath.startsWith(`products/${productId}/`) ? [photoRef] : [];
    });
    await Promise.all(productPhotoRefs.map((photoRef: ReturnType<typeof ref>) => deleteObject(photoRef).catch((error: unknown) => {
      console.warn('Could not remove previous product photo from Storage:', error);
    })));

    return { imageUrl, imageUrls, colorVariants: updatedVariants };
  } catch (error) {
    await Promise.all(uploadedPhotoRefs.map(photoRef => deleteObject(photoRef).catch(cleanupError => {
      console.warn('Could not remove an unsaved product photo from Storage:', cleanupError);
    })));
    handleFirestoreError(error, OperationType.UPDATE, docPath);
    throw error;
  }
}

/**
 * Delete a product from Firestore
 */
export async function deleteProductFromFirestore(productId: string): Promise<void> {
  const docPath = `${PRODUCTS_COLLECTION}/${productId}`;
  try {
    await deleteDoc(doc(db, PRODUCTS_COLLECTION, productId));
    await deleteDoc(doc(db, PRODUCT_PRIVATE_COLLECTION, productId)).catch(() => undefined);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

/**
 * Record a sale and update product stock atomically or sequentially
 */
export async function syncSale(sale: Sale): Promise<void> {
  try {
    const completeSale = httpsCallable(functions, 'completeSale');
    await completeSale({ sale });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${SALES_COLLECTION}/${sale.id}`);
  }
}

export async function migrateFinancialData(): Promise<{ products: number; sales: number; conflicts: number }> {
  try {
    const migrate = httpsCallable<undefined, { products: number; sales: number; conflicts: number }>(
      functions,
      'migrateFinancialData'
    );
    const result = await migrate();
    return result.data;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'migrateFinancialData');
    throw error;
  }
}

/**
 * Record a return/exchange
 */
export async function syncReturn(
  returnRec: ReturnRecord
): Promise<void> {
  const returnPath = `${RETURNS_COLLECTION}/${returnRec.id}`;
  try {
    const completeReturn = httpsCallable(functions, 'completeReturn');
    await completeReturn({ returnRecord: returnRec });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, returnPath);
  }
}

/**
 * Check if the Firestore products collection is empty
 */
export async function isFirestoreCatalogEmpty(): Promise<boolean> {
  try {
    const snap = await getDocs(collection(db, PRODUCTS_COLLECTION));
    return snap.empty;
  } catch (e) {
    console.warn('Could not check if Firestore is empty:', e);
    return false;
  }
}

/**
 * Upload initial products to Firestore in batches of 200
 */
export async function uploadCatalogToFirestore(
  products: Product[],
  onProgress?: (count: number, total: number) => void
): Promise<void> {
  const batchSize = 150; // 3 escrituras por producto, límite de 500 por lote
  let processed = 0;

  for (let i = 0; i < products.length; i += batchSize) {
    const chunk = products.slice(i, i + batchSize);
    const batch = writeBatch(db);
    for (const prod of chunk) {
      const prodRef = doc(db, PRODUCTS_COLLECTION, prod.id);
      const { costPrice, wholesalePrice, supplier, ...publicProduct } = prod;
      batch.set(prodRef, {
        ...publicProduct,
        costPrice: deleteField(),
        wholesalePrice: deleteField(),
        supplier: deleteField()
      }, { merge: true });
      if (supplier) {
        batch.set(doc(db, PRODUCT_PRIVATE_COLLECTION, prod.id), {
          supplier: supplier.slice(0, 200),
          updatedAt: new Date().toISOString()
        }, { merge: true });
      }
      batch.set(doc(db, PRODUCT_FINANCIALS_COLLECTION, prod.id), {
        costPrice,
        wholesalePrice: wholesalePrice || 0
      }, { merge: true });
    }
    await batch.commit();
    processed += chunk.length;
    if (onProgress) {
      onProgress(processed, products.length);
    }
  }
}
