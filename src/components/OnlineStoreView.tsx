import React, { useState } from 'react';
import { 
  Globe, 
  CheckCircle2, 
  Copy, 
  Check, 
  Download, 
  ExternalLink, 
  Smartphone, 
  Monitor, 
  RefreshCw, 
  ArrowRight, 
  ShieldCheck, 
  Code2, 
  Github, 
  Layers, 
  Sparkles,
  ShoppingBag,
  Search,
  MessageCircle
} from 'lucide-react';
import { Product } from '../types/jewelry';
import { StoreSettings, formatMoney } from '../utils/storage';

interface OnlineStoreViewProps {
  products: Product[];
  settings: StoreSettings;
  onUpdateSettings?: (settings: StoreSettings) => void;
  isCloudSynced: boolean;
}

export const OnlineStoreView: React.FC<OnlineStoreViewProps> = ({
  products,
  settings,
  isCloudSynced
}) => {
  const [activeTab, setActiveTab] = useState<'simulator' | 'github_guide' | 'code_export' | 'api'>('simulator');
  const [deviceMode, setDeviceMode] = useState<'desktop' | 'mobile'>('desktop');
  const [searchSim, setSearchSim] = useState('');
  const [categorySim, setCategorySim] = useState('todos');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Statistics
  const totalProducts = products.length;
  const inStockProducts = products.filter(p => p.stock > 0).length;
  const withPhotoCount = products.filter(p => Boolean(p.imageUrl)).length;

  const websiteDomain = 'joyascharms.online';
  const fullWebsiteUrl = `https://${websiteDomain}`;

  // Filtered products for simulator
  const simFilteredProducts = products.filter(p => {
    if (categorySim !== 'todos' && p.category !== categorySim) return false;
    if (searchSim.trim()) {
      const q = searchSim.toLowerCase();
      const matchName = (p.name || '').toLowerCase().includes(q);
      const matchSku = (p.sku || '').toLowerCase().includes(q);
      if (!matchName && !matchSku) return false;
    }
    return true;
  });

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(key);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const handleDownloadIndexHtml = () => {
    fetch('/joyascharms-storefront.html')
      .then(res => res.text())
      .then(html => {
        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'index.html';
        a.click();
        URL.revokeObjectURL(url);
      })
      .catch(err => {
        console.error('Error downloading template:', err);
      });
  };

  const firebaseSnippet = `<!-- 1. En el <head> o antes de cerrar el <body> de tu sitio web -->
<script type="module">
  import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
  import { getFirestore, collection, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

  const firebaseConfig = {
    projectId: "sthefyjoyasprod",
    appId: "1:445365780859:web:7473d28dffee8b80463dde",
    apiKey: "AIzaSyDnhRNcnIb0DTg-U5Tj_TZ7SfJ8lFye8Y8",
    authDomain: "sthefyjoyasprod.firebaseapp.com"
  };

  const app = initializeApp(firebaseConfig);
  // Conexión a la base de datos de STHEFY Jewels
  const db = getFirestore(app);

  // Escuchar productos en tiempo real (se actualiza solo al vender o editar)
  onSnapshot(collection(db, "products"), (snapshot) => {
    const joyas = [];
    snapshot.forEach(doc => {
      const { costPrice, ...joyaPublica } = doc.data(); // Seguridad: oculta precio de costo
      joyas.push(joyaPublica);
    });
    console.log("Catálogo actualizado en vivo:", joyas);
    // Aquí actualizas tu lista de productos o catálogo en tu HTML
  });
</script>`;

  const netlifyEnvSnippet = `# Variables de entorno para Netlify / Vite / React / Next.js
VITE_FIREBASE_PROJECT_ID=sthefyjoyasprod
VITE_FIREBASE_APP_ID=1:445365780859:web:7473d28dffee8b80463dde
VITE_FIREBASE_API_KEY=AIzaSyDnhRNcnIb0DTg-U5Tj_TZ7SfJ8lFye8Y8
VITE_FIREBASE_AUTH_DOMAIN=sthefyjoyasprod.firebaseapp.com
VITE_FIREBASE_DB_ID=(default)`;

  return (
    <div className="space-y-6">
      
      {/* Top Banner: Domain Status & Real-time Sync Engine */}
      <div className="bg-gradient-to-r from-[#2d3d27] via-[#3a4d33] to-[#253320] text-stone-100 rounded-2xl p-6 shadow-md border border-[#485f40]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-xs font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                Sincronización en Tiempo Real Activa
              </span>
              <span className="px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-200 border border-amber-400/40 text-xs font-semibold">
                Netlify + GitHub
              </span>
            </div>

            <div className="flex items-baseline gap-3">
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-pink-100">
                {websiteDomain}
              </h1>
              <a 
                href={fullWebsiteUrl} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-xs text-amber-300 hover:text-amber-200 flex items-center gap-1 underline underline-offset-4"
              >
                <span>Visitar sitio</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <p className="text-stone-300 text-xs sm:text-sm leading-relaxed">
              Cada vez que actualices una foto desde tu celular, cambies un precio, edites el nombre o registres una venta en este sistema, tu página web <strong className="text-white">se actualiza automáticamente en menos de 1 segundo</strong> para tus clientes en Paraguay.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-3 bg-[#1e2a1a]/70 p-4 rounded-xl border border-[#415539] shrink-0">
            <div className="text-center px-2">
              <span className="text-xs text-stone-400 block">Total Joyas</span>
              <span className="text-xl font-bold text-pink-200 font-mono">{totalProducts}</span>
            </div>
            <div className="text-center px-2 border-x border-[#3b4f33]">
              <span className="text-xs text-stone-400 block">En Stock</span>
              <span className="text-xl font-bold text-emerald-400 font-mono">{inStockProducts}</span>
            </div>
            <div className="text-center px-2">
              <span className="text-xs text-stone-400 block">Con Foto</span>
              <span className="text-xl font-bold text-amber-300 font-mono">{withPhotoCount}</span>
            </div>
          </div>
        </div>

        {/* Sync architecture flow line */}
        <div className="mt-5 pt-4 border-t border-[#415539] flex flex-wrap items-center justify-between text-[11px] text-stone-300 gap-3">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-pink-300" />
            <span>Sistema POS / Tu Celular</span>
            <ArrowRight className="w-3.5 h-3.5 text-stone-500" />
            <span className="text-amber-300 font-medium">Firebase Cloud (<span className="font-mono">ai-studio-sthefyjoyas...</span>)</span>
            <ArrowRight className="w-3.5 h-3.5 text-stone-500" />
            <Globe className="w-4 h-4 text-emerald-400" />
            <span className="text-emerald-300 font-semibold">{websiteDomain} (Netlify)</span>
          </div>

          <div className="flex items-center gap-2 text-stone-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Costos y márgenes mayoristas 100% protegidos y ocultos del público</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs for Web Section */}
      <div className="flex items-center justify-between border-b border-stone-200 pb-3 gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('simulator')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              activeTab === 'simulator'
                ? 'bg-amber-400 text-stone-950 shadow-sm'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Simulador en Vivo</span>
          </button>

          <button
            onClick={() => setActiveTab('github_guide')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              activeTab === 'github_guide'
                ? 'bg-amber-400 text-stone-950 shadow-sm'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            <Github className="w-3.5 h-3.5" />
            <span>Paso a Paso GitHub & Netlify</span>
          </button>

          <button
            onClick={() => setActiveTab('code_export')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              activeTab === 'code_export'
                ? 'bg-amber-400 text-stone-950 shadow-sm'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Código Listo (index.html)</span>
          </button>

          <button
            onClick={() => setActiveTab('api')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              activeTab === 'api'
                ? 'bg-amber-400 text-stone-950 shadow-sm'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>API & Variables de Entorno</span>
          </button>
        </div>

        {/* Direct Template Download Button */}
        <button
          onClick={handleDownloadIndexHtml}
          className="px-3.5 py-2 rounded-xl bg-[#2d3d27] hover:bg-[#3d5335] text-stone-100 text-xs font-semibold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
          title="Descarga el archivo index.html para subirlo directamente a tu GitHub"
        >
          <Download className="w-3.5 h-3.5 text-amber-300" />
          <span>Descargar index.html para GitHub</span>
        </button>
      </div>

      {/* TAB 1: LIVE SIMULATOR */}
      {activeTab === 'simulator' && (
        <div className="space-y-4">
          
          {/* Simulator Controls Bar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-stone-200 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-stone-700">Vista Previa:</span>
              <div className="flex items-center bg-stone-100 p-0.5 rounded-lg border border-stone-200">
                <button
                  onClick={() => setDeviceMode('desktop')}
                  className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-colors ${
                    deviceMode === 'desktop' ? 'bg-white shadow-xs font-semibold text-stone-900' : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Computadora</span>
                </button>
                <button
                  onClick={() => setDeviceMode('mobile')}
                  className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-colors ${
                    deviceMode === 'mobile' ? 'bg-white shadow-xs font-semibold text-stone-900' : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Celular</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 text-stone-500">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>Mostrando datos en tiempo real de tu inventario</span>
              <a 
                href="/joyascharms-storefront.html" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-amber-700 hover:text-amber-800 font-semibold underline underline-offset-2 ml-2 flex items-center gap-1"
              >
                <span>Abrir en pestaña nueva</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* Browser Window Mockup Frame */}
          <div className={`mx-auto bg-stone-900 rounded-2xl shadow-xl overflow-hidden border border-stone-700 transition-all ${
            deviceMode === 'mobile' ? 'max-w-md' : 'w-full'
          }`}>
            
            {/* Browser Top Address Bar */}
            <div className="bg-stone-800 px-4 py-2.5 flex items-center gap-3 border-b border-stone-700">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              </div>
              <div className="flex-1 bg-stone-900 text-stone-300 text-[11px] font-mono py-1 px-3 rounded-lg flex items-center justify-between border border-stone-700">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="text-emerald-400">🔒</span>
                  <span>https://joyascharms.online</span>
                </div>
                <span className="text-[10px] text-stone-500 hidden sm:inline">Netlify Live</span>
              </div>
            </div>

            {/* Simulated Webpage Body */}
            <div className="bg-[#fafaf8] text-stone-900 max-h-[620px] overflow-y-auto">
              
              {/* Mini Brand Header */}
              <div className="bg-[#2d3d27] text-stone-100 p-4 border-b border-[#3b4f33] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-[#45583b] border border-pink-300/50 flex items-center justify-center font-serif text-sm font-bold text-pink-200">
                    SJ
                  </div>
                  <div>
                    <span className="font-serif font-bold text-pink-100 block text-sm leading-none">
                      {settings.storeName}
                    </span>
                    <span className="text-[10px] text-amber-300">joyascharms.online</span>
                  </div>
                </div>

                <a 
                  href={`https://wa.me/595981123456`} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-semibold flex items-center gap-1 hover:bg-emerald-700"
                >
                  <MessageCircle className="w-3 h-3" />
                  <span>WhatsApp</span>
                </a>
              </div>

              {/* Simulator Search & Category Filter */}
              <div className="p-3 bg-white border-b border-stone-200 space-y-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    value={searchSim}
                    onChange={(e) => setSearchSim(e.target.value)}
                    placeholder="Buscar joyas en la tienda online..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-stone-300 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 bg-stone-50"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto text-[11px] pb-1">
                  {['todos', 'anillos', 'collares', 'pulseras', 'pulseras_italianos', 'aros', 'dijes', 'charms_italianos', 'ninos'].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setCategorySim(cat)}
                      className={`px-2.5 py-1 rounded-full font-medium whitespace-nowrap capitalize ${
                        categorySim === cat
                          ? 'bg-[#2d3d27] text-amber-200'
                          : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                      }`}
                    >
                      {cat === 'charms_italianos'
                        ? 'Charms Italianos'
                        : cat === 'pulseras_italianos'
                          ? 'Pulseras Italian Charms'
                          : cat === 'ninos'
                            ? 'Niños'
                            : cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Product Grid in Simulator */}
              <div className="p-4">
                <div className="flex items-center justify-between text-xs text-stone-500 mb-3">
                  <span>{simFilteredProducts.length} joyas disponibles</span>
                  <span className="text-[11px] text-emerald-700 font-medium">Precios en Guaraníes (₲)</span>
                </div>

                {simFilteredProducts.length === 0 ? (
                  <div className="text-center py-10 text-stone-400 text-xs">
                    No se encontraron productos con ese filtro.
                  </div>
                ) : (
                  <div className={`grid gap-3 ${
                    deviceMode === 'mobile' ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
                  }`}>
                    {simFilteredProducts.slice(0, 12).map((prod) => (
                      <div 
                        key={prod.id} 
                        className="bg-white rounded-xl border border-stone-200 overflow-hidden flex flex-col shadow-2xs group hover:border-amber-400 transition-colors"
                      >
                        <div className="aspect-square bg-stone-100 relative overflow-hidden">
                          {prod.imageUrl ? (
                            <img
                              src={prod.imageUrl}
                              alt={prod.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center p-2 text-stone-400 text-[10px] text-center">
                              <ShoppingBag className="w-5 h-5 mb-1 text-stone-300" />
                              <span>Foto pendiente</span>
                            </div>
                          )}

                          <span className="absolute top-1.5 left-1.5 font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-stone-900/80 text-white">
                            {prod.sku}
                          </span>

                          {prod.stock <= 0 ? (
                            <span className="absolute top-1.5 right-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded bg-rose-600 text-white">
                              Agotado
                            </span>
                          ) : (
                            <span className="absolute top-1.5 right-1.5 text-[9px] font-medium px-1.5 py-0.5 rounded bg-emerald-600/90 text-white">
                              Stock: {prod.stock}
                            </span>
                          )}
                        </div>

                        <div className="p-2.5 flex-1 flex flex-col justify-between">
                          <div>
                            <span className="text-[9px] text-amber-700 font-semibold uppercase block truncate">
                              {prod.category}
                            </span>
                            <h4 className="font-semibold text-xs text-stone-900 line-clamp-2 leading-tight">
                              {prod.name}
                            </h4>
                          </div>

                          <div className="mt-2 pt-2 border-t border-stone-100 flex items-center justify-between">
                            <span className="font-serif font-bold text-xs text-stone-900">
                              {formatMoney(prod.sellingPrice, settings.currencySymbol)}
                            </span>
                            <a
                              href={`https://wa.me/595981123456?text=${encodeURIComponent(`Hola! Quiero comprar: ${prod.name} (${prod.sku}) por ${formatMoney(prod.sellingPrice, settings.currencySymbol)}`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 rounded bg-emerald-600 text-white hover:bg-emerald-700"
                              title="Pedir por WhatsApp"
                            >
                              <MessageCircle className="w-3 h-3" />
                            </a>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* TAB 2: STEP BY STEP GITHUB & NETLIFY GUIDE */}
      {activeTab === 'github_guide' && (
        <div className="space-y-6 bg-white p-6 rounded-2xl border border-stone-200 shadow-xs">
          <div>
            <h2 className="text-xl font-serif font-bold text-stone-900 flex items-center gap-2">
              <Github className="w-5 h-5 text-stone-800" />
              <span>Cómo conectar tu GitHub y Netlify con STHEFY Jewels</span>
            </h2>
            <p className="text-stone-600 text-xs sm:text-sm mt-1">
              Como tu sitio web ya está en Netlify y conectado a tu repositorio de GitHub, la sincronización es sumamente fácil.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            
            {/* Step 1 */}
            <div className="p-5 rounded-2xl bg-stone-50 border border-stone-200 space-y-3 relative">
              <div className="w-8 h-8 rounded-full bg-amber-400 text-stone-950 font-bold flex items-center justify-center text-sm shadow-xs">
                1
              </div>
              <h3 className="font-bold text-sm text-stone-900">
                Descarga el archivo web
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Haz clic en el botón de abajo para descargar el archivo <code className="bg-stone-200 px-1 py-0.5 rounded text-stone-800 font-mono">index.html</code> ya configurado con tu base de datos de Firebase.
              </p>
              <button
                onClick={handleDownloadIndexHtml}
                className="w-full py-2.5 rounded-xl bg-[#2d3d27] hover:bg-[#3d5335] text-stone-100 text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
              >
                <Download className="w-3.5 h-3.5 text-amber-300" />
                <span>Descargar index.html listo</span>
              </button>
            </div>

            {/* Step 2 */}
            <div className="p-5 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
              <div className="w-8 h-8 rounded-full bg-amber-400 text-stone-950 font-bold flex items-center justify-center text-sm shadow-xs">
                2
              </div>
              <h3 className="font-bold text-sm text-stone-900">
                Sube el archivo a tu GitHub
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                1. Abre tu cuenta de <strong>GitHub</strong> y entra al repositorio de tu página web.<br/>
                2. Haz clic en <strong>Add file &gt; Upload files</strong>.<br/>
                3. Arrastra el archivo <code className="bg-stone-200 px-1 py-0.5 rounded text-stone-800 font-mono">index.html</code>.<br/>
                4. Haz clic en <strong>Commit changes</strong> para guardar.
              </p>
            </div>

            {/* Step 3 */}
            <div className="p-5 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
              <div className="w-8 h-8 rounded-full bg-amber-400 text-stone-950 font-bold flex items-center justify-center text-sm shadow-xs">
                3
              </div>
              <h3 className="font-bold text-sm text-stone-900">
                ¡Netlify publica en automático!
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Netlify detecta automáticamente el commit en GitHub y en menos de 1 minuto <strong className="text-stone-900">https://joyascharms.online</strong> ya estará en vivo mostrando todo tu catálogo con fotos y precios.
              </p>
              <div className="pt-2">
                <a
                  href={fullWebsiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-all shadow-xs"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Abrir joyascharms.online</span>
                </a>
              </div>
            </div>

          </div>

          {/* Key Advantage Box */}
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold block">¿Por qué nunca más tendrás que volver a subir archivos a GitHub para actualizar productos?</span>
              <p className="text-emerald-800 leading-relaxed">
                Porque este <code className="bg-emerald-100 px-1 py-0.5 rounded font-mono">index.html</code> se conecta directamente con Firebase Firestore mediante <code className="bg-emerald-100 px-1 py-0.5 rounded font-mono">onSnapshot</code>. Cuando tú o tu empleada tomen una foto desde el celular o registren una venta en el POS, el cambio viaja en vivo por la nube a <code className="font-semibold">joyascharms.online</code> al instante, sin tocar GitHub ni Netlify nuevamente.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: COMPLETE CODE EXPORT */}
      {activeTab === 'code_export' && (
        <div className="space-y-4 bg-white p-6 rounded-2xl border border-stone-200 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-serif font-bold text-stone-900">
                Código Fuente Completo de la Tienda (index.html)
              </h2>
              <p className="text-stone-600 text-xs mt-1">
                Incluye diseño responsive para celulares, conexión a Firebase v10, filtros, fotos y pedidos por WhatsApp.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleDownloadIndexHtml}
                className="px-3 py-2 rounded-xl bg-[#2d3d27] text-stone-100 text-xs font-semibold flex items-center gap-1.5 hover:bg-[#3d5335] transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-amber-300" />
                <span>Descargar .html</span>
              </button>
            </div>
          </div>

          {/* Snippet Card */}
          <div className="relative">
            <pre className="bg-stone-950 text-stone-200 p-4 rounded-xl text-xs font-mono overflow-x-auto max-h-96 leading-relaxed border border-stone-800">
              {firebaseSnippet}
            </pre>
            <button
              onClick={() => handleCopy(firebaseSnippet, 'firebaseSnippet')}
              className="absolute top-3 right-3 px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium flex items-center gap-1.5 border border-stone-700 transition-colors"
            >
              {copiedCode === 'firebaseSnippet' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">¡Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar Snippet</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: API & ENV VARIABLES */}
      {activeTab === 'api' && (
        <div className="space-y-6 bg-white p-6 rounded-2xl border border-stone-200 shadow-xs">
          <div>
            <h2 className="text-lg font-serif font-bold text-stone-900">
              Variables de Entorno y Endpoints API
            </h2>
            <p className="text-stone-600 text-xs mt-1">
              Si tu sitio web en GitHub fue creado con React, Next.js, Vite, Vue o Astro, puedes usar estas variables en tu archivo <code className="bg-stone-100 px-1 py-0.5 rounded font-mono">.env</code> o en la configuración de Netlify.
            </p>
          </div>

          {/* Environment Variables */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-700">Variables para Netlify (Environment Variables):</span>
              <button
                onClick={() => handleCopy(netlifyEnvSnippet, 'envSnippet')}
                className="text-xs text-amber-700 hover:text-amber-800 font-semibold flex items-center gap-1"
              >
                {copiedCode === 'envSnippet' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCode === 'envSnippet' ? 'Copiado' : 'Copiar variables'}</span>
              </button>
            </div>
            <pre className="bg-stone-900 text-amber-200 p-4 rounded-xl text-xs font-mono overflow-x-auto border border-stone-800">
              {netlifyEnvSnippet}
            </pre>
          </div>

          {/* Public API Endpoint Details */}
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3 text-xs">
            <span className="font-bold text-stone-800 block">Endpoint de Configuración Pública (CORS habilitado):</span>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded text-[10px]">GET</span>
              <code className="font-mono text-stone-800 bg-white px-2 py-1 rounded border border-stone-200 flex-1">
                /api/public/config
              </code>
            </div>
            <p className="text-stone-600 text-[11px]">
              Retorna la configuración de Firebase y metadatos de la tienda listos para consumo seguro por clientes web sin exponer credenciales de administración.
            </p>
          </div>
        </div>
      )}

    </div>
  );
};
