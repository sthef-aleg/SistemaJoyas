import { 
  collection, 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  getDocs,
  writeBatch
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Product, Sale, ReturnRecord, StockAdjustment } from '../types/jewelry';

const PRODUCTS_COLLECTION = 'products';
const SALES_COLLECTION = 'sales';
const RETURNS_COLLECTION = 'returns';
const ADJUSTMENTS_COLLECTION = 'adjustments';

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
        items.push(docSnap.data() as Product);
      });
      // Sort alphabetically or by SKU
      items.sort((a, b) => a.sku.localeCompare(b.sku, undefined, { numeric: true }));
      onData(items);
    },
    (error) => {
      console.error('Error subscribing to products:', error);
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.GET, PRODUCTS_COLLECTION);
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
        items.push(docSnap.data() as Sale);
      });
      items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      onData(items);
    },
    (error) => {
      console.error('Error subscribing to sales:', error);
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.GET, SALES_COLLECTION);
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
      handleFirestoreError(error, OperationType.GET, RETURNS_COLLECTION);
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
      handleFirestoreError(error, OperationType.GET, ADJUSTMENTS_COLLECTION);
    }
  );
}

/**
 * Save or update a product in Firestore
 */
export async function syncProduct(product: Product): Promise<void> {
  const docPath = `${PRODUCTS_COLLECTION}/${product.id}`;
  try {
    const docRef = doc(db, PRODUCTS_COLLECTION, product.id);
    await setDoc(docRef, {
      ...product,
      updatedAt: new Date().toISOString()
    }, { merge: true });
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
export async function syncSale(sale: Sale, updatedProducts: Product[]): Promise<void> {
  const salePath = `${SALES_COLLECTION}/${sale.id}`;
  try {
    const batch = writeBatch(db);
    // Add sale
    const saleRef = doc(db, SALES_COLLECTION, sale.id);
    batch.set(saleRef, sale);

    // Update affected product stocks
    for (const prod of updatedProducts) {
      const prodRef = doc(db, PRODUCTS_COLLECTION, prod.id);
      batch.update(prodRef, {
        stock: prod.stock,
        sizes: prod.sizes || [],
        updatedAt: new Date().toISOString()
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, salePath);
  }
}

/**
 * Record a return/exchange
 */
export async function syncReturn(returnRec: ReturnRecord, updatedProducts: Product[]): Promise<void> {
  const returnPath = `${RETURNS_COLLECTION}/${returnRec.id}`;
  try {
    const batch = writeBatch(db);
    const returnRef = doc(db, RETURNS_COLLECTION, returnRec.id);
    batch.set(returnRef, returnRec);

    for (const prod of updatedProducts) {
      const prodRef = doc(db, PRODUCTS_COLLECTION, prod.id);
      batch.update(prodRef, {
        stock: prod.stock,
        sizes: prod.sizes || [],
        updatedAt: new Date().toISOString()
      });
    }

    await batch.commit();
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
  const batchSize = 100;
  let processed = 0;

  for (let i = 0; i < products.length; i += batchSize) {
    const chunk = products.slice(i, i + batchSize);
    const batch = writeBatch(db);
    for (const prod of chunk) {
      const prodRef = doc(db, PRODUCTS_COLLECTION, prod.id);
      batch.set(prodRef, prod);
    }
    await batch.commit();
    processed += chunk.length;
    if (onProgress) {
      onProgress(processed, products.length);
    }
  }
}
