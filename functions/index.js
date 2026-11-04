const { initializeApp } = require('firebase-admin/app');
const { FieldValue, getFirestore } = require('firebase-admin/firestore');
const { HttpsError, onCall } = require('firebase-functions/v2/https');

const ADMIN_EMAILS = new Set(['charms.py23@gmail.com', 'sthefalegre@gmail.com']);
const EMPLOYEE_EMAILS = new Set(['ildasosa47@gmail.com', 'alegregranja@gmail.com']);
const ALLOWED_EMAILS = new Set([...ADMIN_EMAILS, ...EMPLOYEE_EMAILS]);
const app = initializeApp();
const db = getFirestore(app);

function requireAuthorizedUser(request, adminOnly = false) {
  const email = request.auth?.token?.email?.trim().toLowerCase();
  const provider = request.auth?.token?.firebase?.sign_in_provider;

  if (
    !request.auth
    || request.auth.token.email_verified !== true
    || provider !== 'google.com'
    || !ALLOWED_EMAILS.has(email)
  ) {
    throw new HttpsError('permission-denied', 'Esta cuenta no está autorizada.');
  }

  if (adminOnly && !ADMIN_EMAILS.has(email)) {
    throw new HttpsError('permission-denied', 'Se requiere una cuenta administradora.');
  }

  return email;
}

function finiteNumber(value, label, { minimum = 0 } = {}) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < minimum) {
    throw new HttpsError('invalid-argument', `El valor de ${label} no es válido.`);
  }
  return value;
}

function validDocumentId(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 128 && !value.includes('/');
}

function sanitizeProduct(data) {
  const { costPrice, wholesalePrice, ...publicData } = data;
  return publicData;
}

function productFinancials(data = {}) {
  return {
    costPrice: Number(data.costPrice) || 0,
    wholesalePrice: Number(data.wholesalePrice) || 0
  };
}

function sanitizeSale(data) {
  const {
    costTotal,
    netProfit,
    items = [],
    ...publicData
  } = data;
  return {
    ...publicData,
    items: items.map(({ unitCost, ...item }) => item)
  };
}

function saleFinancials(data = {}) {
  const items = (data.items || []).map((item) => ({
    productId: item.productId,
    unitCost: Number(item.unitCost) || 0,
    quantity: Number(item.quantity) || 0
  }));
  const costTotal = typeof data.costTotal === 'number'
    ? data.costTotal
    : items.reduce((total, item) => total + item.unitCost * item.quantity, 0);

  return {
    costTotal,
    netProfit: typeof data.netProfit === 'number' ? data.netProfit : (Number(data.total) || 0) - costTotal,
    items
  };
}

function safeSaleItem(item, product, unitCost) {
  const quantity = finiteNumber(item.quantity, 'cantidad', { minimum: 1 });
  if (!Number.isInteger(quantity) || quantity > 100) {
    throw new HttpsError('invalid-argument', 'La cantidad de un artículo no es válida.');
  }

  const unitPrice = finiteNumber(item.unitPrice, 'precio unitario');
  const size = typeof item.size === 'string' && item.size ? item.size : undefined;
  const colorVariantId = typeof item.colorVariantId === 'string' && item.colorVariantId
    ? item.colorVariantId
    : undefined;
  const colorVariant = Array.isArray(product.colorVariants)
    ? product.colorVariants.find((variant) => variant.id === colorVariantId)
    : null;
  if (product.hasSizes && !size) {
    throw new HttpsError('invalid-argument', 'Debes especificar el talle del artículo.');
  }
  if (Array.isArray(product.colorVariants) && product.colorVariants.length > 0 && !colorVariant) {
    throw new HttpsError('invalid-argument', 'Debes especificar el color del artículo.');
  }
  if (colorVariantId && !colorVariant) {
    throw new HttpsError('invalid-argument', 'El color del artículo no existe en el catálogo.');
  }

  return {
    productId: product.id,
    sku: product.sku,
    productName: product.name,
    category: product.category,
    material: product.material,
    unitCost,
    unitPrice,
    quantity,
    ...(size ? { size } : {}),
    ...(colorVariant ? { colorVariantId: colorVariant.id, color: colorVariant.color } : {}),
    ...(typeof item.discountPercent === 'number' ? { discountPercent: item.discountPercent } : {}),
    subtotal: unitPrice * quantity
  };
}

