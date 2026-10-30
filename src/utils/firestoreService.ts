import { 
  collection, 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  getDocs,
  writeBatch,
  deleteField
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions, handleFirestoreError, OperationType } from '../firebase';
import { Product, Sale, ReturnRecord, StockAdjustment, UserRole } from '../types/jewelry';

const PRODUCTS_COLLECTION = 'products';
const SALES_COLLECTION = 'sales';
const RETURNS_COLLECTION = 'returns';
const ADJUSTMENTS_COLLECTION = 'adjustments';
const PRODUCT_FINANCIALS_COLLECTION = 'productFinancials';
const SALE_FINANCIALS_COLLECTION = 'saleFinancials';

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
    if (userRole === 'admin') {
      const { costPrice, wholesalePrice, ...publicProduct } = product;
      const batch = writeBatch(db);
      batch.set(docRef, {
        ...publicProduct,
        costPrice: deleteField(),
        wholesalePrice: deleteField(),
        updatedAt
      }, { merge: true });
      batch.set(doc(db, PRODUCT_FINANCIALS_COLLECTION, product.id), {
        costPrice,
        wholesalePrice: wholesalePrice || 0,
        updatedAt
      }, { merge: true });
      await batch.commit();
    } else {
      await updateDoc(docRef, {
        stock: product.stock,
        sizes: product.sizes || [],
        updatedAt
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

/**
 * Update photo of a product specifically
 */
export async function syncProductPhoto(productId: string, imageUrl: string): Promise<void> {
  const docPath = `${PRODUCTS_COLLECTION}/${productId}`;
  try {
    const docRef = doc(db, PRODUCTS_COLLECTION, productId);
    await updateDoc(docRef, {
      imageUrl,
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

/**
 * Delete a product from Firestore
 */
export async function deleteProductFromFirestore(productId: string): Promise<void> {
  const docPath = `${PRODUCTS_COLLECTION}/${productId}`;
  try {
    await deleteDoc(doc(db, PRODUCTS_COLLECTION, productId));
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
  const batchSize = 200;
  let processed = 0;

  for (let i = 0; i < products.length; i += batchSize) {
    const chunk = products.slice(i, i + batchSize);
    const batch = writeBatch(db);
    for (const prod of chunk) {
      const prodRef = doc(db, PRODUCTS_COLLECTION, prod.id);
      const { costPrice, wholesalePrice, ...publicProduct } = prod;
      batch.set(prodRef, {
        ...publicProduct,
        costPrice: deleteField(),
        wholesalePrice: deleteField()
      }, { merge: true });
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
