import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  X,
  Send,
  Globe,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  Bot,
  User,
  RotateCcw,
  Package,
  TrendingUp,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';
import { Product, Sale } from '../types/jewelry';
import {
  ChatMessage,
  sendChatMessage,
  buildStoreInventoryContext,
} from '../utils/geminiChatService';

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  sales: Sale[];
}

const QUICK_PROMPTS = [
  {
    icon: TrendingUp,
    label: 'Tendencias 2026 (Google Search)',
    prompt:
      '¿Cuáles son las últimas tendencias de joyería en acero quirúrgico 316L y PVD dorado para este año? Busca en la web las joyas más buscadas.',
    enableSearch: true,
  },
  {
    icon: ShieldCheck,
    label: 'Ventajas del Acero 316L',
    prompt:
      '¿Cuáles son las principales ventajas del acero quirúrgico 316L y por qué no produce alergias ni mancha la piel verde como otros metales?',
    enableSearch: false,
  },
  {
    icon: Package,
    label: 'Analizar mi Inventario y Ventas',
    prompt:
      'Por favor analiza el inventario actual de mi tienda y dame 3 recomendaciones comerciales prácticas para aumentar mis ventas y reponer stock.',
    enableSearch: false,
  },
  {
    icon: Sparkles,
    label: 'Argumento de Venta PVD Dorado',
    prompt:
      '¿Cómo le explico a una clienta indecisa qué es el baño PVD Dorado y por qué vale la pena pagar más que por la bisutería tradicional?',
    enableSearch: false,
  },
  {
    icon: HelpCircle,
    label: 'Instrucciones de Cuidado',
    prompt:
      'Escribe una guía rápida y elegante de recomendaciones de cuidado para entregarle a los clientes de STHEFY Jewels.',
    enableSearch: false,
  },
];

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  onClose,
  products,
  sales,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem('sthefy_ai_chat_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [inputPrompt, setInputPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [enableSearch, setEnableSearch] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem('sthefy_ai_chat_history', JSON.stringify(messages));
    } catch {
      // storage quota or private browsing
    }
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        textareaRef.current?.focus();
      }, 150);
    }
  }, [isOpen, messages]);

  if (!isOpen) return null;

  const handleSendMessage = async (textToSend?: string, forceSearch?: boolean) => {
    const text = (textToSend || inputPrompt).trim();
    if (!text || isLoading) return;

    const useSearch = forceSearch !== undefined ? forceSearch : enableSearch;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInputPrompt('');
    setIsLoading(true);

    try {
      const inventoryContext = buildStoreInventoryContext(products, sales);
      const result = await sendChatMessage(text, messages, inventoryContext, useSearch);

      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: result.text,
        sources: result.sources,
        searchQueries: result.searchQueries,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages([...newMessages, assistantMessage]);
    } catch (err: any) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: `⚠️ ${err.message || 'Error al comunicarse con Gemini.'}`,
        isError: true,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages([...newMessages, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleClearHistory = () => {
    if (confirm('¿Deseas reiniciar la conversación con la Asistente IA?')) {
      setMessages([]);
      localStorage.removeItem('sthefy_ai_chat_history');
    }
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Simple Markdown renderer for clean styling
  const renderFormattedText = (content: string) => {
    const lines = content.split('\n');
    return lines.map((line, idx) => {
      // Headers
      if (line.startsWith('### ')) {
        return (
          <h4 key={idx} className="font-bold text-amber-200 text-sm mt-3 mb-1">
            {line.replace('### ', '')}
          </h4>
        );
      }
      if (line.startsWith('## ')) {
        return (
          <h3 key={idx} className="font-bold text-amber-300 text-base mt-4 mb-2">
            {line.replace('## ', '')}
          </h3>
        );
      }
      if (line.startsWith('# ')) {
        return (
          <h2 key={idx} className="font-bold text-amber-400 text-lg mt-4 mb-2">
            {line.replace('# ', '')}
          </h2>
        );
      }

      // Bullet points
      if (line.startsWith('- ') || line.startsWith('* ')) {
        const itemText = line.replace(/^[-*]\s+/, '');
        return (
          <li key={idx} className="ml-4 list-disc text-stone-200 text-xs sm:text-sm my-0.5 leading-relaxed">
            <span dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(itemText) }} />
          </li>
        );
      }

      // Numbered items
      if (/^\d+\.\s/.test(line)) {
        return (
          <div key={idx} className="ml-2 font-medium text-stone-200 text-xs sm:text-sm my-1 leading-relaxed">
            <span dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(line) }} />
          </div>
        );
      }

      // Empty line
      if (!line.trim()) {
        return <div key={idx} className="h-2" />;
      }

      // Standard paragraph
      return (
        <p key={idx} className="text-stone-200 text-xs sm:text-sm my-1 leading-relaxed">
          <span dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(line) }} />
        </p>
      );
    });
  };

  const formatInlineMarkdown = (text: string) => {
    // Bold
    let formatted = text.replace(/\*\*(.*?)\*\*/g, '<strong class="text-amber-200 font-semibold">$1</strong>');
    // Italic
    formatted = formatted.replace(/\*(.*?)\*/g, '<em class="italic text-stone-300">$1</em>');
    // Currency highlight for ₲
    formatted = formatted.replace(/(₲\s?[\d.,]+)/g, '<span class="text-emerald-300 font-mono font-semibold">$1</span>');
    return formatted;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="flex flex-col w-full max-w-4xl h-[92vh] max-h-[850px] bg-[#1a2318] border border-[#3b4f33] rounded-2xl shadow-2xl overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 bg-[#243320] border-b border-[#3b4f33]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-stone-950 shadow-md">
              <Sparkles className="w-5 h-5 fill-stone-950" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-lg font-bold text-amber-200 tracking-wide">
                  STHEFY Jewels AI
                </h3>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40">
                  Gemini 3.8 Flash
                </span>
              </div>
              <p className="text-xs text-stone-400 hidden sm:block">
                Asistente Virtual & Experta en Joyería 316L, PVD Dorado y Gestión
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Google Search Grounding Toggle */}
            <button
              onClick={() => setEnableSearch(!enableSearch)}
              title={
                enableSearch
                  ? 'Búsqueda en Google activa: recupera tendencias de moda y fuentes de la web en tiempo real'
                  : 'Búsqueda en Google desactivada: usa solo conocimiento interno de la tienda'
              }
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                enableSearch
                  ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300 shadow-xs'
                  : 'bg-stone-800/80 border-stone-700 text-stone-400'
              }`}
            >
              <Globe className={`w-3.5 h-3.5 ${enableSearch ? 'text-emerald-400' : 'text-stone-400'}`} />
              <span className="hidden md:inline">Google Search</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  enableSearch ? 'bg-emerald-400 animate-pulse' : 'bg-stone-500'
                }`}
              />
            </button>

            {messages.length > 0 && (
              <button
                onClick={handleClearHistory}
                title="Limpiar conversación"
                className="p-2 text-stone-400 hover:text-rose-300 hover:bg-rose-950/40 rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={onClose}
              title="Cerrar asistente"
              className="p-2 text-stone-400 hover:text-white hover:bg-[#3b4f33] rounded-lg transition-colors ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Store Context Strip */}
        <div className="px-4 sm:px-6 py-2 bg-[#172015] border-b border-[#2b3a26] flex items-center justify-between text-xs text-stone-300">
          <div className="flex items-center gap-2">
            <Package className="w-3.5 h-3.5 text-amber-400" />
            <span>
              Catálogo conectado: <strong className="text-amber-200">{products.length} productos</strong> ({products.reduce((acc, p) => acc + (p.stock || 0), 0)} unids en stock)
            </span>
          </div>
          <span className="hidden sm:inline text-stone-400 text-[11px]">
            Moneda oficial: <strong className="text-stone-200">Guaraníes (₲)</strong> • Asunción, PY
          </span>
        </div>

        {/* Chat Thread */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-[340px] text-center max-w-lg mx-auto py-6">
              <div className="w-16 h-16 rounded-2xl bg-amber-400/10 border border-amber-400/30 flex items-center justify-center text-amber-300 mb-4 shadow-inner">
                <Sparkles className="w-8 h-8" />
              </div>
              <h4 className="font-serif text-lg sm:text-xl font-bold text-amber-200 mb-1">
                ¿En qué puedo ayudarte hoy en STHEFY Jewels?
              </h4>
              <p className="text-xs sm:text-sm text-stone-300 mb-6 leading-relaxed">
                Pregúntame sobre propiedades del Acero 316L, cuidado de piezas, tendencias 2026 en Google o pide un análisis de tu stock actual.
              </p>

              {/* Quick suggestions */}
              <div className="w-full flex flex-col gap-2 text-left">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300/80 mb-1">
                  Preguntas rápidas sugeridas:
                </span>
                {QUICK_PROMPTS.map((qp, i) => {
                  const Icon = qp.icon;
                  return (
                    <button
                      key={i}
                      onClick={() => handleSendMessage(qp.prompt, qp.enableSearch)}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-[#243320]/60 hover:bg-[#2e4029] border border-[#3b4f33] text-stone-200 text-xs sm:text-sm transition-all text-left hover:border-amber-400/40 group shadow-2xs"
                    >
                      <div className="w-7 h-7 rounded-lg bg-amber-400/15 flex items-center justify-center text-amber-300 shrink-0 group-hover:bg-amber-400/30">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="flex-1">{qp.label}</span>
                      <Send className="w-3.5 h-3.5 text-stone-500 group-hover:text-amber-300 transition-colors" />
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-stone-950 shrink-0 mt-0.5 shadow-sm">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] sm:max-w-[80%] rounded-2xl px-4 py-3 shadow-md ${
                      isUser
                        ? 'bg-amber-500/20 text-stone-100 border border-amber-400/40 rounded-tr-xs'
                        : msg.isError
                        ? 'bg-rose-950/60 text-rose-200 border border-rose-800 rounded-tl-xs'
                        : 'bg-[#243320] text-stone-100 border border-[#3b4f33] rounded-tl-xs'
                    }`}
                  >
                    {/* Header of message */}
                    <div className="flex items-center justify-between gap-2 mb-1.5 text-[10px] text-stone-400">
                      <span className="font-semibold text-amber-300/80">
                        {isUser ? 'Tú' : 'STHEFY Jewels AI'}
                      </span>
                      <span>{msg.timestamp}</span>
                    </div>

                    {/* Content */}
                    <div className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">
                      {isUser ? msg.text : renderFormattedText(msg.text)}
                    </div>

                    {/* Google Search Queries indicator */}
                    {!isUser && msg.searchQueries && msg.searchQueries.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-[#3b4f33]/60 flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="text-stone-400 flex items-center gap-1">
                          <Globe className="w-3 h-3 text-emerald-400" />
                          Consultas web realizadas:
                        </span>
                        {msg.searchQueries.map((q, idx) => (
                          <span
                            key={idx}
                            className="bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 px-2 py-0.5 rounded-md font-mono text-[10px]"
                          >
                            "{q}"
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Google Search Grounding Sources */}
                    {!isUser && msg.sources && msg.sources.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-[#3b4f33] bg-[#1a2318]/60 -mx-2 -mb-1 px-3 py-2 rounded-xl">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300 mb-1.5">
                          <Globe className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Fuentes verificadas con Google Search:</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.sources.map((source, idx) => {
                            let domain = '';
                            try {
                              domain = new URL(source.uri).hostname.replace('www.', '');
                            } catch {
                              domain = 'web';
                            }
                            return (
                              <a
                                key={idx}
                                href={source.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={source.title}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-stone-900/80 hover:bg-emerald-950 border border-[#3b4f33] hover:border-emerald-400/50 text-[11px] text-stone-300 hover:text-emerald-200 transition-all max-w-[280px] truncate"
                              >
                                <span className="font-mono text-[10px] text-emerald-400">{domain}:</span>
                                <span className="truncate">{source.title || domain}</span>
                                <ExternalLink className="w-2.5 h-2.5 shrink-0 opacity-70" />
                              </a>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Bottom message actions */}
                    {!isUser && !msg.isError && (
                      <div className="mt-2.5 pt-1.5 flex justify-end">
                        <button
                          onClick={() => handleCopyText(msg.id, msg.text)}
                          className="flex items-center gap-1 text-[11px] text-stone-400 hover:text-amber-200 transition-colors px-1.5 py-0.5 rounded hover:bg-stone-800/50"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span className="text-emerald-400">Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div className="w-8 h-8 rounded-lg bg-stone-800 border border-stone-700 flex items-center justify-center text-amber-300 shrink-0 mt-0.5 shadow-sm">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })
          )}

          {/* Loading indicator */}
          {isLoading && (
            <div className="flex gap-3 justify-start items-center">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-stone-950 shrink-0 shadow-sm animate-pulse">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="bg-[#243320] border border-[#3b4f33] rounded-2xl rounded-tl-xs px-4 py-3 text-xs sm:text-sm text-stone-300 flex items-center gap-3">
                <div className="flex gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
                <span>
                  {enableSearch
                    ? 'Consultando Gemini y buscando en Google...'
                    : 'Pensando respuesta experta...'}
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-3 sm:p-4 bg-[#202e1c] border-t border-[#3b4f33]">
          <div className="flex items-end gap-2 bg-[#172015] border border-[#3b4f33] focus-within:border-amber-400 rounded-xl p-2 transition-colors">
            <textarea
              ref={textareaRef}
              rows={2}
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Escribe tu consulta sobre joyas 316L, cuidados, tendencias de Google o ventas... (Enter para enviar)"
              className="flex-1 bg-transparent border-0 text-stone-100 placeholder-stone-500 text-xs sm:text-sm focus:outline-hidden resize-none px-2 py-1 max-h-32"
              disabled={isLoading}
            />

            <button
              onClick={() => handleSendMessage()}
              disabled={!inputPrompt.trim() || isLoading}
              className={`p-2.5 rounded-lg font-semibold transition-all shrink-0 ${
                inputPrompt.trim() && !isLoading
                  ? 'bg-amber-400 text-stone-950 hover:bg-amber-300 shadow-md'
                  : 'bg-stone-800 text-stone-500 cursor-not-allowed'
              }`}
              title="Enviar mensaje (Enter)"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between mt-2 px-1 text-[11px] text-stone-400">
            <span>Presiona <strong>Enter</strong> para enviar, <strong>Shift + Enter</strong> para salto de línea.</span>
            <span className="flex items-center gap-1 text-emerald-400">
              <Globe className="w-3 h-3" /> Search Grounding Activo
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