exports.completeSale = onCall({ timeoutSeconds: 60 }, async (request) => {
  const email = requireAuthorizedUser(request);
  const submittedSale = request.data?.sale;

  if (
    !submittedSale
    || !validDocumentId(submittedSale.id)
    || typeof submittedSale.ticketNumber !== 'string'
    || submittedSale.ticketNumber.length < 1
    || submittedSale.ticketNumber.length > 40
    || !Array.isArray(submittedSale.items)
    || submittedSale.items.length < 1
    || submittedSale.items.length > 100
    || !['efectivo', 'transferencia', 'tarjeta_debito', 'tarjeta_credito', 'mixto'].includes(submittedSale.paymentMethod)
  ) {
    throw new HttpsError('invalid-argument', 'Los datos de la venta están incompletos.');
  }

  const priceTier = ADMIN_EMAILS.has(email) && submittedSale.priceTier === 'mayorista'
    ? 'mayorista'
    : 'minorista';
  const saleRef = db.collection('sales').doc(submittedSale.id);
  const saleFinancialRef = db.collection('saleFinancials').doc(submittedSale.id);
  const lineItems = submittedSale.items;

  await db.runTransaction(async (transaction) => {
    const existingSale = await transaction.get(saleRef);
    if (existingSale.exists) {
      throw new HttpsError('already-exists', 'Esta venta ya fue registrada.');
    }

    const submittedProductIds = lineItems.map((item) => item?.productId);
    if (submittedProductIds.some((id) => typeof id !== 'string' || id.length < 1 || id.length > 128)) {
      throw new HttpsError('invalid-argument', 'Hay artículos con un producto inválido.');
    }
    const productIds = [...new Set(submittedProductIds)];

    const productRefs = productIds.map((id) => db.collection('products').doc(id));
    const financialRefs = productIds.map((id) => db.collection('productFinancials').doc(id));
    const [productSnapshots, financialSnapshots] = await Promise.all([
      Promise.all(productRefs.map((ref) => transaction.get(ref))),
      Promise.all(financialRefs.map((ref) => transaction.get(ref)))
    ]);

    const products = new Map(productSnapshots.map((snapshot) => [snapshot.id, snapshot.data()]));
    const financials = new Map(
      financialSnapshots
        .filter((snapshot) => snapshot.exists)
        .map((snapshot) => [snapshot.id, snapshot.data()])
    );
    const quantitiesByProduct = new Map();
    const saleItems = lineItems.map((item) => {
      const product = products.get(item.productId);
      const financial = financials.get(item.productId) || { costPrice: 0, wholesalePrice: 0 };
      if (!product) {
        throw new HttpsError('failed-precondition', 'Falta información de un producto del catálogo.');
      }

      const colorVariant = Array.isArray(product.colorVariants)
        ? product.colorVariants.find((variant) => variant.id === item.colorVariantId)
        : null;
      const expectedPrice = priceTier === 'mayorista' && Number(financial.wholesalePrice) > 0
        ? Number(financial.wholesalePrice)
        : Number(colorVariant?.sellingPrice ?? product.sellingPrice);
      if (item.unitPrice !== expectedPrice) {
        throw new HttpsError('failed-precondition', 'El precio del catálogo cambió. Actualiza la venta e intenta de nuevo.');
      }

      const unitCost = finiteNumber(Number(financial.costPrice), 'costo');
      const normalizedItem = safeSaleItem(item, { ...product, id: item.productId }, unitCost);
      const stockKey = `${item.productId}:${normalizedItem.size || ''}:${normalizedItem.colorVariantId || ''}`;
      quantitiesByProduct.set(stockKey, (quantitiesByProduct.get(stockKey) || 0) + normalizedItem.quantity);
      return normalizedItem;
    });

    const subtotal = saleItems.reduce((sum, item) => sum + item.subtotal, 0);
    const discountTotal = finiteNumber(submittedSale.discountTotal, 'descuento');
    const total = finiteNumber(submittedSale.total, 'total');
    if (
      discountTotal > subtotal
      || Math.abs(Number(submittedSale.subtotal) - subtotal) > 0.01
      || Math.abs(total - (subtotal - discountTotal)) > 0.01
    ) {
      throw new HttpsError('invalid-argument', 'El total de la venta no coincide con sus artículos.');
    }

    for (const productId of productIds) {
      const product = products.get(productId);
      const productRef = db.collection('products').doc(productId);
      const productItems = saleItems.filter((item) => item.productId === productId);
      const soldSizes = productItems.filter((item) => item.size);
      let updatedSizes = product.sizes || [];

      if (product.hasSizes && soldSizes.length !== productItems.length) {
        throw new HttpsError('invalid-argument', 'El talle de un artículo no es válido.');
      }

      if (Array.isArray(product.colorVariants) && product.colorVariants.length > 0) {
        const soldVariants = productItems.filter((item) => item.colorVariantId);
        if (soldVariants.length !== productItems.length) {
          throw new HttpsError('invalid-argument', 'El color de un artículo no es válido.');
        }
        const updatedVariants = product.colorVariants.map((variant) => {
          const quantity = quantitiesByProduct.get(`${productId}::${variant.id}`) || 0;
          if (quantity > variant.stock) {
            throw new HttpsError('failed-precondition', `No hay suficiente stock de color ${variant.color} para ${product.name}.`);
          }
          return { ...variant, stock: variant.stock - quantity };
        });
        const updatedStock = updatedVariants.reduce((total, variant) => total + variant.stock, 0);
        transaction.update(productRef, {
          colorVariants: updatedVariants,
          stock: updatedStock,
          updatedAt: new Date().toISOString()
        });
      } else if (product.hasSizes) {
        updatedSizes = updatedSizes.map((stockItem) => {
          const quantity = quantitiesByProduct.get(`${productId}:${stockItem.size}:`) || 0;
          if (quantity > stockItem.stock) {
            throw new HttpsError('failed-precondition', `No hay suficiente stock para ${product.name}, talle ${stockItem.size}.`);
          }
          return { ...stockItem, stock: stockItem.stock - quantity };
        });
      } else {
        const quantity = quantitiesByProduct.get(`${productId}::`) || 0;
        if (quantity > product.stock) {
          throw new HttpsError('failed-precondition', `No hay suficiente stock para ${product.name}.`);
        }
      }

      if (!Array.isArray(product.colorVariants) || product.colorVariants.length === 0) {
        const totalQuantity = productItems.reduce((sum, item) => sum + item.quantity, 0);
        transaction.update(productRef, {
          stock: product.stock - totalQuantity,
          sizes: updatedSizes,
          updatedAt: new Date().toISOString()
        });
      }
    }

    const costTotal = saleItems.reduce((sum, item) => sum + item.unitCost * item.quantity, 0);
    const { costTotal: ignoredCost, netProfit: ignoredProfit, ...publicSubmittedSale } = submittedSale;
    const publicSale = sanitizeSale({
      ...publicSubmittedSale,
      items: saleItems,
      date: new Date().toISOString(),
      status: 'completada',
      priceTier,
      createdByEmail: email,
      costTotal,
      netProfit: total - costTotal
    });

    transaction.set(saleRef, publicSale);
    transaction.set(saleFinancialRef, {
      costTotal,
      netProfit: total - costTotal,
      items: saleItems.map(({ productId, unitCost, quantity }) => ({ productId, unitCost, quantity })),
      createdAt: FieldValue.serverTimestamp()
    });
  });

  return { saleId: submittedSale.id };
});

