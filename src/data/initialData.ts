import { Product, Sale, ReturnRecord, StockAdjustment } from '../types/jewelry';

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-001',
    sku: 'AC-ANI-01',
    name: 'Anillo Trilogía Acero 316L & Baño Dorado',
    category: 'anillos',
    material: 'acero_dorado_pvd',
    costPrice: 28000,
    sellingPrice: 75000,
    stock: 2, // Alerta: Stock Bajo!
    minStockAlert: 4,
    hasSizes: true,
    sizes: [
      { size: '16', stock: 0 },
      { size: '17', stock: 1 },
      { size: '18', stock: 1 },
      { size: '19', stock: 0 }
    ],
    imageUrl: "",
    description: 'Tres alianzas entrelazadas en acero quirúrgico hipoalergénico con baño PVD dorado de alta resistencia.',
    supplier: 'Distribuidora Nova Joyas',
    waterproof: true,
    hypoallergenic: true,
    createdAt: '2026-08-10T10:00:00Z',
    updatedAt: '2026-10-24T14:30:00Z'
  },
  {
    id: 'prod-002',
    sku: 'AC-ANI-02',
    name: 'Anillo Simple Minimalist 2mm Acero Pulido',
    category: 'anillos',
    material: 'acero_quirurgico_316l',
    costPrice: 15000,
    sellingPrice: 40000,
    stock: 14,
    minStockAlert: 5,
    hasSizes: true,
    sizes: [
      { size: '15', stock: 3 },
      { size: '16', stock: 4 },
      { size: '17', stock: 4 },
      { size: '18', stock: 3 }
    ],
    imageUrl: "",
    description: 'Anillo básico satinado/espejo ideal para apilar (stacking). Resistente al agua y perfume.',
    supplier: 'Acero Mayorista Central',
    waterproof: true,
    hypoallergenic: true,
    createdAt: '2026-08-12T10:00:00Z',
    updatedAt: '2026-10-20T09:00:00Z'
  },
  {
    id: 'prod-003',
    sku: 'AC-COL-01',
    name: 'Collar Medalla Martillada Baño Oro PVD',
    category: 'collares',
    material: 'acero_dorado_pvd',
    costPrice: 45000,
    sellingPrice: 120000,
    stock: 1, // Alerta: Stock Muy Bajo!
    minStockAlert: 3,
    hasSizes: false,
    imageUrl: "",
    description: 'Cadena de eslabón forzado 45cm con dije circular efecto martillado y micro circón central.',
    supplier: 'Importaciones Apolo',
    waterproof: true,
    hypoallergenic: true,
    createdAt: '2026-08-15T12:00:00Z',
    updatedAt: '2026-10-25T11:20:00Z'
  },
  {
    id: 'prod-004',
    sku: 'AC-COL-02',
    name: 'Cadena Serpiente Flat Snake 3mm Acero Blanco',
    category: 'collares',
    material: 'acero_quirurgico_316l',
    costPrice: 35000,
    sellingPrice: 90000,
    stock: 8,
    minStockAlert: 3,
    hasSizes: false,
    imageUrl: "",
    description: 'Gargantilla modelo víbora plana en acero quirúrgico 316L pulido espejo. Longitud 40cm + extensor 5cm.',
    supplier: 'Distribuidora Nova Joyas',
    waterproof: true,
    hypoallergenic: true,
    createdAt: '2026-09-01T10:00:00Z',
    updatedAt: '2026-10-22T16:00:00Z'
  },
  {
    id: 'prod-005',
    sku: 'AC-ARO-01',
    name: 'Argollitas Clicker Pavé Micro Circón (Par)',
    category: 'aros',
    material: 'acero_quirurgico_316l',
    costPrice: 25000,
    sellingPrice: 65000,
    stock: 0, // Alerta: Agotado!
    minStockAlert: 3,
    hasSizes: false,
    imageUrl: "",
    description: 'Argollas clicker de 12mm con fila frontal engarzada de circonitas cúbicas suizas AAA.',
    supplier: 'Bijou & Gems Import',
    waterproof: true,
    hypoallergenic: true,
    createdAt: '2026-08-20T10:00:00Z',
    updatedAt: '2026-10-25T17:00:00Z'
  },
  {
    id: 'prod-006',
    sku: 'AC-ARO-02',
    name: 'Aritos Solitarios Punto de Luz 5mm Acero 316L',
    category: 'aros',
    material: 'acero_quirurgico_316l',
    costPrice: 12000,
    sellingPrice: 35000,
    stock: 18,
    minStockAlert: 5,
    hasSizes: false,
    imageUrl: "",
    description: 'Aros con perno pasante y traba de seguridad mariposa. Piedra engarzada a 6 garras.',
    supplier: 'Acero Mayorista Central',
    waterproof: true,
    hypoallergenic: true,
    createdAt: '2026-08-25T10:00:00Z',
    updatedAt: '2026-10-21T18:00:00Z'
  },
  {
    id: 'prod-007',
    sku: 'AC-PUL-01',
    name: 'Brazalete Rígido Espejo con Cierre Oculto',
    category: 'pulseras',
    material: 'acero_quirurgico_316l',
    costPrice: 42000,
    sellingPrice: 110000,
    stock: 5,
    minStockAlert: 3,
    hasSizes: false,
    imageUrl: "",
    description: 'Brazalete oval ergonómico estilo bangle en acero macizo pulido de alta gama.',
    supplier: 'Distribuidora Nova Joyas',
    waterproof: true,
    hypoallergenic: true,
    createdAt: '2026-09-02T10:00:00Z',
    updatedAt: '2026-10-20T11:00:00Z'
  },
  {
    id: 'prod-008',
    sku: 'AC-PUL-02',
    name: 'Pulsera Dijes Charms Colgantes Corazón y Luna',
    category: 'pulseras',
    material: 'acero_quirurgico_316l',
    costPrice: 32000,
    sellingPrice: 85000,
    stock: 2, // Alerta: Stock Bajo!
    minStockAlert: 4,
    hasSizes: false,
    imageUrl: "",
    description: 'Pulsera de eslabones roló con 5 dijes móviles grabables. Mosquetón reforzado.',
    supplier: 'Bijou & Gems Import',
    waterproof: true,
    hypoallergenic: true,
    createdAt: '2026-09-10T10:00:00Z',
    updatedAt: '2026-10-23T15:00:00Z'
  },
  {
    id: 'prod-009',
    sku: 'BJ-COL-01',
    name: 'Gargantilla Choker Perlas de Río Fantasía & Broche Gold',
    category: 'collares',
    material: 'perlas_fantasia',
    costPrice: 28000,
    sellingPrice: 70000,
    stock: 6,
    minStockAlert: 3,
    hasSizes: false,
    imageUrl: "",
    description: 'Bijouterie fina con perlas barrocas sintéticas de alto lustre y cierre marinero enchapado.',
    supplier: 'Creaciones Bijou Chic',
    waterproof: false,
    hypoallergenic: false,
    createdAt: '2026-09-15T10:00:00Z',
    updatedAt: '2026-10-18T10:00:00Z'
  },
  {
    id: 'prod-010',
    sku: 'AC-TOB-01',
    name: 'Tobillera Bolitas 3mm Acero Quirúrgico Resistente al Agua',
    category: 'tobilleras',
    material: 'acero_quirurgico_316l',
    costPrice: 18000,
    sellingPrice: 48000,
    stock: 9,
    minStockAlert: 4,
    hasSizes: false,
    imageUrl: "",
    description: 'Ideal para uso diario continuo. No pierde brillo ni mancha la piel con el agua.',
    supplier: 'Acero Mayorista Central',
    waterproof: true,
    hypoallergenic: true,
    createdAt: '2026-09-20T10:00:00Z',
    updatedAt: '2026-10-19T14:00:00Z'
  },
  {
    id: 'prod-011',
    sku: 'AC-SET-01',
    name: 'Set Dúo Cadena Eslabones + Pulsera Combinada Rose Gold',
    category: 'sets',
    material: 'acero_rose_gold',
    costPrice: 65000,
    sellingPrice: 165000,
    stock: 3, // Alerta: Límite
    minStockAlert: 3,
    hasSizes: false,
    imageUrl: "",
    description: 'Set coordinado con acabado electroplateado oro rosa de primera calidad presentado en estuche.',
    supplier: 'Importaciones Apolo',
    waterproof: true,
    hypoallergenic: true,
    createdAt: '2026-09-25T10:00:00Z',
    updatedAt: '2026-10-24T12:00:00Z'
  },
  {
    id: 'prod-012',
    sku: 'BJ-ARO-01',
    name: 'Maxi Aros Colgantes Fiesta Strass Cristal Bohemia',
    category: 'aros',
    material: 'cristal_strass',
    costPrice: 30000,
    sellingPrice: 75000,
    stock: 1, // Alerta: Stock Bajo!
    minStockAlert: 3,
    hasSizes: false,
    imageUrl: "",
    description: 'Aros de fiesta ultralivianos con cascada de cristales facetados destellantes.',
    supplier: 'Creaciones Bijou Chic',
    waterproof: false,
    hypoallergenic: false,
    createdAt: '2026-10-01T10:00:00Z',
    updatedAt: '2026-10-25T18:00:00Z'
  }
];

