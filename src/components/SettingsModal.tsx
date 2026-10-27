import React, { useState } from 'react';
import { X, Save, Download, Upload, RotateCcw, Shield, Store, Check } from 'lucide-react';
import { StoreSettings, exportSystemBackup } from '../utils/storage';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: StoreSettings;
  onSaveSettings: (newSettings: StoreSettings) => void;
  onResetData: () => void;
  onManualSyncCatalog?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
  onResetData,
  onManualSyncCatalog
}) => {
  const [formData, setFormData] = useState<StoreSettings>({ ...settings });
  const [saveSuccess, setSaveSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(formData);
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 800);
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.products && Array.isArray(data.products)) {
          localStorage.setItem('aurea_products_v1', JSON.stringify(data.products));
        }
        if (data.sales && Array.isArray(data.sales)) {
          localStorage.setItem('aurea_sales_v1', JSON.stringify(data.sales));
        }
        if (data.returns && Array.isArray(data.returns)) {
          localStorage.setItem('aurea_returns_v1', JSON.stringify(data.returns));
        }
        if (data.settings) {
          localStorage.setItem('aurea_settings_v1', JSON.stringify(data.settings));
        }
        alert('Copia de seguridad restaurada correctamente. Recargando la aplicación...');
        window.location.reload();
      } catch (err) {
        alert('Error al leer el archivo JSON de respaldo. Verifique que sea válido.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full my-6 border border-stone-200 overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-stone-50/60">
          <div className="flex items-center gap-2">
            <Store className="w-5 h-5 text-amber-700" />
            <h3 className="font-display font-bold text-stone-900 text-base">
              Configuración de la Joyería
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-stone-700 p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {saveSuccess && (
            <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600" />
              <span>Configuración guardada correctamente</span>
            </div>
          )}

          {/* Logo & Store Branding */}
          <div className="flex items-center gap-4 p-3 bg-stone-50 rounded-xl border border-stone-200">
            <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-pink-300 bg-[#45583b] shrink-0 shadow-xs">
              <img
                src={formData.logoUrl || '/assets/aistudio/J_e_w_e_l_s_joyas_6a287bcc.png'}
                alt="Logo Stefy Joyas"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1">
              <span className="font-semibold text-stone-900 text-xs block">Logotipo Oficial</span>
              <p className="text-[11px] text-stone-500 mt-0.5">
                Flamenco rosa distintivo de Stefy Joyas en Acero
              </p>
              <input
                type="text"
                value={formData.logoUrl || ''}
                onChange={e => setFormData({ ...formData, logoUrl: e.target.value })}
                className="mt-1.5 w-full px-2 py-1 border border-stone-300 rounded text-[11px] font-mono outline-none"
                placeholder="/assets/aistudio/J_e_w_e_l_s_joyas_6a287bcc.png"
              />
            </div>
          </div>

          {/* Store Name & Slogan */}
          <div className="space-y-3">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Nombre Comercial de la Joyería:</label>
              <input
                type="text"
                value={formData.storeName}
                onChange={e => setFormData({ ...formData, storeName: e.target.value })}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg outline-none focus:border-amber-600"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">Subtítulo / Especialidad:</label>
              <input
                type="text"
                value={formData.slogan}
                onChange={e => setFormData({ ...formData, slogan: e.target.value })}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg outline-none focus:border-amber-600"
              />
            </div>
          </div>

          {/* Address, Phone, Instagram */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Dirección / Local:</label>
              <input
                type="text"
                value={formData.address}
                onChange={e => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-stone-300 rounded outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Teléfono / WhatsApp Tienda:</label>
              <input
                type="text"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-stone-300 rounded outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Instagram:</label>
              <input
                type="text"
                value={formData.instagram}
                onChange={e => setFormData({ ...formData, instagram: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-stone-300 rounded outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Símbolo Monetario:</label>
              <input
                type="text"
                value={formData.currencySymbol}
                onChange={e => setFormData({ ...formData, currencySymbol: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-stone-300 rounded font-mono text-center outline-none"
              />
            </div>
          </div>

          {/* Ticket Footer / Warranty Message */}
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Texto de Garantía en Comprobantes:</label>
            <textarea
              rows={2}
              value={formData.ticketFooterMessage}
              onChange={e => setFormData({ ...formData, ticketFooterMessage: e.target.value })}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg outline-none"
            />
          </div>

          {/* Data Management Section */}
          <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg space-y-2.5 pt-3">
            <span className="block font-semibold text-stone-800 text-xs">
              Respaldo & Mantenimiento de Datos
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {onManualSyncCatalog && (
                <button
                  type="button"
                  onClick={() => {
                    onManualSyncCatalog();
                    onClose();
                  }}
                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded text-xs font-semibold flex items-center gap-1.5 shadow-xs"
                >
                  <span>☁️ Sincronizar Todo a la Nube (Firebase)</span>
                </button>
              )}

              <button
                type="button"
                onClick={exportSystemBackup}
                className="px-3 py-1.5 bg-white border border-stone-300 text-stone-700 hover:bg-stone-100 rounded text-xs font-medium flex items-center gap-1.5 shadow-2xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar Backup JSON</span>
              </button>

              <label className="px-3 py-1.5 bg-white border border-stone-300 text-stone-700 hover:bg-stone-100 rounded text-xs font-medium flex items-center gap-1.5 shadow-2xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Restaurar Backup</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportJSON}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  if (confirm('¿Restablecer el catálogo y ventas a los datos de demostración iniciales?')) {
                    onResetData();
                    onClose();
                  }
                }}
                className="px-3 py-1.5 text-stone-500 hover:text-stone-800 rounded text-xs flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Restablecer Demo</span>
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-stone-600 hover:text-stone-900"
            >
              Cerrar
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-semibold bg-stone-900 text-amber-100 hover:bg-stone-800 rounded-lg flex items-center gap-1.5 shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>Guardar Configuración</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