exports.updateProductPhotos = onCall({ timeoutSeconds: 60 }, async (request) => {
  requireAuthorizedUser(request);
  const { productId, colorVariantId, photoUrls } = request.data || {};

  if (
    !validDocumentId(productId)
    || (colorVariantId !== null && (typeof colorVariantId !== 'string' || colorVariantId.length > 128))
    || !Array.isArray(photoUrls)
    || photoUrls.length > 50
    || photoUrls.some((url) => (
      typeof url !== 'string'
      || url.length > 2048
      || !url.startsWith('https://')
    ))
  ) {
    throw new HttpsError('invalid-argument', 'Los datos de las fotos no son válidos.');
  }

  const productRef = db.collection('products').doc(productId);
  await db.runTransaction(async (transaction) => {
    const productSnapshot = await transaction.get(productRef);
    if (!productSnapshot.exists) {
      throw new HttpsError('not-found', 'No se encontró el producto.');
    }

    const product = productSnapshot.data();
    const updates = { imageUrl: photoUrls[0] || '', updatedAt: new Date().toISOString() };
    if (colorVariantId !== null) {
      if (!Array.isArray(product.colorVariants)) {
        throw new HttpsError('failed-precondition', 'El producto no tiene variantes de color.');
      }
      const variantExists = product.colorVariants.some((variant) => variant.id === colorVariantId);
      if (!variantExists) {
        throw new HttpsError('not-found', 'No se encontró el color seleccionado.');
      }
      updates.colorVariants = product.colorVariants.map((variant) => (
        variant.id === colorVariantId ? { ...variant, photos: photoUrls } : variant
      ));
      updates.imageUrl = updates.colorVariants.find((variant) => variant.photos?.length)?.photos[0] || '';
    } else {
      updates.imageUrls = photoUrls;
    }
    transaction.update(productRef, updates);
  });

  return { productId };
});

