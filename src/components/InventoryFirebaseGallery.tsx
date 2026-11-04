import React, { useState } from 'react';
import { Image as ImageIcon, Loader2 } from 'lucide-react';
import { listUploadedProductPhotos, StoredProductPhoto } from '../utils/firestoreService';

export const InventoryFirebaseGallery: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [photos, setPhotos] = useState<StoredProductPhoto[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadPhotos = async (reset = false) => {
    try {
      setIsLoading(true);
      setError('');
      const page = await listUploadedProductPhotos(reset ? undefined : nextPageToken || undefined);
      setPhotos(current => reset ? page.photos : [...current, ...page.photos]);
      setNextPageToken(page.nextPageToken || null);
      setHasLoaded(true);
    } catch (loadError) {
      console.error('Could not load inventory Firebase photo gallery:', loadError);
      setError('No se pudieron cargar las fotos de Firebase Storage. Verifica tu acceso e inténtalo de nuevo.');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleGallery = () => {
    const opening = !isOpen;
    setIsOpen(opening);
    if (opening && !hasLoaded) void loadPhotos(true);
  };

  return (
    <section className="rounded-xl border border-stone-200 bg-white shadow-2xs">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
            <ImageIcon className="h-4 w-4 text-amber-700" />
            Galería de Firebase Storage
          </h2>
          <p className="mt-1 text-xs text-stone-500">
            Consulta las fotos cargadas. Verlas aquí no las asigna a ningún producto.
          </p>
        </div>
        <button
          type="button"
          onClick={toggleGallery}
          aria-expanded={isOpen}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-50"
        >
          <ImageIcon className="h-4 w-4" />
          {isOpen ? 'Ocultar fotos' : 'Ver fotos'}
        </button>
      </div>

      {isOpen && (
        <div className="border-t border-stone-200 p-4">
          {error && (
            <div role="alert" className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => void loadPhotos(true)}
                disabled={isLoading}
                className="font-semibold underline disabled:opacity-50"
              >
                Reintentar
              </button>
            </div>
          )}

          {isLoading && photos.length === 0 ? (
            <div className="flex items-center justify-center gap-2 py-10 text-xs text-stone-500" role="status">
              <Loader2 className="h-4 w-4 animate-spin" />
              Cargando fotos de Firebase Storage...
            </div>
          ) : photos.length > 0 ? (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {photos.map(photo => (
                  <figure key={photo.url} className="overflow-hidden rounded-lg border border-stone-200 bg-stone-50">
                    <div className="aspect-square bg-white">
                      <img
                        src={photo.url}
                        alt={`Imagen almacenada: ${photo.name}`}
                        loading="lazy"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <figcaption className="truncate border-t border-stone-200 px-2 py-1.5 text-[10px] text-stone-600" title={photo.name}>
                      {photo.name}
                    </figcaption>
                  </figure>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-stone-500" aria-live="polite">
                  {photos.length} fotos cargadas en esta galería
                </span>
                {nextPageToken && (
                  <button
                    type="button"
                    onClick={() => void loadPhotos()}
                    disabled={isLoading}
                    className="inline-flex items-center gap-2 rounded-lg border border-stone-300 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:cursor-wait disabled:opacity-50"
                  >
                    {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Cargar más fotos
                  </button>
                )}
              </div>
            </>
          ) : hasLoaded ? (
            <p className="py-8 text-center text-xs text-stone-500">
              No se encontraron fotos compatibles en la carpeta principal de Firebase Storage.
            </p>
          ) : null}
        </div>
      )}
    </section>
  );
};
