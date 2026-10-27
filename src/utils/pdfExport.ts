import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Sale, Product, CATEGORY_LABELS, PAYMENT_LABELS } from '../types/jewelry';
import { formatMoney, StoreSettings } from './storage';

const BRAND_DARK: [number, number, number] = [45, 61, 39]; // #2d3d27
const BRAND_GOLD: [number, number, number] = [180, 131, 37]; // #b48325
const BRAND_LIGHT: [number, number, number] = [245, 245, 242];

/**
 * Generate and download an executive Sales Report PDF
 */
export function exportSalesReportPDF(
  monthSales: Sale[],
  monthName: string,
  year: number,
  metrics: {
    grossRevenue: number;
    costOfGoods: number;
    netProfit: number;
    marginPercent: number;
    ticketCount: number;
    avgTicket: number;
    unitsSold: number;
  },
  settings: StoreSettings,
  userRole: 'admin' | 'vendedor' = 'admin'
) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Background Banner
  doc.setFillColor(BRAND_DARK[0], BRAND_DARK[1], BRAND_DARK[2]);
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Brand Name
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(settings.storeName.toUpperCase(), 14, 12);

  // Subtitle / Slogan
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(230, 230, 220);
  doc.text(settings.slogan, 14, 18);
  doc.text(`${settings.address}  |  Tel: ${settings.phone}`, 14, 23);

  // Report Title Badge (right aligned)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(253, 230, 138); // amber-200
  doc.text('INFORME MENSUAL DE VENTAS', pageWidth - 14, 12, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text(`Período: ${monthName.toUpperCase()} ${year}`, pageWidth - 14, 18, { align: 'right' });
  doc.text(`Fecha de Emisión: ${new Date().toLocaleDateString('es-PY')}`, pageWidth - 14, 23, { align: 'right' });

  // Reset text color
  doc.setTextColor(40, 40, 40);

  // --- KPI Summary Table ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. RESUMEN FINANCIERO EJECUTIVO', 14, 36);

  const kpiHeaders = userRole === 'admin' 
    ? [['Facturación Total', 'Costo Mercadería (CMV)', 'Ganancia Neta', 'Margen %', 'Tickets', 'Ticket Promedio']]
    : [['Facturación Total', 'Artículos Vendidos', 'Tickets Emitidos', 'Ticket Promedio']];

  const kpiRows = userRole === 'admin'
    ? [[
        formatMoney(metrics.grossRevenue, settings.currencySymbol),
        formatMoney(metrics.costOfGoods, settings.currencySymbol),
        formatMoney(metrics.netProfit, settings.currencySymbol),
        `${metrics.marginPercent.toFixed(1)}%`,
        metrics.ticketCount.toString(),
        formatMoney(metrics.avgTicket, settings.currencySymbol)
      ]]
    : [[
        formatMoney(metrics.grossRevenue, settings.currencySymbol),
        metrics.unitsSold.toString(),
        metrics.ticketCount.toString(),
        formatMoney(metrics.avgTicket, settings.currencySymbol)
      ]];

  autoTable(doc, {
    startY: 39,
    head: kpiHeaders,
    body: kpiRows,
    theme: 'grid',
    headStyles: {
      fillColor: [69, 88, 59], // #45583b
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'center'
    },
    bodyStyles: {
      fontSize: 9,
      fontStyle: 'bold',
      halign: 'center',
      textColor: [30, 30, 30]
    },
    margin: { left: 14, right: 14 }
  });

  // --- Category Breakdown Mini Table ---
  const catMap = new Map<string, { count: number; total: number }>();
  monthSales.forEach(s => {
    s.items.forEach(item => {
      const cat = CATEGORY_LABELS[item.category] || item.category;
      const curr = catMap.get(cat) || { count: 0, total: 0 };
      curr.count += item.quantity;
      curr.total += item.subtotal;
      catMap.set(cat, curr);
    });
  });

  const catRows = Array.from(catMap.entries())
    .sort((a, b) => b[1].total - a[1].total)
    .map(([cat, data]) => [
      cat,
      data.count.toString(),
      formatMoney(data.total, settings.currencySymbol),
      metrics.grossRevenue > 0 ? `${((data.total / metrics.grossRevenue) * 100).toFixed(1)}%` : '0%'
    ]);

  const afterKpiY = (doc as any).lastAutoTable.finalY + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. VENTAS POR CATEGORÍA', 14, afterKpiY);

  autoTable(doc, {
    startY: afterKpiY + 3,
    head: [['Categoría de Joya', 'Unidades', 'Recaudación Total', 'Participación']],
    body: catRows.length > 0 ? catRows : [['Sin ventas en el período', '0', '₲ 0', '0%']],
    theme: 'striped',
    headStyles: {
      fillColor: [100, 100, 95],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold'
    },
    styles: { fontSize: 8, cellPadding: 2 },
    columnStyles: {
      0: { fontStyle: 'bold' },
      1: { halign: 'center' },
      2: { halign: 'right' },
      3: { halign: 'center' }
    },
    margin: { left: 14, right: 14 }
  });

  // --- Detail of Sales / Tickets ---
  const afterCatY = (doc as any).lastAutoTable.finalY + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('3. DETALLE DE TRANSACCIONES / TICKETS EMITIDOS', 14, afterCatY);

  const salesTableHeaders = userRole === 'admin'
    ? [['Ticket', 'Fecha', 'Cliente', 'Artículos', 'Pago', 'Total (₲)', 'Costo', 'Ganancia']]
    : [['Ticket', 'Fecha', 'Cliente', 'Artículos', 'Pago', 'Total (₲)']];

  const salesRows = monthSales.map(s => {
    const itemsSummary = s.items.map(i => `${i.quantity}x ${i.productName}`).join(', ');
    const shortItems = itemsSummary.length > 40 ? itemsSummary.slice(0, 37) + '...' : itemsSummary;
    const dateFormatted = new Date(s.date).toLocaleDateString('es-PY', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const payment = PAYMENT_LABELS[s.paymentMethod] || s.paymentMethod;

    if (userRole === 'admin') {
      return [
        s.ticketNumber,
        dateFormatted,
        s.customerName || 'Consumidor Final',
        shortItems,
        payment,
        formatMoney(s.total, '').trim(),
        formatMoney(s.costTotal, '').trim(),
        formatMoney(s.netProfit, '').trim()
      ];
    } else {
      return [
        s.ticketNumber,
        dateFormatted,
        s.customerName || 'Consumidor Final',
        shortItems,
        payment,
        formatMoney(s.total, '').trim()
      ];
    }
  });

  autoTable(doc, {
    startY: afterCatY + 3,
    head: salesTableHeaders,
    body: salesRows.length > 0 ? salesRows : [['-', '-', 'No se registraron ventas este mes', '-', '-', '-']],
    theme: 'grid',
    headStyles: {
      fillColor: BRAND_DARK,
      textColor: [255, 255, 255],
      fontSize: 7.5,
      fontStyle: 'bold',
      halign: 'center'
    },
    styles: { fontSize: 7, cellPadding: 1.8 },
    columnStyles: {
      0: { fontStyle: 'bold', halign: 'center' },
      1: { halign: 'center' },
      4: { halign: 'center' },
      5: { halign: 'right', fontStyle: 'bold' },
      6: { halign: 'right' },
      7: { halign: 'right', fontStyle: 'bold', textColor: [22, 101, 52] }
    },
    margin: { left: 14, right: 14 },
    didDrawPage: (data) => {
      // Footer page numbering
      const totalPages = (doc as any).internal.getNumberOfPages();
      const currPage = data.pageNumber;
      doc.setFontSize(7.5);
      doc.setTextColor(120, 120, 120);
      doc.text(
        `${settings.storeName}  |  Página ${currPage} de ${totalPages}  |  Documento de Control Interno`,
        pageWidth / 2,
        doc.internal.pageSize.getHeight() - 8,
        { align: 'center' }
      );
    }
  });

  // Save the PDF
  const filename = `informe-ventas-${monthName.toLowerCase()}-${year}.pdf`;
  doc.save(filename);
}

/**
 * Generate and download the Current Inventory PDF ready for printing
 */
export function exportInventoryReportPDF(
  products: Product[],
  settings: StoreSettings,
  userRole: 'admin' | 'vendedor' = 'admin'
) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(BRAND_DARK[0], BRAND_DARK[1], BRAND_DARK[2]);
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Brand Name
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(settings.storeName.toUpperCase(), 14, 12);

  // Subtitle
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(230, 230, 220);
  doc.text('INVENTARIO FÍSICO VALORIZADO & CONTROL DE STOCK', 14, 18);
  doc.text(`${settings.address}  |  Tel: ${settings.phone}`, 14, 23);

  // Title on right
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(253, 230, 138); // amber-200
  doc.text('AUDITORÍA DE INVENTARIO ACTUAL', pageWidth - 14, 12, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text(`Fecha y Hora: ${new Date().toLocaleDateString('es-PY')} ${new Date().toLocaleTimeString('es-PY', { hour: '2-digit', minute: '2-digit' })}`, pageWidth - 14, 18, { align: 'right' });
  doc.text(`Total Piezas Registradas: ${products.length} joyas`, pageWidth - 14, 23, { align: 'right' });

  // Calculate inventory metrics
  let totalUnits = 0;
  let totalCostValue = 0;
  let totalRetailValue = 0;
  let lowStockItemsCount = 0;

  products.forEach(p => {
    totalUnits += p.stock;
    totalCostValue += p.costPrice * p.stock;
    totalRetailValue += p.sellingPrice * p.stock;
    if (p.stock <= p.minStockAlert) {
      lowStockItemsCount += 1;
    }
  });

  // Summary strip
  doc.setTextColor(40, 40, 40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('RESUMEN GENERAL DE EXISTENCIAS', 14, 35);

  const summaryHeaders = userRole === 'admin'
    ? [['Modelos / SKUs', 'Unidades Físicas', 'Valorización Costo (CMV)', 'Valorización Venta Pública', 'Potencial Ganancia', 'Alertas de Stock Bajo']]
    : [['Modelos / SKUs', 'Unidades Físicas en Stock', 'Valorización Total Stock', 'Alertas de Stock Bajo']];

  const summaryRows = userRole === 'admin'
    ? [[
        products.length.toString(),
        totalUnits.toString(),
        formatMoney(totalCostValue, settings.currencySymbol),
        formatMoney(totalRetailValue, settings.currencySymbol),
        formatMoney(totalRetailValue - totalCostValue, settings.currencySymbol),
        `${lowStockItemsCount} piezas`
      ]]
    : [[
        products.length.toString(),
        totalUnits.toString(),
        formatMoney(totalRetailValue, settings.currencySymbol),
        `${lowStockItemsCount} piezas`
      ]];

  autoTable(doc, {
    startY: 38,
    head: summaryHeaders,
    body: summaryRows,
    theme: 'grid',
    headStyles: {
      fillColor: [69, 88, 59],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'center'
    },
    bodyStyles: {
      fontSize: 9,
      fontStyle: 'bold',
      halign: 'center',
      textColor: [30, 30, 30]
    },
    margin: { left: 14, right: 14 }
  });

  // Products Table
  const afterSummaryY = (doc as any).lastAutoTable.finalY + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('CATÁLOGO DETALLADO DE JOYAS Y EXISTENCIAS', 14, afterSummaryY);

  const inventoryHeaders = userRole === 'admin'
    ? [['SKU', 'Nombre de la Joya', 'Rubro', 'Material', 'Stock', 'Mín.', 'Estado', 'Costo Unit.', 'Precio Venta', 'Total Costo', 'Total Venta']]
    : [['SKU', 'Nombre de la Joya', 'Rubro', 'Material', 'Stock', 'Mín.', 'Estado', 'Precio Venta', 'Total Stock (₲)']];

  // Sort products by SKU
  const sorted = [...products].sort((a, b) => a.sku.localeCompare(b.sku, undefined, { numeric: true }));

  const inventoryRows = sorted.map(p => {
    const isLow = p.stock <= p.minStockAlert;
    const statusText = p.stock === 0 ? 'AGOTADO' : isLow ? 'STOCK BAJO' : 'OK';
    const cat = CATEGORY_LABELS[p.category] || p.category;
    const mat = (p.material || '').replace('acero_', 'Acero ').replace('_', ' ');

    if (userRole === 'admin') {
      return [
        p.sku,
        p.name,
        cat,
        mat,
        p.stock.toString(),
        p.minStockAlert.toString(),
        statusText,
        formatMoney(p.costPrice, '').trim(),
        formatMoney(p.sellingPrice, '').trim(),
        formatMoney(p.costPrice * p.stock, '').trim(),
        formatMoney(p.sellingPrice * p.stock, '').trim()
      ];
    } else {
      return [
        p.sku,
        p.name,
        cat,
        mat,
        p.stock.toString(),
        p.minStockAlert.toString(),
        statusText,
        formatMoney(p.sellingPrice, '').trim(),
        formatMoney(p.sellingPrice * p.stock, '').trim()
      ];
    }
  });

  autoTable(doc, {
    startY: afterSummaryY + 3,
    head: inventoryHeaders,
    body: inventoryRows,
    theme: 'striped',
    headStyles: {
      fillColor: BRAND_DARK,
      textColor: [255, 255, 255],
      fontSize: 7.5,
      fontStyle: 'bold',
      halign: 'center'
    },
    styles: { fontSize: 7, cellPadding: 1.6 },
    columnStyles: {
      0: { fontStyle: 'bold', halign: 'center', cellWidth: 20 },
      1: { fontStyle: 'bold', cellWidth: 'auto' },
      4: { halign: 'center', fontStyle: 'bold' },
      5: { halign: 'center' },
      6: { halign: 'center', fontStyle: 'bold' },
      7: { halign: 'right' },
      8: { halign: 'right', fontStyle: 'bold' },
      9: { halign: 'right' },
      10: { halign: 'right', fontStyle: 'bold' }
    },
    didParseCell: (data) => {
      // Highlight low stock or agotado in red/amber
      if (data.section === 'body' && data.column.index === 6) {
        if (data.cell.raw === 'AGOTADO') {
          data.cell.styles.textColor = [220, 38, 38]; // red
          data.cell.styles.fontStyle = 'bold';
        } else if (data.cell.raw === 'STOCK BAJO') {
          data.cell.styles.textColor = [180, 83, 9]; // amber
          data.cell.styles.fontStyle = 'bold';
        } else {
          data.cell.styles.textColor = [22, 101, 52]; // green
        }
      }
    },
    margin: { left: 14, right: 14 },
    didDrawPage: (data) => {
      const totalPages = (doc as any).internal.getNumberOfPages();
      const currPage = data.pageNumber;
      doc.setFontSize(7.5);
      doc.setTextColor(120, 120, 120);
      doc.text(
        `${settings.storeName}  |  Inventario Valorizado  |  Página ${currPage} de ${totalPages}  |  Generado el ${new Date().toLocaleDateString('es-PY')}`,
        pageWidth / 2,
        doc.internal.pageSize.getHeight() - 8,
        { align: 'center' }
      );
    }
  });

  const filename = `inventario-sthefy-${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
}