exports.completeReturn = onCall({ timeoutSeconds: 60 }, async (request) => {
  const email = requireAuthorizedUser(request);
  const submittedReturn = request.data?.returnRecord;
  const isAdministrator = ADMIN_EMAILS.has(email);

  if (
    !submittedReturn
    || !validDocumentId(submittedReturn.id)
    || !validDocumentId(submittedReturn.productId)
    || (submittedReturn.saleId !== undefined && !validDocumentId(submittedReturn.saleId))
    || (submittedReturn.exchangedForProductId !== undefined && !validDocumentId(submittedReturn.exchangedForProductId))
    || (submittedReturn.colorVariantId !== undefined && !validDocumentId(submittedReturn.colorVariantId))
    || (submittedReturn.exchangedForColorVariantId !== undefined && !validDocumentId(submittedReturn.exchangedForColorVariantId))
    || !Number.isInteger(submittedReturn.quantity)
    || submittedReturn.quantity < 1
    || submittedReturn.quantity > 100
    || !['reingreso_stock', 'baja_defectuoso'].includes(submittedReturn.resolution)
    || !['cambio_talle', 'falla_broche', 'cambio_modelo', 'disconformidad', 'devolucion_dinero'].includes(submittedReturn.reason)
    || typeof submittedReturn.refundAmount !== 'number'
    || !Number.isFinite(submittedReturn.refundAmount)
    || submittedReturn.refundAmount < 0
    || !Number.isFinite(submittedReturn.differenceAmount)
  ) {
    throw new HttpsError('invalid-argument', 'Los datos de la devolución no son válidos.');
  }

  if (!isAdministrator && typeof submittedReturn.saleId !== 'string') {
    throw new HttpsError('permission-denied', 'La empleada debe vincular la devolución a una venta registrada.');
  }

  const returnRef = db.collection('returns').doc(submittedReturn.id);
  const returnedProductRef = db.collection('products').doc(submittedReturn.productId);
  const saleRef = typeof submittedReturn.saleId === 'string'
    ? db.collection('sales').doc(submittedReturn.saleId)
    : null;
  const exchangedProductRef = typeof submittedReturn.exchangedForProductId === 'string'
    ? db.collection('products').doc(submittedReturn.exchangedForProductId)
    : null;
  let updatedSaleStatus;

  await db.runTransaction(async (transaction) => {
    const [existingReturn, returnedProductSnapshot, saleSnapshot, exchangedProductSnapshot, priorReturnsSnapshot] = await Promise.all([
      transaction.get(returnRef),
      transaction.get(returnedProductRef),
      saleRef ? transaction.get(saleRef) : Promise.resolve(null),
      exchangedProductRef ? transaction.get(exchangedProductRef) : Promise.resolve(null),
      saleRef ? transaction.get(db.collection('returns').where('saleId', '==', submittedReturn.saleId)) : Promise.resolve(null)
    ]);

    if (existingReturn.exists) {
      throw new HttpsError('already-exists', 'Esta devolución ya fue registrada.');
    }

    if (!returnedProductSnapshot.exists) {
      throw new HttpsError('not-found', 'No se encontró el producto devuelto.');
    }
    const returnedProduct = returnedProductSnapshot.data();
    const returnedSize = typeof submittedReturn.size === 'string' ? submittedReturn.size : '';
    const returnedColorVariantId = typeof submittedReturn.colorVariantId === 'string' ? submittedReturn.colorVariantId : '';
    let returnedColorVariants = returnedProduct.colorVariants || [];
    const returnedColorVariant = returnedColorVariants.find((variant) => variant.id === returnedColorVariantId);
    if (returnedColorVariants.length > 0 && !returnedColorVariant) {
      throw new HttpsError('invalid-argument', 'Debes especificar el color devuelto.');
    }
    if (returnedColorVariantId && !returnedColorVariant) {
      throw new HttpsError('invalid-argument', 'El color devuelto no existe en el catálogo.');
    }
    if (returnedColorVariant && submittedReturn.resolution === 'reingreso_stock') {
      returnedColorVariants = returnedColorVariants.map((variant) => variant.id === returnedColorVariantId
        ? { ...variant, stock: variant.stock + submittedReturn.quantity }
        : variant);
    }
    let returnedSizes = returnedProduct.sizes || [];
    if (returnedProduct.hasSizes) {
      const sizeIndex = returnedSizes.findIndex((size) => size.size === returnedSize);
      if (sizeIndex < 0) {
        throw new HttpsError('invalid-argument', 'El talle devuelto no existe en el catálogo.');
      }
      if (submittedReturn.resolution === 'reingreso_stock') {
        returnedSizes = returnedSizes.map((size, index) => index === sizeIndex
          ? { ...size, stock: size.stock + submittedReturn.quantity }
          : size);
      }
    } else if (returnedSize) {
      throw new HttpsError('invalid-argument', 'El producto no admite talles.');
    }

    if (saleRef) {
      if (!saleSnapshot?.exists) {
        throw new HttpsError('not-found', 'No se encontró la venta asociada.');
      }
      const sale = saleSnapshot.data();
      const soldItems = (sale.items || []).filter((item) =>
        item.productId === submittedReturn.productId
        && (item.size || '') === returnedSize
        && (item.colorVariantId || '') === returnedColorVariantId
      );
      if (soldItems.length === 0) {
        throw new HttpsError('failed-precondition', 'El producto devuelto no aparece en la venta asociada.');
      }
      const priorReturns = priorReturnsSnapshot?.docs || [];
      const alreadyReturned = priorReturns.reduce((total, doc) => {
        const previous = doc.data();
        return previous.productId === submittedReturn.productId
          && (previous.size || '') === returnedSize
          && (previous.colorVariantId || '') === returnedColorVariantId
          ? total + Number(previous.quantity || 0)
          : total;
      }, 0);
      const soldQuantity = soldItems.reduce((total, item) => total + Number(item.quantity || 0), 0);
      if (alreadyReturned + submittedReturn.quantity > soldQuantity) {
        throw new HttpsError('failed-precondition', 'La cantidad devuelta supera la cantidad registrada en la venta.');
      }
      const refundLimit = soldItems.reduce((total, item) => total + Number(item.unitPrice || 0) * Number(item.quantity || 0), 0);
      const priorRefunds = priorReturns.reduce((total, doc) => {
        const previous = doc.data();
        return previous.productId === submittedReturn.productId
          && (previous.size || '') === returnedSize
          && (previous.colorVariantId || '') === returnedColorVariantId
          ? total + Number(previous.refundAmount || 0)
          : total;
      }, 0);
      if (priorRefunds + submittedReturn.refundAmount > refundLimit) {
        throw new HttpsError('failed-precondition', 'El importe devuelto supera el valor registrado en la venta.');
      }
      const totalSoldQuantity = (sale.items || []).reduce((total, item) => total + Number(item.quantity || 0), 0);
      const totalReturnedQuantity = priorReturns.reduce((total, doc) => total + Number(doc.data().quantity || 0), 0)
        + submittedReturn.quantity;
      updatedSaleStatus = totalReturnedQuantity >= totalSoldQuantity ? 'devuelta_total' : 'devolucion_parcial';
    }

    const stockUpdates = new Map([[returnedProductSnapshot.id, {
      ref: returnedProductRef,
      product: returnedProduct,
      stockDelta: submittedReturn.resolution === 'reingreso_stock' ? submittedReturn.quantity : 0,
      sizes: returnedSizes,
      colorVariants: returnedColorVariants
    }]]);

    if (exchangedProductRef) {
      if (!exchangedProductSnapshot?.exists) {
        throw new HttpsError('not-found', 'No se encontró el producto entregado en el cambio.');
      }
      const exchangedProduct = exchangedProductSnapshot.data();
      const update = stockUpdates.get(exchangedProductSnapshot.id) || {
        ref: exchangedProductRef,
        product: exchangedProduct,
        stockDelta: 0,
        sizes: exchangedProduct.sizes || [],
        colorVariants: exchangedProduct.colorVariants || []
      };
      update.stockDelta -= 1;
      if (Array.isArray(exchangedProduct.colorVariants) && exchangedProduct.colorVariants.length > 0) {
        const exchangedColorVariantId = typeof submittedReturn.exchangedForColorVariantId === 'string'
          ? submittedReturn.exchangedForColorVariantId
          : '';
        const exchangedVariant = update.colorVariants.find((variant) => variant.id === exchangedColorVariantId);
        if (!exchangedVariant || exchangedVariant.stock < 1) {
          throw new HttpsError('failed-precondition', 'Selecciona un color con stock para el cambio.');
        }
        update.colorVariants = update.colorVariants.map((variant) => variant.id === exchangedColorVariantId
          ? { ...variant, stock: variant.stock - 1 }
          : variant);
      } else if (submittedReturn.exchangedForColorVariantId) {
        throw new HttpsError('invalid-argument', 'El producto de reemplazo no tiene variantes de color.');
      } else if (exchangedProduct.hasSizes) {
        const availableIndex = update.sizes.findIndex((size) => size.stock > 0);
        if (availableIndex < 0) {
          throw new HttpsError('failed-precondition', 'No hay stock disponible para el producto del cambio.');
        }
        update.sizes = update.sizes.map((size, index) => index === availableIndex
          ? { ...size, stock: size.stock - 1 }
          : size);
      } else if (exchangedProduct.stock < 1) {
        throw new HttpsError('failed-precondition', 'No hay stock disponible para el producto del cambio.');
      }
      stockUpdates.set(exchangedProductSnapshot.id, update);
    }

    for (const update of stockUpdates.values()) {
      if (update.product.stock + update.stockDelta < 0) {
        throw new HttpsError('failed-precondition', 'El stock del producto no puede quedar negativo.');
      }
      transaction.update(update.ref, {
        stock: update.product.stock + update.stockDelta,
        sizes: update.sizes,
        ...(Array.isArray(update.product.colorVariants) && update.product.colorVariants.length > 0
          ? { colorVariants: update.colorVariants }
          : {}),
        updatedAt: new Date().toISOString()
      });
    }

    const returnRecord = {
      id: submittedReturn.id,
      returnNumber: typeof submittedReturn.returnNumber === 'string' ? submittedReturn.returnNumber.slice(0, 40) : `DEV-${submittedReturn.id}`,
      date: new Date().toISOString(),
      ...(saleRef ? { saleId: submittedReturn.saleId, ticketNumber: saleSnapshot.data().ticketNumber || '' } : {}),
      productId: returnedProductSnapshot.id,
      productName: returnedProduct.name,
      sku: returnedProduct.sku,
      ...(returnedSize ? { size: returnedSize } : {}),
      ...(returnedColorVariant ? {
        colorVariantId: returnedColorVariant.id,
        color: returnedColorVariant.color
      } : {}),
      quantity: submittedReturn.quantity,
      refundAmount: submittedReturn.refundAmount,
      reason: submittedReturn.reason,
      resolution: submittedReturn.resolution,
      ...(typeof submittedReturn.notes === 'string' ? { notes: submittedReturn.notes.slice(0, 500) } : {}),
      ...(typeof submittedReturn.customerName === 'string' ? { customerName: submittedReturn.customerName.slice(0, 200) } : {}),
      ...(exchangedProductRef ? {
        exchangedForProductId: exchangedProductSnapshot.id,
        ...(typeof submittedReturn.exchangedForColorVariantId === 'string'
          ? { exchangedForColorVariantId: submittedReturn.exchangedForColorVariantId }
          : {}),
        exchangedForProductName: exchangedProductSnapshot.data().name
      } : {}),
      differenceAmount: submittedReturn.differenceAmount
    };

    transaction.create(returnRef, returnRecord);
    if (saleRef) {
      transaction.update(saleRef, { status: updatedSaleStatus });
    }
  });

  return { returnId: submittedReturn.id };
});

