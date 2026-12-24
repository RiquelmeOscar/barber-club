// The printed card keeps its own lettering: only this screen downloads it.
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/barlow-condensed/latin-700.css';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useToast } from '../components/toast.ts';
import { Field, Hero, Loading, Message, PageFailure } from '../components/ui.tsx';
import { api } from '../lib/backend.ts';
import { CARD_SIZES, cardUrl, drawCard, PLACEHOLDER_BASE_URL, type CardSize } from '../lib/card.ts';
import { useData } from '../lib/hooks.ts';
import type { Panel } from '../lib/types.ts';
import { sectionUrl } from '../panel/sections.ts';

const BASE_URL = import.meta.env.VITE_APP_BASE_URL || PLACEHOLDER_BASE_URL;

/** Canvas text does not wait for web fonts: load them first, with a limit. */
const loadFonts = () =>
  Promise.race([
    Promise.all(['700 40px "Barlow Condensed"', '500 40px Barlow', '600 40px Barlow', '700 40px Barlow'].map((f) => document.fonts.load(f))),
    new Promise((done) => setTimeout(done, 1500)),
  ]).catch(() => null);

async function paint(canvas: HTMLCanvasElement, shop: Panel, size: CardSize, scale = 1) {
  await loadFonts();
  canvas.width = Math.round(CARD_SIZES[size].width * scale);
  canvas.height = Math.round(CARD_SIZES[size].height * scale);
  drawCard(canvas.getContext('2d')!, shop, canvas.width, canvas.height, cardUrl(BASE_URL, shop.slug));
}

function CardPage({ shop }: { shop: Panel }) {
  const toast = useToast();
  const preview = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<CardSize>('A6');
  const url = cardUrl(BASE_URL, shop.slug);
  const provisional = BASE_URL === PLACEHOLDER_BASE_URL;

  useEffect(() => {
    if (preview.current) void paint(preview.current, shop, size, 0.6);
  }, [shop, size]);

  const download = async () => {
    const canvas = document.createElement('canvas');
    await paint(canvas, shop, size);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
    if (!blob) {
      toast('No se pudo generar la imagen.', 'error');
      return;
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `tarjeta-${shop.slug}-${size}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    if (url && !provisional) toast('Tarjeta lista');
    else toast('Se descargó, pero el QR todavía no sirve para imprimir.', 'error');
  };

  return (
    <>
      <Hero photo="kit" eyebrow={shop.name} title="Tarjeta del local" color={shop.brand_color}>
        <nav aria-label="Volver"><Link to={sectionUrl(shop.slug, 'local')}>Volver a Mi local</Link></nav>
      </Hero>
      <main className="wrap">
        <section className="panel stack">
          <p>Descargala, imprimila en papel de 150 g o más y plastificala mate para que el QR no refleje.</p>
          {!url && <p className="note"><b>El dominio configurado no es válido.</b> Tiene que empezar con https:// (variable VITE_APP_BASE_URL).</p>}
          {url && provisional && (
            <p className="note"><b>Todavía no la imprimas.</b> El QR apunta a un dominio provisorio (<span className="break">{url}</span>) hasta que definas el tuyo.</p>
          )}
          <div className="row">
            <Field label="Tamaño" className="grow">
              {(p) => (
                <select {...p} value={size} onChange={(e) => setSize(e.target.value as CardSize)}>
                  {Object.entries(CARD_SIZES).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
                </select>
              )}
            </Field>
            <button className="btn" type="button" onClick={() => void download()}>Descargar PNG</button>
          </div>
          <canvas ref={preview} className="card-preview" role="img" aria-label={`Vista previa de la tarjeta de ${shop.name}`} />
        </section>
      </main>
    </>
  );
}

export default function Card() {
  const { slug = '' } = useParams();
  const { data, error, reload } = useData(`panel:${slug}`, () => api.panel(slug));
  if (!data) return error ? <PageFailure error={error} retry={reload} /> : <main className="wrap"><Loading /></main>;
  if (data.role === 'barber') return <Message title="La tarjeta la descarga el dueño"><Link to={`/panel/${slug}`}>Volver al panel</Link></Message>;
  return <CardPage shop={data} />;
}
