import React from 'react';
import { Sparkles, ShoppingBag, AlertTriangle, BarChart3, RotateCcw, Package, Settings, Globe } from 'lucide-react';
import { StoreSettings } from '../utils/storage';

import { UserRole } from '../types/jewelry';

export type ActiveTab = 'inventory' | 'pos' | 'returns' | 'alerts' | 'reports' | 'online_store';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  lowStockCount: number;
  settings: StoreSettings;
  onOpenSettings: () => void;
  userRole: UserRole;
  onToggleRole: () => void;
  onOpenAiAssistant?: () => void;
  isCloudSynced?: boolean;
  isCloudSyncing?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  lowStockCount,
  settings,
  onOpenSettings,
  userRole,
  onToggleRole,
  onOpenAiAssistant,
  isCloudSynced = true,
  isCloudSyncing = false
}) => {
  return (
    <header className="sticky top-0 z-40 bg-[#2d3d27] text-stone-100 border-b border-[#3b4f33] shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-8 h-18">
          
          {/* Zone 1: Brand Wordmark with Official Flamingo Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <button 
              onClick={() => setActiveTab('inventory')}
              className="text-left group flex items-center gap-3 focus:outline-none"
            >
              <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-pink-300/60 shadow-sm bg-[#45583b] shrink-0">
                <img
                  src={settings.logoUrl || '/assets/aistudio/J_e_w_e_l_s_joyas_6a287bcc.png'}
                  alt="Stefy Joyas en Acero"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              </div>
              <div className="flex flex-col">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-xl sm:text-2xl font-bold tracking-wide text-pink-200">
                    {settings.storeName.split(' ')[0] || 'Sthefy'}
                  </span>
                  <span className="font-display text-xs tracking-wider uppercase text-amber-300 font-semibold">
                    Joyas en Acero
                  </span>
                </div>
                <span className="text-[10px] text-stone-300/80 font-sans tracking-wide">
                  Control de Stock & POS
                </span>
              </div>
            </button>
          </div>

          {/* Zone 2: 4-5 Navigation links (Single-line, whitespace-nowrap, anti-pill text links) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            <button
              onClick={() => setActiveTab('inventory')}
              className={`flex items-center gap-2 py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'inventory'
                  ? 'border-amber-400 text-amber-200 font-semibold'
                  : 'border-transparent text-stone-300 hover:text-white'
              }`}
            >
              <Package className="w-4 h-4 text-stone-400" />
              <span>Inventario & Stock</span>
            </button>

            <button
              onClick={() => setActiveTab('pos')}
              className={`flex items-center gap-2 py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'pos'
                  ? 'border-amber-400 text-amber-200 font-semibold'
                  : 'border-transparent text-stone-300 hover:text-white'
              }`}
            >
              <ShoppingBag className="w-4 h-4 text-stone-400" />
              <span>Registrar Venta (POS)</span>
            </button>

            <button
              onClick={() => setActiveTab('returns')}
              className={`flex items-center gap-2 py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'returns'
                  ? 'border-amber-400 text-amber-200 font-semibold'
                  : 'border-transparent text-stone-300 hover:text-white'
              }`}
            >
              <RotateCcw className="w-4 h-4 text-stone-400" />
              <span>Devoluciones & Cambios</span>
            </button>

            <button
              onClick={() => setActiveTab('alerts')}
              className={`flex items-center gap-2 py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 relative ${
                activeTab === 'alerts'
                  ? 'border-amber-400 text-amber-200 font-semibold'
                  : 'border-transparent text-stone-300 hover:text-white'
              }`}
            >
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>Alertas de Stock</span>
              {lowStockCount > 0 && (
                <span className="ml-1 text-[11px] font-mono font-bold bg-amber-500 text-stone-950 px-1.5 py-0.2 rounded">
                  {lowStockCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('reports')}
              className={`flex items-center gap-2 py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'reports'
                  ? 'border-amber-400 text-amber-200 font-semibold'
                  : 'border-transparent text-stone-300 hover:text-white'
              }`}
            >
              <BarChart3 className="w-4 h-4 text-stone-400" />
              <span>Reportes Mensuales</span>
            </button>

            <button
              onClick={() => setActiveTab('online_store')}
              className={`flex items-center gap-2 py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'online_store'
                  ? 'border-amber-400 text-amber-200 font-semibold'
                  : 'border-transparent text-stone-300 hover:text-white'
              }`}
              title="Sincronización en vivo con joyascharms.online (Netlify)"
            >
              <Globe className="w-4 h-4 text-emerald-400" />
              <div className="flex items-center gap-1.5">
                <span>Tienda Web</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  En vivo
                </span>
              </div>
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action (POS quick button & role switcher & settings) */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Cloud Sync Status Indicator */}
            <div 
              title={isCloudSyncing ? "Sincronizando con Firebase..." : "Base de Datos en Tiempo Real Conectada (Firebase)"}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-[#1e2a1a] border border-[#3b4f33] text-stone-300"
            >
              {isCloudSyncing ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-spin" />
                  <span className="text-amber-300">Sincronizando...</span>
                </>
              ) : isCloudSynced ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-emerald-300">Nube Activa</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-stone-500" />
                  <span>Local</span>
                </>
              )}
            </div>

            {/* Role Switcher Pill */}
            <button
              onClick={onToggleRole}
              title={userRole === 'admin' ? "Modo Dueña activo. Clic para ocultar costos y activar Modo Empleado" : "Modo Empleado activo (costos ocultos). Clic para ingresar PIN de Dueña"}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-2xs border ${
                userRole === 'admin'
                  ? 'bg-amber-400/20 border-amber-400/50 text-amber-200 hover:bg-amber-400/30'
                  : 'bg-emerald-950/80 border-emerald-500/40 text-emerald-200 hover:bg-emerald-900/80'
              }`}
            >
              <span>{userRole === 'admin' ? '👑 Dueña' : '👤 Empleado'}</span>
              <span className="text-[10px] opacity-75 hidden lg:inline">
                ({userRole === 'admin' ? 'Costos ON' : 'Costos OFF'})
              </span>
            </button>

            {/* AI Assistant Button */}
            <button
              onClick={onOpenAiAssistant}
              title="Asistente Virtual Joyera con Búsqueda en Google (Gemini 3.8 Flash)"
              className="px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 text-stone-950 hover:brightness-105 shadow-sm border border-amber-300 active:scale-95 shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 fill-stone-950 text-stone-950 animate-pulse" />
              <span className="hidden sm:inline">Asistente IA</span>
              <span className="sm:hidden">IA</span>
            </button>

            {userRole === 'admin' && (
              <button
                onClick={onOpenSettings}
                title="Configuración del Negocio"
                className="p-2 text-stone-300 hover:text-white hover:bg-[#3b4f33] rounded-lg transition-colors"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}

            {activeTab !== 'pos' ? (
              <button
                onClick={() => setActiveTab('pos')}
                className="px-3.5 py-2 text-xs font-semibold tracking-wide uppercase bg-amber-400 text-stone-950 hover:bg-amber-300 rounded-lg transition-colors shadow-sm flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Nueva Venta</span>
              </button>
            ) : (
              <button
                onClick={() => setActiveTab('inventory')}
                className="px-3.5 py-2 text-xs font-semibold tracking-wide uppercase bg-stone-800 text-stone-200 hover:bg-stone-700 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Package className="w-3.5 h-3.5" />
                <span>Ver Stock</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Navigation bar */}
        <div className="md:hidden flex items-center justify-between border-t border-stone-800 py-2.5 overflow-x-auto gap-2 text-xs">
          <button
            onClick={() => setActiveTab('inventory')}
            className={`px-2.5 py-1.5 rounded-md whitespace-nowrap ${
              activeTab === 'inventory' ? 'bg-amber-400/20 text-amber-300 font-medium' : 'text-stone-400'
            }`}
          >
            Inventario
          </button>
          <button
            onClick={() => setActiveTab('pos')}
            className={`px-2.5 py-1.5 rounded-md whitespace-nowrap ${
              activeTab === 'pos' ? 'bg-amber-400/20 text-amber-300 font-medium' : 'text-stone-400'
            }`}
          >
            Vender (POS)
          </button>
          <button
            onClick={() => setActiveTab('returns')}
            className={`px-2.5 py-1.5 rounded-md whitespace-nowrap ${
              activeTab === 'returns' ? 'bg-amber-400/20 text-amber-300 font-medium' : 'text-stone-400'
            }`}
          >
            Devoluciones
          </button>
          <button
            onClick={() => setActiveTab('alerts')}
            className={`px-2.5 py-1.5 rounded-md whitespace-nowrap flex items-center gap-1 ${
              activeTab === 'alerts' ? 'bg-amber-400/20 text-amber-300 font-medium' : 'text-stone-400'
            }`}
          >
            <span>Alertas</span>
            {lowStockCount > 0 && (
              <span className="text-[10px] bg-amber-500 text-stone-950 font-bold px-1 rounded">
                {lowStockCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`px-2.5 py-1.5 rounded-md whitespace-nowrap ${
              activeTab === 'reports' ? 'bg-amber-400/20 text-amber-300 font-medium' : 'text-stone-400'
            }`}
          >
            Reportes
          </button>
          <button
            onClick={() => setActiveTab('online_store')}
            className={`px-2.5 py-1.5 rounded-md whitespace-nowrap flex items-center gap-1 ${
              activeTab === 'online_store' ? 'bg-emerald-500/20 text-emerald-300 font-medium' : 'text-stone-400'
            }`}
          >
            <Globe className="w-3 h-3 text-emerald-400" />
            <span>Tienda Web</span>
          </button>
          <button
            onClick={onOpenAiAssistant}
            className="px-2.5 py-1.5 rounded-md whitespace-nowrap flex items-center gap-1 bg-amber-400/25 text-amber-200 font-semibold border border-amber-400/40"
          >
            <Sparkles className="w-3 h-3 fill-amber-300 text-amber-300" />
            <span>Asistente IA</span>
          </button>
        </div>
      </div>
    </header>
  );
};