exports.migrateFinancialData = onCall({ timeoutSeconds: 540, memory: '1GiB' }, async (request) => {
  requireAuthorizedUser(request, true);

  let migratedProducts = 0;
  let migratedSales = 0;
  let batch = db.batch();
  let writeCount = 0;

  const commitIfNeeded = async () => {
    if (writeCount >= 400) {
      await batch.commit();
      batch = db.batch();
      writeCount = 0;
    }
  };

  const currentProducts = await db.collection('products').get();
  const currentProductFinancials = await db.collection('productFinancials').get();
  const financialIds = new Set(currentProductFinancials.docs.map((document) => document.id));

  for (const productSnapshot of currentProducts.docs) {
    const product = productSnapshot.data();

    if (!financialIds.has(productSnapshot.id)) {
      batch.set(db.collection('productFinancials').doc(productSnapshot.id), {
        ...productFinancials(product),
        updatedAt: new Date().toISOString()
      });
      writeCount++;
    }

    if (product.costPrice !== undefined || product.wholesalePrice !== undefined) {
      batch.update(productSnapshot.ref, {
        costPrice: FieldValue.delete(),
        wholesalePrice: FieldValue.delete()
      });
      migratedProducts++;
      writeCount++;
    }
    await commitIfNeeded();
  }

  const currentSales = await db.collection('sales').get();
  const currentSaleFinancials = await db.collection('saleFinancials').get();
  const saleFinancialIds = new Set(currentSaleFinancials.docs.map((document) => document.id));

  for (const saleSnapshot of currentSales.docs) {
    const sale = saleSnapshot.data();

    if (!saleFinancialIds.has(saleSnapshot.id)) {
      batch.set(db.collection('saleFinancials').doc(saleSnapshot.id), {
        ...saleFinancials(sale),
        migratedAt: FieldValue.serverTimestamp()
      });
      writeCount++;
    }
    if (sale.costTotal !== undefined || sale.netProfit !== undefined || sale.items?.some((item) => item.unitCost !== undefined)) {
      batch.update(saleSnapshot.ref, sanitizeSale(sale));
      migratedSales++;
      writeCount++;
    }
    await commitIfNeeded();
  }

  if (writeCount > 0) await batch.commit();

  await db.doc('system/financial-data-migration').set({
    completedAt: FieldValue.serverTimestamp(),
    migratedProducts,
    migratedSales
  });

  return { products: migratedProducts, sales: migratedSales, conflicts: 0 };
});
