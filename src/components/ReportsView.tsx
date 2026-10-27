import React, { useState, useMemo } from 'react';
import { 
  BarChart3, Calendar, Download, Printer, TrendingUp, 
  DollarSign, Package, RotateCcw, CreditCard, ChevronLeft, 
  ChevronRight, Sparkles, PieChart, ArrowUpRight, FileText
} from 'lucide-react';
import { 
  Sale, ReturnRecord, Product, CATEGORY_LABELS, 
  MATERIAL_LABELS, PAYMENT_LABELS, JewelryCategory, JewelryMaterial, PaymentMethod, UserRole 
} from '../types/jewelry';
import { formatMoney, formatDate, formatDateOnly, StoreSettings } from '../utils/storage';
import { Lock, ShieldAlert, KeyRound } from 'lucide-react';
import { exportSalesReportPDF, exportInventoryReportPDF } from '../utils/pdfExport';

interface ReportsViewProps {
  sales: Sale[];
  returns: ReturnRecord[];
  products: Product[];
  settings: StoreSettings;
  userRole?: UserRole;
  onUnlockAdmin?: () => void;
}

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

export const ReportsView: React.FC<ReportsViewProps> = ({
  sales,
  returns,
  products,
  settings,
  userRole = 'admin',
  onUnlockAdmin
}) => {
  const currentDate = new Date();
  const [selectedYear, setSelectedYear] = useState<number>(currentDate.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(currentDate.getMonth()); // 0-indexed

  if (userRole === 'vendedor') {
    return (
      <div className="bg-white rounded-2xl border border-stone-200 p-8 sm:p-12 text-center max-w-lg mx-auto shadow-sm my-8">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto mb-4">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="font-display text-xl font-bold text-stone-900 mb-2">
          Reportes Financieros Restringidos
        </h2>
        <p className="text-xs text-stone-500 leading-relaxed mb-6">
          Los balances de costo de compra, márgenes de ganancia y recaudación global están protegidos y solo son visibles en el perfil de <strong>Dueña / Administradora</strong>.
        </p>
        <button
          onClick={onUnlockAdmin}
          className="px-5 py-2.5 bg-stone-900 text-amber-100 hover:bg-stone-800 rounded-xl font-semibold text-xs transition-colors shadow-sm inline-flex items-center gap-2"
        >
          <KeyRound className="w-4 h-4 text-amber-300" />
          <span>Ingresar PIN de Dueña</span>
        </button>
      </div>
    );
  }

  // Month navigation
  const handlePrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear(prev => prev - 1);
    } else {
      setSelectedMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear(prev => prev + 1);
    } else {
      setSelectedMonth(prev => prev + 1);
    }
  };

  // Filter sales for the selected month and year
  const monthSales = useMemo(() => {
    return sales.filter(s => {
      const d = new Date(s.date);
      return d.getFullYear() === selectedYear && d.getMonth() === selectedMonth;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [sales, selectedYear, selectedMonth]);

  // Filter returns for the selected month and year
  const monthReturns = useMemo(() => {
    return returns.filter(r => {
      const d = new Date(r.date);
      return d.getFullYear() === selectedYear && d.getMonth() === selectedMonth;
    });
  }, [returns, selectedYear, selectedMonth]);

  // Monthly KPI Aggregations
  const monthlyMetrics = useMemo(() => {
    let grossRevenue = 0;
    let costOfGoods = 0;
    let totalDiscount = 0;
    let unitsSold = 0;

    monthSales.forEach(s => {
      grossRevenue += s.total;
      costOfGoods += s.costTotal;
      totalDiscount += s.discountTotal;
      s.items.forEach(item => {
        unitsSold += item.quantity;
      });
    });

    const netProfit = grossRevenue - costOfGoods;
    const marginPercent = grossRevenue > 0 ? (netProfit / grossRevenue) * 100 : 0;
    const ticketCount = monthSales.length;
    const avgTicket = ticketCount > 0 ? grossRevenue / ticketCount : 0;

    // Returns metrics
    let totalRefunds = 0;
    let defectiveLoss = 0;
    monthReturns.forEach(r => {
      if (r.refundAmount) totalRefunds += r.refundAmount;
      if (r.resolution === 'baja_defectuoso') {
        const p = products.find(prod => prod.id === r.productId);
        defectiveLoss += (p ? p.costPrice : 0) * r.quantity;
      }
    });

    return {
      grossRevenue,
      costOfGoods,
      netProfit,
      marginPercent,
      ticketCount,
      avgTicket,
      unitsSold,
      totalRefunds,
      defectiveLoss
    };
  }, [monthSales, monthReturns, products]);

  // Daily revenue data for SVG chart
  const dailyData = useMemo(() => {
    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const dayMap = new Array(daysInMonth).fill(0);

    monthSales.forEach(s => {
      const day = new Date(s.date).getDate(); // 1 to 31
      if (day >= 1 && day <= daysInMonth) {
        dayMap[day - 1] += s.total;
      }
    });

    const maxDayRevenue = Math.max(...dayMap, 1000);
    return {
      daysInMonth,
      dayMap,
      maxDayRevenue
    };
  }, [monthSales, selectedYear, selectedMonth]);

  // Sales by Category
  const categoryBreakdown = useMemo(() => {
    const catMap = new Map<JewelryCategory, { count: number; revenue: number }>();

    monthSales.forEach(s => {
      s.items.forEach(item => {
        const cat = item.category;
        const current = catMap.get(cat) || { count: 0, revenue: 0 };
        current.count += item.quantity;
        current.revenue += item.subtotal;
        catMap.set(cat, current);
      });
    });

    const list = Array.from(catMap.entries()).map(([category, val]) => ({
      category,
      label: CATEGORY_LABELS[category] || category,
      count: val.count,
      revenue: val.revenue,
      percentage: monthlyMetrics.grossRevenue > 0 ? (val.revenue / monthlyMetrics.grossRevenue) * 100 : 0
    })).sort((a, b) => b.revenue - a.revenue);

    return list;
  }, [monthSales, monthlyMetrics.grossRevenue]);

  // Sales by Material
  const materialBreakdown = useMemo(() => {
    const matMap = new Map<JewelryMaterial, { count: number; revenue: number }>();

    monthSales.forEach(s => {
      s.items.forEach(item => {
        const mat = item.material;
        const current = matMap.get(mat) || { count: 0, revenue: 0 };
        current.count += item.quantity;
        current.revenue += item.subtotal;
        matMap.set(mat, current);
      });
    });

    return Array.from(matMap.entries()).map(([material, val]) => ({
      material,
      label: MATERIAL_LABELS[material] || material,
      count: val.count,
      revenue: val.revenue,
      percentage: monthlyMetrics.grossRevenue > 0 ? (val.revenue / monthlyMetrics.grossRevenue) * 100 : 0
    })).sort((a, b) => b.revenue - a.revenue);
  }, [monthSales, monthlyMetrics.grossRevenue]);

  // Payment method distribution
  const paymentBreakdown = useMemo(() => {
    const pMap = new Map<PaymentMethod, { count: number; total: number }>();

    monthSales.forEach(s => {
      const pm = s.paymentMethod;
      const current = pMap.get(pm) || { count: 0, total: 0 };
      current.count += 1;
      current.total += s.total;
      pMap.set(pm, current);
    });

    return Array.from(pMap.entries()).map(([method, val]) => ({
      method,
      label: PAYMENT_LABELS[method] || method,
      count: val.count,
      total: val.total,
      percentage: monthlyMetrics.grossRevenue > 0 ? (val.total / monthlyMetrics.grossRevenue) * 100 : 0
    })).sort((a, b) => b.total - a.total);
  }, [monthSales, monthlyMetrics.grossRevenue]);

  // Top 5 Best Sellers
  const topSellers = useMemo(() => {
    const itemMap = new Map<string, { name: string; sku: string; units: number; revenue: number }>();

    monthSales.forEach(s => {
      s.items.forEach(item => {
        const key = item.productId;
        const current = itemMap.get(key) || { name: item.productName, sku: item.sku, units: 0, revenue: 0 };
        current.units += item.quantity;
        current.revenue += item.subtotal;
        itemMap.set(key, current);
      });
    });

    return Array.from(itemMap.values()).sort((a, b) => b.units - a.units).slice(0, 5);
  }, [monthSales]);

  // Export to CSV
  const handleExportCSV = () => {
    if (monthSales.length === 0) {
      alert('No hay ventas registradas en el mes seleccionado para exportar.');
      return;
    }

    const headers = ['Ticket', 'Fecha', 'Cliente', 'Artículos', 'Subtotal', 'Descuento', 'Total', 'Costo', 'Ganancia Neta', 'Medio de Pago', 'Estado'];
    const rows = monthSales.map(s => [
      s.ticketNumber,
      formatDate(s.date),
      `"${s.customerName || 'Consumidor Final'}"`,
      `"${s.items.map(i => `${i.quantity}x ${i.productName}${i.size ? ` (Talle ${i.size})` : ''}`).join('; ')}"`,
      s.subtotal,
      s.discountTotal,
      s.total,
      s.costTotal,
      s.netProfit,
      PAYMENT_LABELS[s.paymentMethod],
      s.status
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reporte-ventas-${MONTH_NAMES[selectedMonth].toLowerCase()}-${selectedYear}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // PDF Exports
  const [isExportingSalesPDF, setIsExportingSalesPDF] = useState(false);
  const [isExportingInvPDF, setIsExportingInvPDF] = useState(false);

  const handleExportSalesPDF = () => {
    try {
      setIsExportingSalesPDF(true);
      exportSalesReportPDF(
        monthSales,
        MONTH_NAMES[selectedMonth],
        selectedYear,
        monthlyMetrics,
        settings,
        userRole
      );
    } catch (error) {
      console.error('Error exporting sales PDF:', error);
      alert('Error al generar el PDF de ventas. Por favor intente nuevamente.');
    } finally {
      setIsExportingSalesPDF(false);
    }
  };

  const handleExportInventoryPDF = () => {
    try {
      setIsExportingInvPDF(true);
      exportInventoryReportPDF(
        products,
        settings,
        userRole
      );
    } catch (error) {
      console.error('Error exporting inventory PDF:', error);
      alert('Error al generar el PDF de inventario. Por favor intente nuevamente.');
    } finally {
      setIsExportingInvPDF(false);
    }
  };

  // Print Executive Summary
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      
      {/* Month Selector Bar & Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-stone-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
            Reporte Mensual Ejecutivo
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Análisis financiero de ventas, costos de mercadería, margen neto real y exportación de balances
          </p>
        </div>

        {/* Month Picker Controls & Export Actions */}
        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          {/* Month Selector */}
          <div className="flex items-center bg-white border border-stone-200 rounded-lg shadow-2xs p-1">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded transition-colors"
              title="Mes Anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="px-3 text-xs font-bold text-stone-900 min-w-36 text-center">
              {MONTH_NAMES[selectedMonth]} {selectedYear}
            </div>
            <button
              onClick={handleNextMonth}
              className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded transition-colors"
              title="Mes Siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* PDF Sales Button */}
          <button
            onClick={handleExportSalesPDF}
            disabled={isExportingSalesPDF}
            title="Descargar informe de ventas del mes en PDF imprimible"
            className="px-3 py-2 text-xs font-semibold bg-[#2d3d27] text-amber-200 hover:bg-[#3b4f33] rounded-lg flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <FileText className="w-3.5 h-3.5 text-amber-300" />
            <span>{isExportingSalesPDF ? 'Generando...' : 'PDF Ventas'}</span>
          </button>

          {/* PDF Inventory Button */}
          <button
            onClick={handleExportInventoryPDF}
            disabled={isExportingInvPDF}
            title="Descargar auditoría completa del inventario actual valorizado en PDF para imprimir"
            className="px-3 py-2 text-xs font-semibold bg-emerald-800 text-emerald-100 hover:bg-emerald-900 rounded-lg flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <Package className="w-3.5 h-3.5 text-emerald-300" />
            <span>{isExportingInvPDF ? 'Generando...' : 'PDF Inventario'}</span>
          </button>

          {/* CSV Button */}
          <button
            onClick={handleExportCSV}
            title="Exportar archivo CSV para Excel"
            className="px-3 py-2 text-xs font-semibold bg-white border border-stone-300 text-stone-700 hover:bg-stone-50 rounded-lg flex items-center gap-1.5 transition-colors shadow-2xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>

          {/* Browser Print Button */}
          <button
            onClick={handlePrint}
            title="Imprimir vista de pantalla"
            className="p-2 text-xs font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200 rounded-lg flex items-center transition-colors shadow-2xs"
          >
            <Printer className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main KPI Cards Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs mb-1">
            <span>Facturación Total Bruta</span>
            <DollarSign className="w-4 h-4 text-stone-400" />
          </div>
          <p className="font-mono text-2xl font-bold text-stone-900 tabular-nums">
            {formatMoney(monthlyMetrics.grossRevenue, settings.currencySymbol)}
          </p>
          <div className="flex items-center gap-2 text-[11px] text-stone-500 mt-1">
            <span>{monthlyMetrics.ticketCount} tickets</span>
            <span aria-hidden="true">·</span>
            <span>{monthlyMetrics.unitsSold} joyas vendidas</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs mb-1">
            <span>Costo Mercadería (CMV)</span>
            <Package className="w-4 h-4 text-stone-400" />
          </div>
          <p className="font-mono text-2xl font-bold text-stone-700 tabular-nums">
            {formatMoney(monthlyMetrics.costOfGoods, settings.currencySymbol)}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">
            Costo mayorista de las piezas vendidas
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs mb-1">
            <span>Ganancia Neta Real</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-mono text-2xl font-bold text-emerald-800 tabular-nums">
            {formatMoney(monthlyMetrics.netProfit, settings.currencySymbol)}
          </p>
          <div className="flex items-center gap-1.5 text-[11px] text-stone-500 mt-1">
            <span>Margen de Utilidad:</span>
            <span className="font-mono font-bold text-emerald-700 tabular-nums">
              {monthlyMetrics.marginPercent.toFixed(1)}%
            </span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs mb-1">
            <span>Ticket Promedio</span>
            <CreditCard className="w-4 h-4 text-stone-400" />
          </div>
          <p className="font-mono text-2xl font-bold text-stone-900 tabular-nums">
            {formatMoney(monthlyMetrics.avgTicket, settings.currencySymbol)}
          </p>
          <div className="flex items-center gap-2 text-[11px] text-stone-500 mt-1">
            <span>{monthReturns.length} devoluciones</span>
            {monthlyMetrics.defectiveLoss > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-rose-600 font-mono">Bajas: {formatMoney(monthlyMetrics.defectiveLoss, settings.currencySymbol)}</span>
              </>
            )}
          </div>
        </div>

      </div>

      {/* SVG Daily Sales Evolution Chart */}
      <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-stone-900 text-sm">
              Evolución Diaria de Ventas — {MONTH_NAMES[selectedMonth]} {selectedYear}
            </h3>
            <p className="text-xs text-stone-500">
              Distribución de ingresos día por día del mes
            </p>
          </div>
          <span className="text-xs font-mono text-stone-500">
            Pico máximo: {formatMoney(dailyData.maxDayRevenue, settings.currencySymbol)}
          </span>
        </div>

        {/* SVG Histogram */}
        <div className="h-44 w-full pt-3">
          <svg className="w-full h-full overflow-visible" viewBox={`0 0 ${dailyData.daysInMonth * 20} 100`} preserveAspectRatio="none">
            {/* Horizontal guideline */}
            <line x1="0" y1="20" x2={dailyData.daysInMonth * 20} y2="20" stroke="#f1f1ee" strokeDasharray="4 4" strokeWidth="1" />
            <line x1="0" y1="50" x2={dailyData.daysInMonth * 20} y2="50" stroke="#f1f1ee" strokeDasharray="4 4" strokeWidth="1" />
            <line x1="0" y1="80" x2={dailyData.daysInMonth * 20} y2="80" stroke="#f1f1ee" strokeDasharray="4 4" strokeWidth="1" />

            {/* Bars */}
            {dailyData.dayMap.map((rev, idx) => {
              const dayNum = idx + 1;
              const barHeight = Math.max(2, (rev / dailyData.maxDayRevenue) * 80);
              const xPos = idx * 20 + 3;
              const yPos = 90 - barHeight;
              const hasSales = rev > 0;

              return (
                <g key={dayNum} className="group">
                  <rect
                    x={xPos}
                    y={yPos}
                    width="14"
                    height={barHeight}
                    rx="2"
                    className={`transition-all ${
                      hasSales ? 'fill-amber-600 hover:fill-amber-500' : 'fill-stone-200'
                    }`}
                  >
                    <title>Día {dayNum}: {formatMoney(rev, settings.currencySymbol)}</title>
                  </rect>
                  {dayNum % 5 === 1 && (
                    <text
                      x={xPos + 7}
                      y="98"
                      fontSize="6"
                      textAnchor="middle"
                      className="fill-stone-400 font-mono"
                    >
                      {dayNum}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* 2-Column Analytical Breakdown: Categories vs Materials vs Payments */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        
        {/* Category Breakdown */}
        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-stone-100 pb-2">
            <h4 className="font-semibold text-xs text-stone-900 uppercase tracking-wide">
              Ventas por Categoría
            </h4>
            <span className="text-[11px] text-stone-500">Recaudación</span>
          </div>

          <div className="space-y-2.5">
            {categoryBreakdown.length === 0 ? (
              <p className="text-xs text-stone-400 py-4 text-center">Sin ventas este mes</p>
            ) : (
              categoryBreakdown.map(cat => (
                <div key={cat.category} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-stone-800 font-medium">{cat.label} ({cat.count} u.)</span>
                    <span className="font-mono font-bold text-stone-900 tabular-nums">
                      {formatMoney(cat.revenue, settings.currencySymbol)}
                    </span>
                  </div>
                  <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-amber-600 h-full rounded-full transition-all"
                      style={{ width: `${cat.percentage}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Material Breakdown */}
        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-stone-100 pb-2">
            <h4 className="font-semibold text-xs text-stone-900 uppercase tracking-wide">
              Ventas por Material
            </h4>
            <span className="text-[11px] text-stone-500">Distribución</span>
          </div>

          <div className="space-y-2.5">
            {materialBreakdown.length === 0 ? (
              <p className="text-xs text-stone-400 py-4 text-center">Sin ventas este mes</p>
            ) : (
              materialBreakdown.map(mat => (
                <div key={mat.material} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-stone-800 font-medium">{mat.label} ({mat.count} u.)</span>
                    <span className="font-mono font-bold text-stone-900 tabular-nums">
                      {mat.percentage.toFixed(0)}%
                    </span>
                  </div>
                  <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-stone-800 h-full rounded-full transition-all"
                      style={{ width: `${mat.percentage}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Payment Methods Breakdown */}
        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-2xs space-y-3 md:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between border-b border-stone-100 pb-2">
            <h4 className="font-semibold text-xs text-stone-900 uppercase tracking-wide">
              Medios de Pago
            </h4>
            <span className="text-[11px] text-stone-500">Participación</span>
          </div>

          <div className="space-y-2.5">
            {paymentBreakdown.length === 0 ? (
              <p className="text-xs text-stone-400 py-4 text-center">Sin ventas este mes</p>
            ) : (
              paymentBreakdown.map(pay => (
                <div key={pay.method} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-stone-800 font-medium">{pay.label} ({pay.count})</span>
                    <span className="font-mono font-bold text-stone-900 tabular-nums">
                      {formatMoney(pay.total, settings.currencySymbol)}
                    </span>
                  </div>
                  <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full transition-all"
                      style={{ width: `${pay.percentage}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Top 5 Best Selling Jewelry */}
      <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-2xs space-y-3">
        <h4 className="font-semibold text-xs text-stone-900 uppercase tracking-wide border-b border-stone-100 pb-2">
          Top 5 Joyas Más Vendidas del Mes (Best Sellers)
        </h4>

        {topSellers.length === 0 ? (
          <p className="text-xs text-stone-400 py-3 text-center">Sin datos de ventas en este período</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {topSellers.map((item, idx) => (
              <div key={item.sku} className="p-3 bg-stone-50 rounded-lg border border-stone-200/80 flex flex-col justify-between">
                <div>
                  <span className="font-mono text-xs font-bold text-amber-700 block">
                    #{idx + 1} · {item.sku}
                  </span>
                  <p className="font-semibold text-xs text-stone-900 mt-1 line-clamp-2">
                    {item.name}
                  </p>
                </div>
                <div className="pt-2 mt-2 border-t border-stone-200/60 flex items-center justify-between text-xs">
                  <span className="text-stone-500">{item.units} vendidas</span>
                  <span className="font-mono font-bold text-stone-900 tabular-nums">
                    {formatMoney(item.revenue, settings.currencySymbol)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Detailed Ledger Table of Sales in the Month */}
      <div className="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-stone-100 flex items-center justify-between">
          <h3 className="font-semibold text-stone-900 text-sm">
            Libro de Ventas Detallado ({monthSales.length} comprobantes)
          </h3>
          <span className="text-xs text-stone-500 font-mono">
            {MONTH_NAMES[selectedMonth]} {selectedYear}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-200 text-stone-600 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-3">Ticket / Fecha</th>
                <th className="py-3 px-3">Cliente</th>
                <th className="py-3 px-3">Joyas Vendidas</th>
                <th className="py-3 px-3">Medio de Pago</th>
                <th className="py-3 px-3 text-right">Total Facturado</th>
                <th className="py-3 px-3 text-right">Ganancia Neta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-stone-800">
              {monthSales.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-stone-400">
                    No hay ventas registradas en {MONTH_NAMES[selectedMonth]} de {selectedYear}.
                  </td>
                </tr>
              ) : (
                monthSales.map(sale => (
                  <tr key={sale.id} className="hover:bg-amber-50/20 transition-colors">
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="font-mono font-bold text-stone-900 block">{sale.ticketNumber}</span>
                      <span className="text-[11px] text-stone-500">{formatDate(sale.date)}</span>
                    </td>

                    <td className="py-3 px-3">
                      <span className="font-medium text-stone-900 block">{sale.customerName || 'Consumidor Final'}</span>
                      {sale.customerPhone && (
                        <span className="text-[10px] text-stone-500 block">{sale.customerPhone}</span>
                      )}
                    </td>

                    <td className="py-3 px-3">
                      <div className="space-y-0.5 max-w-sm">
                        {sale.items.map((i, idx) => (
                          <div key={idx} className="text-xs text-stone-700 truncate">
                            <span className="font-bold">{i.quantity}x</span> {i.productName}
                            {i.size && <span className="text-[10px] text-stone-500"> (Talle {i.size})</span>}
                          </div>
                        ))}
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="text-xs text-stone-700">{PAYMENT_LABELS[sale.paymentMethod]}</span>
                      {sale.paymentMethod === 'tarjeta_credito' && sale.paymentDetails?.cardInstallments && (
                        <span className="text-[10px] text-stone-500 block font-mono">
                          {sale.paymentDetails.cardInstallments} cuotas
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <span className="font-mono font-bold text-stone-900 text-xs tabular-nums block">
                        {formatMoney(sale.total, settings.currencySymbol)}
                      </span>
                      {sale.discountTotal > 0 && (
                        <span className="text-[10px] text-emerald-700 font-mono">
                          Desc: -{formatMoney(sale.discountTotal, settings.currencySymbol)}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <span className="font-mono font-bold text-emerald-700 text-xs tabular-nums block">
                        +{formatMoney(sale.netProfit, settings.currencySymbol)}
                      </span>
                      <span className="text-[10px] text-stone-400 font-mono tabular-nums">
                        Costo: {formatMoney(sale.costTotal, settings.currencySymbol)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Printable PDF Export Center Card */}
      <div className="bg-stone-50 border border-stone-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h4 className="font-display font-bold text-stone-900 text-base flex items-center gap-2">
              <Printer className="w-4 h-4 text-amber-700" />
              <span>Documentos en PDF Listos para Imprimir (Formato A4)</span>
            </h4>
            <p className="text-xs text-stone-500 mt-0.5">
              Archivos PDF limpios y estructurados con membrete oficial de {settings.storeName}, optimizados para impresoras estándar o guardado digital.
            </p>
          </div>
          <span className="text-[11px] font-mono bg-stone-200/80 text-stone-700 px-2.5 py-1 rounded-md self-start sm:self-auto font-medium">
            Moneda: Guaraníes (₲)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          {/* Card 1: Sales Report PDF */}
          <div className="bg-white p-4 rounded-xl border border-stone-200 flex flex-col justify-between hover:border-amber-300 transition-colors shadow-2xs">
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h5 className="font-semibold text-stone-900 text-xs">
                    Informe Mensual de Ventas ({MONTH_NAMES[selectedMonth]} {selectedYear})
                  </h5>
                  <span className="text-[11px] text-stone-400">
                    {monthSales.length} comprobantes · Facturación: {formatMoney(monthlyMetrics.grossRevenue, settings.currencySymbol)}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-stone-600 leading-relaxed mb-3">
                Incluye resumen ejecutivo financiero, tabla de ventas por categoría de joya y el libro detallado de tickets emitidos con medio de pago y clientes.
              </p>
            </div>
            <button
              onClick={handleExportSalesPDF}
              disabled={isExportingSalesPDF}
              className="w-full py-2 px-3 text-xs font-semibold bg-[#2d3d27] text-amber-200 hover:bg-[#3b4f33] rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-amber-300" />
              <span>{isExportingSalesPDF ? 'Generando PDF...' : 'Descargar PDF de Ventas'}</span>
            </button>
          </div>

          {/* Card 2: Inventory Audit PDF */}
          <div className="bg-white p-4 rounded-xl border border-stone-200 flex flex-col justify-between hover:border-emerald-300 transition-colors shadow-2xs">
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center shrink-0">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <h5 className="font-semibold text-stone-900 text-xs">
                    Auditoría de Inventario Físico Actual
                  </h5>
                  <span className="text-[11px] text-stone-400">
                    {products.length} joyas en catálogo · Estado en tiempo real
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-stone-600 leading-relaxed mb-3">
                Planilla completa de existencias en formato apaisado (Landscape): códigos SKU, descripciones, unidades en stock, alertas de mínimo y valorización total en Guaraníes.
              </p>
            </div>
            <button
              onClick={handleExportInventoryPDF}
              disabled={isExportingInvPDF}
              className="w-full py-2 px-3 text-xs font-semibold bg-emerald-800 text-emerald-100 hover:bg-emerald-900 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-300" />
              <span>{isExportingInvPDF ? 'Generando PDF...' : 'Descargar PDF de Inventario'}</span>
            </button>
          </div>

        </div>
      </div>

    </div>
  );
};