export const INITIAL_SALES: Sale[] = [
  {
    id: 'sale-101',
    ticketNumber: 'TK-0101',
    date: '2026-10-02T11:15:00Z',
    customerName: 'Valeria Gómez',
    customerPhone: '+595 981 445 588',
    paymentMethod: 'efectivo',
    paymentDetails: {
      cashAmount: 150000,
      changeGiven: 30000
    },
    subtotal: 120000,
    discountTotal: 0,
    total: 120000,
    costTotal: 45000,
    netProfit: 75000,
    status: 'completada',
    items: [
      {
        productId: 'prod-003',
        sku: 'AC-COL-01',
        productName: 'Collar Medalla Martillada Baño Oro PVD',
        category: 'collares',
        material: 'acero_dorado_pvd',
        unitCost: 45000,
        unitPrice: 120000,
        quantity: 1,
        subtotal: 120000
      }
    ]
  },
  {
    id: 'sale-102',
    ticketNumber: 'TK-0102',
    date: '2026-10-05T15:40:00Z',
    customerName: 'Lucía Benítez',
    customerPhone: '+595 971 332 211',
    paymentMethod: 'transferencia',
    paymentDetails: {
      transferAmount: 140000,
      transferReference: 'SIPAP-981245'
    },
    subtotal: 140000,
    discountTotal: 0,
    total: 140000,
    costTotal: 53000,
    netProfit: 87000,
    status: 'completada',
    items: [
      {
        productId: 'prod-001',
        sku: 'AC-ANI-01',
        productName: 'Anillo Trilogía Acero 316L & Baño Dorado',
        category: 'anillos',
        material: 'acero_dorado_pvd',
        unitCost: 28000,
        unitPrice: 75000,
        quantity: 1,
        size: '17',
        subtotal: 75000
      },
      {
        productId: 'prod-005',
        sku: 'AC-ARO-01',
        productName: 'Argollitas Clicker Pavé Micro Circón (Par)',
        category: 'aros',
        material: 'acero_quirurgico_316l',
        unitCost: 25000,
        unitPrice: 65000,
        quantity: 1,
        subtotal: 65000
      }
    ]
  },
  {
    id: 'sale-103',
    ticketNumber: 'TK-0103',
    date: '2026-10-10T17:20:00Z',
    customerName: 'Mariana Duarte',
    customerPhone: '+595 982 556 677',
    paymentMethod: 'tarjeta_debito',
    paymentDetails: {
      cardAmount: 165000
    },
    subtotal: 165000,
    discountTotal: 0,
    total: 165000,
    costTotal: 65000,
    netProfit: 100000,
    status: 'completada',
    items: [
      {
        productId: 'prod-011',
        sku: 'AC-SET-01',
        productName: 'Set Dúo Cadena Eslabones + Pulsera Combinada Rose Gold',
        category: 'sets',
        material: 'acero_rose_gold',
        unitCost: 65000,
        unitPrice: 165000,
        quantity: 1,
        subtotal: 165000
      }
    ]
  },
  {
    id: 'sale-104',
    ticketNumber: 'TK-0104',
    date: '2026-10-14T12:05:00Z',
    customerName: 'Florencia Castro',
    customerPhone: '+595 983 778 899',
    paymentMethod: 'efectivo',
    paymentDetails: {
      cashAmount: 150000,
      changeGiven: 15000
    },
    subtotal: 145000,
    discountTotal: 10000, // Descuento promoción
    total: 135000,
    costTotal: 54000,
    netProfit: 81000,
    status: 'completada',
    items: [
      {
        productId: 'prod-007',
        sku: 'AC-PUL-01',
        productName: 'Brazalete Rígido Espejo con Cierre Oculto',
        category: 'pulseras',
        material: 'acero_quirurgico_316l',
        unitCost: 42000,
        unitPrice: 110000,
        quantity: 1,
        subtotal: 110000
      },
      {
        productId: 'prod-006',
        sku: 'AC-ARO-02',
        productName: 'Aritos Solitarios Punto de Luz 5mm Acero 316L',
        category: 'aros',
        material: 'acero_quirurgico_316l',
        unitCost: 12000,
        unitPrice: 35000,
        quantity: 1,
        subtotal: 35000
      }
    ]
  },
  {
    id: 'sale-105',
    ticketNumber: 'TK-0105',
    date: '2026-10-18T18:50:00Z',
    customerName: 'Camila Romero',
    customerPhone: '+595 991 223 344',
    paymentMethod: 'tarjeta_credito',
    paymentDetails: {
      cardAmount: 150000,
      cardInstallments: 3
    },
    subtotal: 150000,
    discountTotal: 0,
    total: 150000,
    costTotal: 57000,
    netProfit: 93000,
    status: 'completada',
    items: [
      {
        productId: 'prod-008',
        sku: 'AC-PUL-02',
        productName: 'Pulsera Dijes Charms Colgantes Corazón y Luna',
        category: 'pulseras',
        material: 'acero_quirurgico_316l',
        unitCost: 32000,
        unitPrice: 85000,
        quantity: 1,
        subtotal: 85000
      },
      {
        productId: 'prod-005',
        sku: 'AC-ARO-01',
        productName: 'Argollitas Clicker Pavé Micro Circón (Par)',
        category: 'aros',
        material: 'acero_quirurgico_316l',
        unitCost: 25000,
        unitPrice: 65000,
        quantity: 1,
        subtotal: 65000
      }
    ]
  },
  {
    id: 'sale-106',
    ticketNumber: 'TK-0106',
    date: '2026-10-22T14:10:00Z',
    customerName: 'Agustina Vidal',
    paymentMethod: 'transferencia',
    paymentDetails: {
      transferAmount: 110000,
      transferReference: 'QR-BANCARD-774411'
    },
    subtotal: 110000,
    discountTotal: 0,
    total: 110000,
    costTotal: 40000,
    netProfit: 70000,
    status: 'devolucion_parcial', // Tuvo cambio de talle
    items: [
      {
        productId: 'prod-001',
        sku: 'AC-ANI-01',
        productName: 'Anillo Trilogía Acero 316L & Baño Dorado',
        category: 'anillos',
        material: 'acero_dorado_pvd',
        unitCost: 28000,
        unitPrice: 75000,
        quantity: 1,
        size: '16',
        subtotal: 75000
      },
      {
        productId: 'prod-006',
        sku: 'AC-ARO-02',
        productName: 'Aritos Solitarios Punto de Luz 5mm Acero 316L',
        category: 'aros',
        material: 'acero_quirurgico_316l',
        unitCost: 12000,
        unitPrice: 35000,
        quantity: 1,
        subtotal: 35000
      }
    ]
  },
  {
    id: 'sale-107',
    ticketNumber: 'TK-0107',
    date: '2026-10-25T16:30:00Z',
    customerName: 'Sofia Rivas',
    paymentMethod: 'efectivo',
    paymentDetails: {
      cashAmount: 150000,
      changeGiven: 5000
    },
    subtotal: 145000,
    discountTotal: 0,
    total: 145000,
    costTotal: 58000,
    netProfit: 87000,
    status: 'completada',
    items: [
      {
        productId: 'prod-009',
        sku: 'BJ-COL-01',
        productName: 'Gargantilla Choker Perlas de Río Fantasía & Broche Gold',
        category: 'collares',
        material: 'perlas_fantasia',
        unitCost: 28000,
        unitPrice: 70000,
        quantity: 1,
        subtotal: 70000
      },
      {
        productId: 'prod-012',
        sku: 'BJ-ARO-01',
        productName: 'Maxi Aros Colgantes Fiesta Strass Cristal Bohemia',
        category: 'aros',
        material: 'cristal_strass',
        unitCost: 30000,
        unitPrice: 75000,
        quantity: 1,
        subtotal: 75000
      }
    ]
  },
  // Ventas de Septiembre 2026 para comparativa mensual en los reportes
  {
    id: 'sale-091',
    ticketNumber: 'TK-0091',
    date: '2026-09-08T16:00:00Z',
    customerName: 'Julieta Morales',
    paymentMethod: 'tarjeta_debito',
    subtotal: 120000,
    discountTotal: 0,
    total: 120000,
    costTotal: 45000,
    netProfit: 75000,
    status: 'completada',
    items: [
      {
        productId: 'prod-003',
        sku: 'AC-COL-01',
        productName: 'Collar Medalla Martillada Baño Oro PVD',
        category: 'collares',
        material: 'acero_dorado_pvd',
        unitCost: 45000,
        unitPrice: 120000,
        quantity: 1,
        subtotal: 120000
      }
    ]
  },
  {
    id: 'sale-092',
    ticketNumber: 'TK-0092',
    date: '2026-09-18T14:30:00Z',
    customerName: 'Paula Fernández',
    paymentMethod: 'transferencia',
    subtotal: 165000,
    discountTotal: 0,
    total: 165000,
    costTotal: 63000,
    netProfit: 102000,
    status: 'completada',
    items: [
      {
        productId: 'prod-004',
        sku: 'AC-COL-02',
        productName: 'Cadena Serpiente Flat Snake 3mm Acero Blanco',
        category: 'collares',
        material: 'acero_quirurgico_316l',
        unitCost: 35000,
        unitPrice: 90000,
        quantity: 1,
        subtotal: 90000
      },
      {
        productId: 'prod-001',
        sku: 'AC-ANI-01',
        productName: 'Anillo Trilogía Acero 316L & Baño Dorado',
        category: 'anillos',
        material: 'acero_dorado_pvd',
        unitCost: 28000,
        unitPrice: 75000,
        quantity: 1,
        size: '18',
        subtotal: 75000
      }
    ]
  },
  {
    id: 'sale-093',
    ticketNumber: 'TK-0093',
    date: '2026-09-27T17:10:00Z',
    customerName: 'Martina Rossi',
    paymentMethod: 'efectivo',
    subtotal: 145000,
    discountTotal: 0,
    total: 145000,
    costTotal: 54000,
    netProfit: 91000,
    status: 'completada',
    items: [
      {
        productId: 'prod-007',
        sku: 'AC-PUL-01',
        productName: 'Brazalete Rígido Espejo con Cierre Oculto',
        category: 'pulseras',
        material: 'acero_quirurgico_316l',
        unitCost: 42000,
        unitPrice: 110000,
        quantity: 1,
        subtotal: 110000
      },
      {
        productId: 'prod-006',
        sku: 'AC-ARO-02',
        productName: 'Aritos Solitarios Punto de Luz 5mm Acero 316L',
        category: 'aros',
        material: 'acero_quirurgico_316l',
        unitCost: 12000,
        unitPrice: 35000,
        quantity: 1,
        subtotal: 35000
      }
    ]
  }
];

