import React from 'react';
import { X, Printer, CheckCircle2, MessageCircle, Sparkles } from 'lucide-react';
import { Sale, PAYMENT_LABELS } from '../types/jewelry';
import { formatMoney, formatDate, StoreSettings } from '../utils/storage';

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  sale: Sale | null;
  settings: StoreSettings;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  isOpen,
  onClose,
  sale,
  settings
}) => {
  if (!isOpen || !sale) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleShareWhatsApp = () => {
    if (!sale) return;
    const itemsText = sale.items
      .map(i => `• ${i.quantity}x ${i.productName}${i.size ? ` (Talle ${i.size})` : ''}${i.color ? ` (${i.color})` : ''} - ${formatMoney(i.subtotal, settings.currencySymbol)}`)
      .join('%0A');

    const text = `*COMPROBANTE DE COMPRA - ${settings.storeName}*%0A` +
      `Ticket: *${sale.ticketNumber}*%0A` +
      `Fecha: ${formatDate(sale.date)}%0A` +
      `Cliente: ${sale.customerName || 'Consumidor Final'}%0A` +
      `--------------------------------%0A` +
      `*DETALLE:*%0A${itemsText}%0A` +
      `--------------------------------%0A` +
      `*TOTAL: ${formatMoney(sale.total, settings.currencySymbol)}*%0A` +
      `Método de pago: ${PAYMENT_LABELS[sale.paymentMethod]}%0A` +
      `%0A_${settings.ticketFooterMessage}_`;

    const phoneClean = sale.customerPhone ? sale.customerPhone.replace(/[^0-9]/g, '') : '';
    const url = phoneClean 
      ? `https://wa.me/${phoneClean}?text=${text}`
      : `https://wa.me/?text=${text}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white text-stone-900 rounded-xl shadow-2xl max-w-sm w-full my-6 border border-stone-200 overflow-hidden">
        
        {/* Top Success Banner (no-print) */}
        <div className="p-4 bg-emerald-50 border-b border-emerald-100 flex items-center justify-between no-print">
          <div className="flex items-center gap-2 text-emerald-800">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span className="font-semibold text-xs uppercase tracking-wide">
              ¡Venta Registrada con Éxito!
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-stone-700 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable Thermal Receipt Container */}
        <div 
          id="printable-receipt"
          className="p-6 font-mono text-xs bg-white text-stone-900 leading-relaxed border-b border-stone-200"
        >
          {/* Header */}
          <div className="text-center pb-3 border-b border-dashed border-stone-300">
            {settings.logoUrl && (
              <div className="w-14 h-14 mx-auto mb-2 rounded-full overflow-hidden border border-stone-300 bg-[#45583b]">
                <img
                  src={settings.logoUrl}
                  alt={settings.storeName}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <h3 className="font-display font-bold text-base tracking-wider text-stone-900 uppercase">
              {settings.storeName}
            </h3>
            <p className="text-[10px] text-stone-600 font-sans mt-0.5">{settings.slogan}</p>
            <p className="text-[10px] text-stone-500 mt-1">{settings.address}</p>
            <p className="text-[10px] text-stone-500">{settings.phone}</p>
            <p className="text-[10px] text-stone-500">{settings.instagram}</p>
          </div>

          {/* Ticket metadata */}
          <div className="py-2.5 border-b border-dashed border-stone-300 text-[11px] space-y-0.5">
            <div className="flex justify-between">
              <span className="text-stone-500">Comprobante:</span>
              <span className="font-bold">{sale.ticketNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Fecha / Hora:</span>
              <span>{formatDate(sale.date)}</span>
            </div>
            {sale.customerName && (
              <div className="flex justify-between">
                <span className="text-stone-500">Cliente:</span>
                <span>{sale.customerName}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-stone-500">Medio de Pago:</span>
              <span>{PAYMENT_LABELS[sale.paymentMethod]}</span>
            </div>
          </div>

          {/* Items itemized */}
          <div className="py-3 border-b border-dashed border-stone-300 space-y-2">
            <div className="flex justify-between text-[10px] uppercase font-bold text-stone-400">
              <span>Cant. / Detalle</span>
              <span>Importe</span>
            </div>
            {sale.items.map((item, idx) => (
              <div key={idx} className="space-y-0.5">
                <div className="flex justify-between font-semibold">
                  <span className="truncate pr-2">
                    {item.quantity}x {item.productName}
                  </span>
                  <span className="tabular-nums">
                    {formatMoney(item.subtotal, settings.currencySymbol)}
                  </span>
                </div>
                <div className="flex justify-between text-[10px] text-stone-500">
                  <span>
                    SKU: {item.sku} {item.size ? `· Talle: ${item.size}` : ''} {item.color ? `· Color: ${item.color}` : ''}
                  </span>
                  <span>({formatMoney(item.unitPrice, settings.currencySymbol)} c/u)</span>
                </div>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="py-2.5 space-y-1">
            <div className="flex justify-between text-stone-600">
              <span>Subtotal:</span>
              <span className="tabular-nums">{formatMoney(sale.subtotal, settings.currencySymbol)}</span>
            </div>
            {sale.discountTotal > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Descuento aplicado:</span>
                <span className="tabular-nums">-{formatMoney(sale.discountTotal, settings.currencySymbol)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold pt-1 border-t border-stone-200">
              <span>TOTAL A COBRAR:</span>
              <span className="text-stone-900 tabular-nums">
                {formatMoney(sale.total, settings.currencySymbol)}
              </span>
            </div>

            {/* Payment Details */}
            {sale.paymentMethod === 'efectivo' && sale.paymentDetails?.cashAmount && (
              <div className="pt-1.5 text-[10px] text-stone-600 border-t border-dashed border-stone-200 mt-1">
                <div className="flex justify-between">
                  <span>Efectivo recibido:</span>
                  <span>{formatMoney(sale.paymentDetails.cashAmount, settings.currencySymbol)}</span>
                </div>
                <div className="flex justify-between font-semibold text-stone-800">
                  <span>Vuelto entregado:</span>
                  <span>{formatMoney(sale.paymentDetails.changeGiven || 0, settings.currencySymbol)}</span>
                </div>
              </div>
            )}

            {sale.paymentMethod === 'transferencia' && sale.paymentDetails?.transferReference && (
              <div className="pt-1 text-[10px] text-stone-600">
                <span>Ref. Transferencia: {sale.paymentDetails.transferReference}</span>
              </div>
            )}
          </div>

          {/* Guarantee & Quality Assurance note */}
          <div className="pt-3 border-t border-dashed border-stone-300 text-center text-[10px] text-stone-500 font-sans space-y-1">
            <p className="font-semibold text-stone-700">
              Garantía de Acero Quirúrgico 316L
            </p>
            <p className="leading-tight">
              {settings.ticketFooterMessage}
            </p>
          </div>
        </div>

        {/* Modal Buttons (no-print) */}
        <div className="p-4 bg-stone-50 flex flex-col gap-2 no-print">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handlePrint}
              className="py-2 px-3 text-xs font-semibold bg-stone-900 text-amber-100 hover:bg-stone-800 rounded-lg flex items-center justify-center gap-1.5 transition-colors shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir Ticket</span>
            </button>

            <button
              onClick={handleShareWhatsApp}
              className="py-2 px-3 text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-500 rounded-lg flex items-center justify-center gap-1.5 transition-colors shadow-xs"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Enviar WhatsApp</span>
            </button>
          </div>

          <button
            onClick={onClose}
            className="w-full py-2 text-xs font-medium text-stone-600 hover:text-stone-900 rounded-lg hover:bg-stone-200/50 transition-colors"
          >
            Nueva Venta / Cerrar
          </button>
        </div>

      </div>
    </div>
  );
};
