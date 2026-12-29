import React, { useState } from 'react';
import { X, FileSpreadsheet, Download, Upload, Check, AlertCircle, Info, Sparkles, Image as ImageIcon } from 'lucide-react';
import { Product, JewelryCategory, JewelryMaterial, CATEGORY_LABELS, MATERIAL_LABELS } from '../types/jewelry';
import { formatMoney } from '../utils/storage';
import { AGOSTO_ORDER_PRODUCTS } from '../data/agostoOrderData';

interface ExcelImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportProducts: (newProducts: Product[], replaceAll: boolean) => void;
  currencySymbol: string;
}

export const ExcelImportModal: React.FC<ExcelImportModalProps> = ({
  isOpen,
  onClose,
  onImportProducts,
  currencySymbol
}) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'paste' | 'agosto'>('agosto');
  const [pastedText, setPastedText] = useState('');
  const [previewProducts, setPreviewProducts] = useState<Product[]>([]);
  const [importMode, setImportMode] = useState<'append' | 'replace'>('replace');
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  // Generate downloadable sample CSV template
  const handleDownloadTemplate = () => {
    const headers = ['Order No.', 'Sku', 'Producto Imagen', 'Cantidad', 'Producto Nombre', 'COSTO EN Gs.', 'Precio Mayorista', 'Precio de Minorista'];
    const rows = [
      ['ORD-001', 'NH49791150|494', '', '8', 'Anillo de acero inoxidable 304 colorido, zirconia', '6.930', '13.860', '20.790'],
      ['ORD-002', 'NH53830746|Color Acero|10', '', '6', '1 Pieza de Encanto Italiano en Acero Inoxidable 304', '4.788', '15.000', '20.000'],
      ['ORD-003', 'NH49411033|3', '', '5', 'Collar cadena cuentas colgante turquesa baño oro 18k', '16.884', '33.768', '50.652'],
      ['ORD-004', 'NH48971132|4706', '', '2', 'Reloj de cuarzo cuadrado acero inoxidable mujer', '39.438', '78.876', '118.314']
    ];

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Plantilla_Joyas_Sthefy.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const getSmartImage = (category: JewelryCategory, name: string): string => {
    const n = (name || '').toLowerCase();
    if (category === 'relojes' || n.includes('reloj')) {
      return '/src/assets/images/joyas_reloj_dama_1793056623649.jpg';
    }
    if (n.includes('encanto') || n.includes('italiano') || n.includes('módulo') || n.includes('modulo')) {
      return '/src/assets/images/joyas_dijes_italianos_1793056611355.jpg';
    }
    if (n.includes('turquesa') || n.includes('cuarzo') || n.includes('piedra') || n.includes('cristal') || n.includes('natural')) {
      return '/src/assets/images/joyas_dije_piedra_1793056637407.jpg';
    }
    if (category === 'anillos' || n.includes('anillo')) {
      return '/src/assets/images/joyas_anillos_acero_1793021293877.jpg';
    }
    if (category === 'aros' || n.includes('arete') || n.includes('pendiente') || n.includes('aro') || n.includes('argolla')) {
      return '/src/assets/images/joyas_aros_bijou_1793021294919.jpg';
    }
    if (category === 'pulseras' || n.includes('pulsera') || n.includes('brazalete')) {
      return '/src/assets/images/joyas_pulsera_brazalete_1793021295379.jpg';
    }
    return '/src/assets/images/joyas_collar_dorado_1793021294814.jpg';
  };

  const isItalianCharmName = (name: string): boolean => {
    const normalizedName = (name || '').toLowerCase();
    return !/^(pulsera|brazalete)\b/.test(normalizedName)
      && /charms? italianos?|encantos? italianos?|dijes? italianos?/.test(normalizedName);
  };

  const isItalianBraceletName = (name: string): boolean => {
    const normalizedName = (name || '').toLowerCase();
    return /^(pulsera|brazalete)\b.*\bitalian(?:o|a|os|as)?\b|^italian(?:o|a|os|as)?\b.*\b(pulsera|brazalete)\b/.test(normalizedName);
  };

  const detectCategory = (name: string): JewelryCategory => {
    const n = (name || '').toLowerCase();
    if (isItalianBraceletName(n)) return 'pulseras_italianos';
    if (isItalianCharmName(n)) return 'charms_italianos';
    if (n.includes('reloj')) return 'relojes';
    if (n.includes('anillo')) return 'anillos';
    if (n.includes('collar') || n.includes('gargantilla') || n.includes('colgante') || n.includes('cadena') || n.includes('medallón')) return 'collares';
    if (n.includes('arete') || n.includes('pendiente') || n.includes('aro') || n.includes('argolla')) return 'aros';
    if (n.includes('encanto') || n.includes('pulsera') || n.includes('brazalete') || n.includes('módulo') || n.includes('modulo')) return 'pulseras';
    if (n.includes('tobillera')) return 'tobilleras';
    if (n.includes('conjunto') || n.includes('juego') || n.includes('set')) return 'sets';
    return 'dijes';
  };

  const detectMaterial = (name: string): JewelryMaterial => {
    const n = (name || '').toLowerCase();
    if (n.includes('oro de 18') || n.includes('18k') || n.includes('14k') || n.includes('dorad') || n.includes('oro aut') || n.includes('pvd')) {
      return 'acero_dorado_pvd';
    }
    if (n.includes('rose') || n.includes('rosa') || n.includes('oro rosa')) {
      return 'acero_rose_gold';
    }
    if (n.includes('cristal') || n.includes('strass') || n.includes('diamante')) {
      return 'cristal_strass';
    }
    if (n.includes('perla')) {
      return 'perlas_fantasia';
    }
    return 'acero_quirurgico_316l';
  };

  const parseCleanNumber = (val: any): number => {
    if (!val) return 0;
    // Remove dots, currency symbols, leave only numbers
    const clean = String(val).replace(/[^0-9]/g, '');
    return parseInt(clean, 10) || 0;
  };

  // Parse CSV, TSV or HTML table (from exported catalog HTML)
  const parseRawText = (rawText: string): Product[] => {
    // If text contains HTML table elements, parse table rows directly
    if (rawText.includes('<tr') || rawText.includes('<table')) {
      const rows = rawText.match(/<tr[\s\S]*?<\/tr>/gi) || [];
      const parsedList: Product[] = [];
      const catMap: Record<string, JewelryCategory> = {
        'accesorio de acero': 'accesorios',
        'anillo': 'anillos',
        'aros': 'aros',
        'aros colgante': 'aros',
        'charms encanto italiano': 'charms_italianos',
        'charms italianos': 'charms_italianos',
        'charms_italianos': 'charms_italianos',
        'encanto italiano': 'charms_italianos',
        'dijes italianos': 'charms_italianos',
        'pulsera italiana': 'pulseras_italianos',
        'pulseras italianas': 'pulseras_italianos',
        'pulseras italian charms': 'pulseras_italianos',
        'pulseras italianos': 'pulseras_italianos',
        'pulseras_italianos': 'pulseras_italianos',
        'brazalete italiano': 'pulseras_italianos',
        'brazaletes italianos': 'pulseras_italianos',
        'accesorios para niños': 'ninos',
        'niños': 'ninos',
        'ninos': 'ninos',
        'collar': 'collares',
        'pulsera': 'pulseras'
      };

      rows.forEach((r, idx) => {
        const imgMatch = r.match(/src="([^"]+)"/i);
        const skuMatch = r.match(/class="sku-orig">([^<]*)<\/span>/i);
        const catMatch = r.match(/class="badge badge-cat">([^<]*)<\/span>/i);
        const titleMatch = r.match(/class="prod-title">([\s\S]*?)<\/div>/i);
        const priceMatch = r.match(/class="price-text">([^<]*)<\/span>/i);
        const barcodeMatch = r.match(/class="barcode-badge">([^<]*)<\/span>/i);

        const rawSku = skuMatch ? skuMatch[1].trim() : '';
        const rawCat = catMatch ? catMatch[1].trim().toLowerCase() : '';
        const name = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : '';
        const rawPrice = priceMatch ? priceMatch[1].replace(/[^0-9]/g, '') : '0';
        const barcode = barcodeMatch ? barcodeMatch[1].trim() : '';
        const img = imgMatch ? imgMatch[1] : '';

        if (!name && !rawSku) return;

        const category: JewelryCategory = isItalianBraceletName(name)
          ? 'pulseras_italianos'
          : catMap[rawCat] || detectCategory(name);
        const material = detectMaterial(name);
        const sellingPrice = parseInt(rawPrice, 10) || 35000;
        const costPrice = Math.round(sellingPrice * 0.4);
        const wholesalePrice = Math.round(sellingPrice * 0.7);

        parsedList.push({
          id: `prod-html-${Date.now()}-${idx}`,
          sku: (rawSku || `JOY-${100 + idx}`).toUpperCase(),
          name: name || rawSku,
          category,
          material,
          costPrice,
          wholesalePrice,
          sellingPrice,
          stock: 5,
          minStockAlert: 2,
          hasSizes: category === 'anillos',
          sizes: category === 'anillos' ? [
            { size: '16', stock: 2 },
            { size: '17', stock: 2 },
            { size: '18', stock: 1 }
          ] : undefined,
          imageUrl: img || '',
          barcode: barcode || undefined,
          description: `${name}. Acero quirúrgico y bijouterie fina.`,
          supplier: 'Catálogo Organizado HTML',
          waterproof: material.includes('acero'),
          hypoallergenic: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      });

      if (parsedList.length > 0) return parsedList;
    }

    const lines = rawText.trim().split(/\r?\n/).filter(line => line.trim().length > 0);
    if (lines.length < 1) return [];

    // Detect delimiter: tab, semicolon or comma
    const firstLine = lines[0];
    const delimiter = firstLine.includes('\t') ? '\t' : firstLine.includes(';') ? ';' : ',';

    const headers = firstLine.toLowerCase().split(delimiter).map(h => h.trim().replace(/^["']|["']$/g, ''));
    
    // Check if header exists
    const isHeader = headers.some(h => 
      h.includes('sku') || h.includes('nombre') || h.includes('precio') || h.includes('stock') || h.includes('name') || h.includes('cantidad')
    );

    const dataLines = isHeader ? lines.slice(1) : lines;
    const parsedList: Product[] = [];

    // Header index mapping
    let skuIdx = -1;
    let nameIdx = -1;
    let stockIdx = -1;
    let costIdx = -1;
    let wholesaleIdx = -1;
    let retailIdx = -1;
    let imgIdx = -1;
    let catIdx = -1;

    if (isHeader) {
      headers.forEach((h, idx) => {
        const cleanH = h.toLowerCase().trim();
        if (cleanH === 'sku') skuIdx = idx;
        else if (cleanH.includes('producto nombre') || cleanH === 'nombre' || cleanH === 'name') nameIdx = idx;
        else if (cleanH.includes('producto imagen') || cleanH.includes('imagen') || cleanH.includes('foto')) imgIdx = idx;
        else if (cleanH === 'cantidad' || (cleanH.includes('stock') && !cleanH.includes('min'))) stockIdx = idx;
        else if (cleanH.includes('costo en gs') || cleanH === 'costo') costIdx = idx;
        else if (cleanH.includes('precio mayorista') || cleanH.includes('mayorista')) wholesaleIdx = idx;
        else if (cleanH.includes('precio de minorista') || cleanH.includes('precio minorista') || cleanH.includes('minorista') || (cleanH.includes('precio') && !cleanH.includes('costo') && !cleanH.includes('discount'))) retailIdx = idx;
        else if (cleanH.includes('cat')) catIdx = idx;
      });
    }

    dataLines.forEach((line, index) => {
      const tokens = line.split(delimiter).map(t => t.trim().replace(/^["']|["']$/g, ''));
      if (tokens.length < 2) return;

      let sku = '';
      let name = '';
      let stock = 1;
      let costPrice = 0;
      let wholesalePrice = 0;
      let sellingPrice = 0;
      let rawImg = '';
      let category: JewelryCategory = 'collares';

      if (isHeader) {
        sku = (skuIdx >= 0 && tokens[skuIdx]) ? tokens[skuIdx] : `STH-${index + 101}`;
        name = (nameIdx >= 0 && tokens[nameIdx]) ? tokens[nameIdx] : (tokens[10] || tokens[1] || `Joya Modelo #${index + 1}`);
        stock = (stockIdx >= 0 && tokens[stockIdx]) ? parseCleanNumber(tokens[stockIdx]) : 1;
        costPrice = (costIdx >= 0 && tokens[costIdx]) ? parseCleanNumber(tokens[costIdx]) : 0;
        wholesalePrice = (wholesaleIdx >= 0 && tokens[wholesaleIdx]) ? parseCleanNumber(tokens[wholesaleIdx]) : 0;
        sellingPrice = (retailIdx >= 0 && tokens[retailIdx]) ? parseCleanNumber(tokens[retailIdx]) : 0;
        rawImg = (imgIdx >= 0 && tokens[imgIdx]) ? tokens[imgIdx] : '';
        category = catIdx >= 0 && tokens[catIdx] ? detectCategory(tokens[catIdx]) : detectCategory(name);
      } else {
        // Fallback default column order
        sku = tokens[0] || `STH-${index + 101}`;
        name = tokens[1] || `Joya Modelo #${index + 1}`;
        category = detectCategory(name);
        sellingPrice = parseCleanNumber(tokens[2]) || 35000;
        stock = parseCleanNumber(tokens[3]) || 5;
        costPrice = parseCleanNumber(tokens[4]) || 0;
      }

      if (!name || name.trim() === '') return;
      if (!sku) sku = `JOY-${Math.floor(100 + Math.random() * 900)}`;

      if (sellingPrice === 0) {
        if (wholesalePrice > 0) sellingPrice = Math.round(wholesalePrice * 1.35);
        else if (costPrice > 0) sellingPrice = Math.round(costPrice * 2.5);
        else sellingPrice = 35000;
      }

      if (wholesalePrice === 0 && costPrice > 0) {
        wholesalePrice = Math.round(costPrice * 1.5);
      }

      const material = detectMaterial(name);
      const imageUrl = (rawImg && (rawImg.startsWith('http') || rawImg.startsWith('/') || rawImg.startsWith('data:'))) 
        ? rawImg 
        : '';

      parsedList.push({
        id: `prod-import-${Date.now()}-${index}`,
        sku: sku.toUpperCase(),
        name,
        category,
        material,
        costPrice,
        wholesalePrice,
        sellingPrice,
        stock: Math.max(1, stock),
        minStockAlert: 2,
        hasSizes: category === 'anillos',
        sizes: category === 'anillos' ? [
          { size: '16', stock: Math.max(1, Math.floor(stock / 3)) },
          { size: '17', stock: Math.max(1, Math.floor(stock / 3)) },
          { size: '18', stock: Math.max(0, stock - Math.floor(stock / 3) * 2) }
        ] : undefined,
        imageUrl,
        description: `${name}. Acero quirúrgico y bijouterie fina.`,
        supplier: 'Importación Mayorista',
        waterproof: material.includes('acero'),
        hypoallergenic: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    });

    return parsedList;
  };

  const handleLoadAgostoOrder = () => {
    setPreviewProducts(AGOSTO_ORDER_PRODUCTS.map(product => ({
      ...product,
      category: isItalianBraceletName(product.name)
        ? 'pulseras_italianos'
        : isItalianCharmName(product.name)
          ? 'charms_italianos'
          : product.category
    })));
    setImportMode('replace');
    setErrorMessage('');
  };

  const handleProcessText = () => {
    try {
      const results = parseRawText(pastedText);
      if (results.length === 0) {
        setErrorMessage('No se pudieron detectar productos en el texto pegado. Revisa que tenga datos separados por columnas.');
        return;
      }
      setPreviewProducts(results);
      setErrorMessage('');
    } catch (e) {
      setErrorMessage('Error al procesar el texto. Verifica el formato.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const results = parseRawText(content);
      if (results.length === 0) {
        setErrorMessage('El archivo no contiene productos válidos.');
        return;
      }
      setPreviewProducts(results);
      setErrorMessage('');
    };
    // Latin1 handles Windows/Excel Spanish accents properly
    reader.readAsText(file, 'latin1');
  };

  const handleConfirmImport = () => {
    if (previewProducts.length === 0) return;
    onImportProducts(previewProducts, importMode === 'replace');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full my-6 border border-stone-200 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-[#2d3d27] text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-pink-300/20 text-pink-200 flex items-center justify-center border border-pink-300/30">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display font-bold text-white text-base">
                Importador de Excel / Pedido Mayorista
              </h3>
              <p className="text-xs text-stone-300">
                Compatible con planillas de Nihao, Excel propio y fotos automáticas en Guaraníes (₲)
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-stone-300 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
          
          {/* Privacy & Role Protection Note */}
          <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-xl flex items-start gap-2.5 text-amber-900">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed">
              <strong>Protección para tus empleados:</strong> Tu archivo incluye costos de compra (`COSTO EN Gs.`) y precios mayoristas. En el <strong>Modo Vendedor (Empleado)</strong>, esos costos y ganancias quedan <strong>completamente invisibles</strong>; tus empleados solo verán el <strong>Precio de Minorista</strong> para cobrar en caja.
            </div>
          </div>

          {/* Tab Selector */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-b border-stone-100 pb-3">
            <div className="flex flex-wrap items-center gap-1 bg-stone-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setActiveTab('agosto')}
                className={`px-3 py-1.5 rounded-md font-semibold transition-colors flex items-center gap-1.5 ${
                  activeTab === 'agosto' ? 'bg-emerald-800 text-white shadow-xs' : 'text-stone-700 hover:text-stone-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Pedido Real de Agosto (272 Joyas)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('paste')}
                className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
                  activeTab === 'paste' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Copiar y Pegar desde Excel
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
                  activeTab === 'upload' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Subir Archivo .CSV
              </button>
            </div>

            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="text-stone-600 hover:text-stone-900 font-medium flex items-center gap-1 text-[11px] underline"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Plantilla CSV de Ejemplo</span>
            </button>
          </div>

          {errorMessage && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Tab 0: Load Agosto Order directly */}
          {activeTab === 'agosto' && (
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h4 className="font-semibold text-emerald-950 text-sm flex items-center gap-2">
                    <span>📦 Carga Inmediata de tu Pedido de Agosto</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900 text-[10px] font-bold">
                      272 Productos Reales
                    </span>
                  </h4>
                  <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
                    Hemos procesado el archivo exacto que nos enviaste (<strong>precio_joyas-order-AGOSTO</strong>). Contiene tus anillos, dijes italianos modulares, relojes de dama, collares con piedras y pulseras con sus códigos SKU oficiales, cantidades, costos en ₲, precios mayoristas y precios minoristas al público.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs pt-1">
                <div className="bg-white p-2 rounded-lg border border-emerald-200">
                  <span className="text-[10px] text-stone-500 block">Total Modelos</span>
                  <span className="font-bold font-mono text-stone-900 text-sm">272 joyas</span>
                </div>
                <div className="bg-white p-2 rounded-lg border border-emerald-200">
                  <span className="text-[10px] text-stone-500 block">Unidades Físicas</span>
                  <span className="font-bold font-mono text-emerald-800 text-sm">768 unidades</span>
                </div>
                <div className="bg-white p-2 rounded-lg border border-emerald-200">
                  <span className="text-[10px] text-stone-500 block">Fotos Asignadas</span>
                  <span className="font-bold font-mono text-amber-700 text-sm">100% con foto</span>
                </div>
                <div className="bg-white p-2 rounded-lg border border-emerald-200">
                  <span className="text-[10px] text-stone-500 block">Precios</span>
                  <span className="font-bold font-mono text-stone-800 text-sm">Minorista + Mayorista</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLoadAgostoOrder}
                className="w-full py-2.5 bg-emerald-800 text-white hover:bg-emerald-700 rounded-lg font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>Previsualizar y Cargar Catálogo de Agosto Ahora</span>
              </button>
            </div>
          )}

          {/* Tab 1: Paste from Excel */}
          {activeTab === 'paste' && (
            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Pega las filas directamente desde tu Excel aquí:
                </label>
                <p className="text-[11px] text-stone-500 mb-1.5">
                  Selecciona tus celdas en Excel (incluyendo encabezados si los tienes), presiona <kbd className="bg-stone-100 px-1 py-0.5 rounded border border-stone-300">Ctrl+C</kbd> y pégalas aquí con <kbd className="bg-stone-100 px-1 py-0.5 rounded border border-stone-300">Ctrl+V</kbd>.
                </p>
                <textarea
                  rows={5}
                  value={pastedText}
                  onChange={e => setPastedText(e.target.value)}
                  placeholder={`Sku\tProducto Nombre\tCantidad\tCOSTO EN Gs.\tPrecio Mayorista\tPrecio de Minorista\nNH49791150|494\tAnillo de acero inoxidable 304 zirconia\t8\t6.930\t13.860\t20.790`}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg font-mono text-xs outline-none focus:border-amber-600"
                />
              </div>

              <button
                type="button"
                onClick={handleProcessText}
                className="px-4 py-2 bg-stone-900 text-amber-100 hover:bg-stone-800 rounded-lg font-semibold flex items-center gap-1.5 shadow-xs"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Analizar y Previsualizar Celdas Pegadas</span>
              </button>
            </div>
          )}

          {/* Tab 2: Upload CSV */}
          {activeTab === 'upload' && (
            <div className="space-y-3">
              <label className="block font-semibold text-stone-700 mb-1">
                Selecciona tu archivo (.HTML, .CSV, .TSV o .TXT):
              </label>
              <div className="border-2 border-dashed border-stone-300 rounded-xl p-8 text-center hover:border-amber-500 transition-colors bg-stone-50/50">
                <Upload className="w-8 h-8 mx-auto text-stone-400 mb-2" />
                <p className="text-xs font-semibold text-stone-800 mb-1">Haz clic para buscar tu archivo</p>
                <p className="text-[11px] text-stone-500">Admite archivos .HTML con fotos embebidas o .CSV de pedidos mayoristas</p>
                <input
                  type="file"
                  accept=".csv,.tsv,.txt,.html,.htm"
                  onChange={handleFileUpload}
                  className="mt-3 text-xs text-stone-600 file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-stone-900 file:text-amber-100 hover:file:bg-stone-800 cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* Preview Table */}
          {previewProducts.length > 0 && (
            <div className="space-y-3 pt-3 border-t border-stone-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-stone-900 text-xs block">
                    Previsualización: {previewProducts.length} joyas listas para guardar
                  </span>
                  <span className="text-[11px] text-stone-500">
                    Revisa las fotos asignadas, precios de venta minorista y costos
                  </span>
                </div>

                {/* Import Mode: Append vs Replace */}
                <div className="flex items-center gap-2 bg-stone-50 p-1.5 rounded-lg border border-stone-200 shrink-0">
                  <label className="flex items-center gap-1 text-[11px] cursor-pointer">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'replace'}
                      onChange={() => setImportMode('replace')}
                      className="text-amber-600 focus:ring-amber-500"
                    />
                    <span className="font-semibold">Reemplazar catálogo</span>
                  </label>
                  <label className="flex items-center gap-1 text-[11px] cursor-pointer ml-2">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'append'}
                      onChange={() => setImportMode('append')}
                      className="text-amber-600 focus:ring-amber-500"
                    />
                    <span>Sumar a existentes</span>
                  </label>
                </div>
              </div>

              {/* Table list */}
              <div className="border border-stone-200 rounded-lg overflow-hidden max-h-60 overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-stone-100 text-stone-600 sticky top-0 text-[10px] uppercase font-semibold">
                    <tr>
                      <th className="p-2">Foto</th>
                      <th className="p-2">SKU</th>
                      <th className="p-2">Joya / Nombre</th>
                      <th className="p-2">Categoría</th>
                      <th className="p-2 text-right">Precio Venta (Minorista)</th>
                      <th className="p-2 text-right">Precio Mayorista</th>
                      <th className="p-2 text-right">Costo ₲</th>
                      <th className="p-2 text-center">Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 font-mono text-[11px]">
                    {previewProducts.slice(0, 100).map((prod, idx) => (
                      <tr key={idx} className="hover:bg-amber-50/40">
                        <td className="p-2">
                          <div className="w-8 h-8 rounded bg-stone-100 border border-stone-200 overflow-hidden shrink-0">
                            {prod.imageUrl ? (
                              <img src={prod.imageUrl} alt={prod.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-stone-300">
                                <ImageIcon className="w-3 h-3" />
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="p-2 font-semibold text-stone-700">{prod.sku}</td>
                        <td className="p-2 font-sans text-stone-900 max-w-[200px] truncate" title={prod.name}>
                          {prod.name}
                        </td>
                        <td className="p-2 font-sans text-stone-600">
                          {CATEGORY_LABELS[prod.category] || prod.category}
                        </td>
                        <td className="p-2 text-right font-bold text-stone-900">
                          {formatMoney(prod.sellingPrice, currencySymbol)}
                        </td>
                        <td className="p-2 text-right text-stone-600">
                          {prod.wholesalePrice ? formatMoney(prod.wholesalePrice, currencySymbol) : '-'}
                        </td>
                        <td className="p-2 text-right text-stone-400">
                          {prod.costPrice ? formatMoney(prod.costPrice, currencySymbol) : '-'}
                        </td>
                        <td className="p-2 text-center font-bold text-emerald-800">
                          {prod.stock} u.
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {previewProducts.length > 100 && (
                <p className="text-[10px] text-stone-400 text-center italic">
                  Mostrando los primeros 100 de {previewProducts.length} productos detectados
                </p>
              )}
            </div>
          )}

        </div>

        {/* Actions Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-stone-200 bg-stone-50/80 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-stone-600 hover:text-stone-800 transition-colors"
          >
            Cancelar
          </button>

          <button
            type="button"
            disabled={previewProducts.length === 0}
            onClick={handleConfirmImport}
            className={`px-5 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 shadow-sm transition-colors ${
              previewProducts.length > 0 
                ? 'bg-emerald-800 text-white hover:bg-emerald-700 cursor-pointer' 
                : 'bg-stone-200 text-stone-400 cursor-not-allowed'
            }`}
          >
            <Check className="w-4 h-4" />
            <span>Guardar {previewProducts.length} Joyas en el Catálogo</span>
          </button>
        </div>

      </div>
    </div>
  );
};