export const INITIAL_RETURNS: ReturnRecord[] = [
  {
    id: 'ret-001',
    returnNumber: 'DEV-0001',
    date: '2026-10-23T11:00:00Z',
    saleId: 'sale-106',
    ticketNumber: 'TK-0106',
    productId: 'prod-001',
    productName: 'Anillo Trilogía Acero 316L & Baño Dorado',
    sku: 'AC-ANI-01',
    size: '16',
    quantity: 1,
    refundAmount: 0,
    reason: 'cambio_talle',
    resolution: 'reingreso_stock',
    notes: 'Cambio de talle 16 por talle 17 sin diferencia económica. La pieza ingresó impecable sin uso.',
    customerName: 'Agustina Vidal',
    exchangedForProductId: 'prod-001',
    exchangedForProductName: 'Anillo Trilogía Acero 316L (Talle 17)',
    differenceAmount: 0
  },
  {
    id: 'ret-002',
    returnNumber: 'DEV-0002',
    date: '2026-10-24T16:20:00Z',
    productId: 'prod-005',
    productName: 'Argollitas Clicker Pavé Micro Circón (Par)',
    sku: 'AC-ARO-01',
    quantity: 1,
    refundAmount: 65000,
    reason: 'falla_broche',
    resolution: 'baja_defectuoso',
    notes: 'Traba de clicker falseada de fábrica. Se dio de baja para reclamo a garantía del proveedor.',
    customerName: 'Natalia Pereyra',
    differenceAmount: -65000
  }
];

export const INITIAL_ADJUSTMENTS: StockAdjustment[] = [
  {
    id: 'adj-001',
    productId: 'prod-005',
    productName: 'Argollitas Clicker Pavé Micro Circón (Par)',
    sku: 'AC-ARO-01',
    date: '2026-10-24T16:20:00Z',
    previousStock: 1,
    newStock: 0,
    difference: -1,
    reason: 'rotura_defectuoso',
    note: 'Baja por traba clicker rota (Devolución DEV-0002)'
  },
  {
    id: 'adj-002',
    productId: 'prod-002',
    productName: 'Anillo Simple Minimalist 2mm Acero Pulido',
    sku: 'AC-ANI-02',
    date: '2026-10-20T09:00:00Z',
    previousStock: 4,
    newStock: 14,
    difference: 10,
    reason: 'recepcion_compra',
    note: 'Ingreso reposición pedido #4492 de Acero Mayorista Central'
  }
];
