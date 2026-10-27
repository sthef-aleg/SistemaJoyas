import { Product, Sale } from '../types/jewelry';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  sources?: Array<{ title: string; uri: string }>;
  searchQueries?: string[];
  isError?: boolean;
}

export interface ChatResponse {
  text: string;
  sources: Array<{ title: string; uri: string }>;
  searchQueries: string[];
}

export async function sendChatMessage(
  prompt: string,
  history: ChatMessage[],
  inventoryContext: string = '',
  enableSearch: boolean = true
): Promise<ChatResponse> {
  const formattedHistory = history.map((msg) => ({
    role: msg.role,
    text: msg.text,
  }));

  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      prompt,
      history: formattedHistory,
      inventoryContext,
      enableSearch,
    }),
  });

  if (!response.ok) {
    let errorDetail = 'Error al comunicarse con el asistente de IA';
    try {
      const errorJson = await response.json();
      if (errorJson.error) {
        errorDetail = errorJson.error;
      }
    } catch {
      errorDetail = `Error del servidor HTTP ${response.status}: ${response.statusText}`;
    }
    throw new Error(errorDetail);
  }

  const data: ChatResponse = await response.json();
  return data;
}

/**
 * Builds a concise summary of the jewelry store's current inventory & sales
 * to provide real-time context to Gemini when the user asks questions about their stock.
 */
export function buildStoreInventoryContext(products: Product[], sales: Sale[]): string {
  if (!products || products.length === 0) {
    return 'Actualmente no hay productos registrados en el inventario de la tienda.';
  }

  const totalProducts = products.length;
  const totalUnits = products.reduce((acc, p) => acc + (p.stock || 0), 0);
  const lowStockItems = products.filter((p) => p.stock <= p.minStockAlert);

  // Group by category
  const categoriesCount: Record<string, number> = {};
  for (const p of products) {
    const cat = p.category || 'Varios';
    categoriesCount[cat] = (categoriesCount[cat] || 0) + (p.stock || 0);
  }

  const categoryLines = Object.entries(categoriesCount)
    .map(([cat, qty]) => `  - ${cat}: ${qty} unidades en existencia`)
    .join('\n');

  const lowStockNames = lowStockItems
    .slice(0, 8)
    .map((p) => `${p.name} (quedan ${p.stock} unids, mín: ${p.minStockAlert})`)
    .join(', ');

  const recentSalesCount = sales.length;
  const totalSoldGuaranies = sales.reduce((acc, s) => acc + (s.total || 0), 0);

  return `
- Total de referencias (SKU/Joyas): ${totalProducts}
- Unidades totales en stock: ${totalUnits}
- Productos con alerta de stock bajo: ${lowStockItems.length}
  ${lowStockNames ? `Ejemplos con stock crítico: ${lowStockNames}` : 'Ninguno con stock bajo.'}
- Categorías y disponibilidad:
${categoryLines}
- Ventas registradas recientemente: ${recentSalesCount} transacciones por un valor acumulado de ₲ ${totalSoldGuaranies.toLocaleString('es-PY')}.
  `.trim();
}
