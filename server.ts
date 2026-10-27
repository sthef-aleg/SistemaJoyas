import express from 'express';
import type { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '10mb' }));

  // Initialize Gemini SDK with server-side environment key
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY || '',
  });

  // Public CORS middleware for website integration (joyascharms.online)
  app.use('/api/public', (req: Request, res: Response, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // Public config for storefront client integration
  app.get('/api/public/config', (_req: Request, res: Response) => {
    res.json({
      storeName: 'Sthefy Joyas en Acero',
      domain: 'joyascharms.online',
      status: 'active',
      firebase: {
        projectId: 'reverberant-overview-501dl',
        appId: '1:780922365540:web:62f3aacbef4683bad32171',
        apiKey: 'AIzaSyBuRbFjqg4VT9LDP57B8V51o26TcM1-zII',
        authDomain: 'reverberant-overview-501dl.firebaseapp.com',
        firestoreDatabaseId: 'ai-studio-sthefyjoyascontr-b78219b3-4b1d-4d71-83c2-47c9c728a9f0',
      },
    });
  });

  // Health check endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
      model: 'gemini-3.8-flash',
    });
  });

  // AI Chat endpoint with Google Search Grounding & Multi-turn context
  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const {
        prompt,
        history = [],
        inventoryContext = '',
        enableSearch = true,
      } = req.body;

      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        return res.status(400).json({ error: 'El mensaje no puede estar vacío.' });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error:
            'GEMINI_API_KEY no está configurada en las variables de entorno del servidor. Configúrala en Settings > Secrets.',
        });
      }

      const systemInstruction = `Eres "Sthefy Joyas AI", la asistente virtual y asesora experta de la joyería "Sthefy Joyas en Acero" en Asunción, Paraguay.
Moneda del comercio: Guaraníes paraguayos (₲).

Tus áreas de especialidad son:
1. Acero Quirúrgico 316L: Material noble, grado quirúrgico hipoalergénico, no produce alergias, no se oxida, resistente al agua y sudor, no mancha la piel verde o negra.
2. PVD Dorado y Rose Gold (Physical Vapor Deposition): Baño al vacío de titanio/oro de alta adherencia y durabilidad superior al enchapado tradicional.
3. Bijouterie Fina & Accesorios: Cadenas, dijes, pulseras, aros, collares, tobilleras y anillos. Combinaciones de moda (layering, stacking de pulseras).
4. Cuidado de joyas: Limpieza con agua tibia y jabón suave neutro, secar con paño suave de microfibra, evitar químicos agresivos directos (cloro de piscina, ácidos, perfumes concentrados).
5. Estrategias de venta y atención al cliente: Cómo argumentar la durabilidad del acero quirúrgico frente a la plata o bisutería común, cómo hacer upselling y combos.
6. Gestión de tienda: Consejos sobre rotación de inventario, reposición de productos con bajo stock, fijación de precios y promociones.

${inventoryContext ? `INFORMACIÓN DE INVENTARIO ACTUAL DE LA TIENDA:\n${inventoryContext}\n` : ''}

Pautas de comportamiento:
- Responde de forma cálida, profesional, elegante y práctica, con excelente redacción en español.
- Utiliza formato Markdown limpio (títulos, listas con viñetas, negritas) para que tus respuestas sean fáciles de leer en pantalla.
- Cuando la consulta sea sobre tendencias de moda recientes, metales, cuidados o precios de mercado, la información de búsqueda en la web te suministra datos actualizados del mundo exterior; intégrala de manera natural y precisa.
- Si te consultan sobre el stock o productos de la tienda, utiliza los datos provistos en el contexto de inventario.`;

      // Build contents array for @google/genai
      const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

      // Add conversation history
      if (Array.isArray(history)) {
        for (const msg of history) {
          if (msg && typeof msg.text === 'string' && msg.text.trim()) {
            contents.push({
              role: msg.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: msg.text.trim() }],
            });
          }
        }
      }

      // Add current user prompt
      contents.push({
        role: 'user',
        parts: [{ text: prompt.trim() }],
      });

      // Helper to execute generation
      const executeGenerate = async (model: string, withSearch: boolean) => {
        const config: {
          systemInstruction: string;
          tools?: Array<{ googleSearch: Record<string, never> }>;
        } = {
          systemInstruction,
        };

        if (withSearch) {
          config.tools = [{ googleSearch: {} }];
        }

        return await ai.models.generateContent({
          model,
          contents,
          config,
        });
      };

      let response: any;

      try {
        // Attempt 1: gemini-3.8-flash (with search grounding if requested)
        response = await executeGenerate('gemini-3.8-flash', enableSearch);
      } catch (err1: any) {
        const isQuotaErr =
          err1?.status === 429 ||
          err1?.message?.includes('429') ||
          err1?.message?.includes('RESOURCE_EXHAUSTED');

        if (isQuotaErr && enableSearch) {
          console.warn('[Gemini] Search tool quota limit reached, attempting without search tool...');
          try {
            // Attempt 2: gemini-3.8-flash without search
            response = await executeGenerate('gemini-3.8-flash', false);
          } catch (err2: any) {
            console.warn('[Gemini] Retrying with gemini-3.1-flash-lite...');
            // Attempt 3: gemini-3.1-flash-lite fast tier
            response = await executeGenerate('gemini-3.1-flash-lite', false);
          }
        } else if (isQuotaErr) {
          console.warn('[Gemini] Flash quota limit, retrying with gemini-3.1-flash-lite...');
          response = await executeGenerate('gemini-3.1-flash-lite', false);
        } else {
          throw err1;
        }
      }

      const responseText = response?.text || '';

      // Extract Grounding metadata if Google Search was triggered
      const candidate = response?.candidates?.[0];
      const groundingMetadata = candidate?.groundingMetadata;
      const groundingChunks = groundingMetadata?.groundingChunks || [];
      const webSearchQueries = groundingMetadata?.webSearchQueries || [];

      interface SearchSource {
        title: string;
        uri: string;
      }

      const sources: SearchSource[] = [];
      if (Array.isArray(groundingChunks)) {
        for (const chunk of groundingChunks) {
          if (chunk.web?.uri) {
            sources.push({
              title: chunk.web.title || chunk.web.uri,
              uri: chunk.web.uri,
            });
          }
        }
      }

      // Deduplicate sources by URL
      const uniqueSources = sources.filter(
        (src, idx, self) => self.findIndex((s) => s.uri === src.uri) === idx
      );

      return res.json({
        text: responseText,
        sources: uniqueSources,
        searchQueries: webSearchQueries,
      });
    } catch (error: any) {
      console.error('Error in /api/chat:', error);
      const statusCode = error?.status || error?.statusCode || 500;
      const message =
        error?.message ||
        'Ocurrió un error al consultar el asistente inteligente con Gemini.';
      return res.status(statusCode).json({ error: message });
    }
  });

  // Serve Vite application (dev middlewares vs production dist)
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist/index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        host: '0.0.0.0',
        port: PORT,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Sthefy Joyas Server] Servidor activo en http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Sthefy Joyas Server] Error fatal al iniciar:', err);
  process.exit(1);
});
