import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

// Imagen 1080x1350 para los borradores del canal de WhatsApp. La llama n8n.
export const runtime = 'edge';

const TEMAS = {
  usa: 'VISA DE TURISMO · EE. UU.',
  australia: 'VISA DE TURISMO · AUSTRALIA',
  mundo: 'MUNDO VIAJERO',
} as const;

type Tema = keyof typeof TEMAS;

const BLANCO = '#FFFFFF';

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  if (!process.env.HISTORIA_KEY || p.get('k') !== process.env.HISTORIA_KEY) {
    return new Response('Unauthorized', { status: 401 });
  }

  const tema = (p.get('tema') ?? 'usa') as Tema;
  if (!(tema in TEMAS)) return new Response('Invalid tema', { status: 400 });

  const titulo = p.get('titulo') ?? '';
  const subtitulo = p.get('subtitulo') ?? '';
  const fuente = p.get('fuente') ?? '';
  const fecha = p.get('fecha') ?? '';
  if (!titulo) return new Response('Missing titulo', { status: 400 });
  // La IA escribe el texto: si se pasa de largo se rechaza en vez de salir cortado.
  if (titulo.length > 80 || subtitulo.length > 110 || fuente.length > 40 || fecha.length > 20) {
    return new Response('Text too long', { status: 400 });
  }

  const fonts = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/contenido-social/plantillas`;
  const [display, body] = await Promise.all(
    ['fuente-display', 'fuente-body'].map(async (name) => {
      const res = await fetch(`${fonts}/${name}`);
      if (!res.ok) throw new Error(`Font ${name}: ${res.status}`);
      return res.arrayBuffer();
    }),
  );

  // Sin resaltados: si la IA manda asteriscos, se ignoran.
  const texto = titulo.replace(/\*/g, '');
  const len = texto.length;
  const size = len <= 30 ? 92 : len <= 50 ? 80 : len <= 65 ? 70 : 62;

  return new ImageResponse(
    (
      <div style={{ width: 1080, height: 1350, display: 'flex', position: 'relative', fontFamily: 'Body' }}>
        <img src={`${req.nextUrl.origin}/canal/bg-canal.png`} width={1080} height={1350} style={{ position: 'absolute', top: 0, left: 0 }} />

        <div style={{
          position: 'absolute', top: 190, left: 90, width: 900, height: 780,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{ display: 'flex', color: BLANCO, fontFamily: 'Display', fontSize: 24, letterSpacing: 5, marginBottom: 36, opacity: 0.85 }}>
            {TEMAS[tema]}
          </div>

          <div style={{
            display: 'flex', justifyContent: 'center', textAlign: 'center', fontFamily: 'Display',
            fontSize: size, lineHeight: 1.18, color: BLANCO,
          }}>
            {texto}
          </div>

          {subtitulo ? (
            <div style={{ display: 'flex', justifyContent: 'center', textAlign: 'center', marginTop: 40, fontSize: 36, lineHeight: 1.4, color: BLANCO }}>
              {subtitulo}
            </div>
          ) : null}
        </div>

        <div style={{
          position: 'absolute', left: 100, top: 1040, width: 880,
          display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center',
        }}>
          {fuente ? <div style={{ display: 'flex', fontSize: 26, color: BLANCO }}>{`Fuente: ${fuente}`}</div> : null}
          {fecha ? <div style={{ display: 'flex', fontSize: 24, color: BLANCO, marginTop: 6, opacity: 0.85 }}>{fecha}</div> : null}
        </div>

        <img
          src={`${req.nextUrl.origin}/canal/logo-canal.png`}
          width={216}
          height={32}
          style={{ position: 'absolute', left: 432, top: 1190 }}
        />
      </div>
    ),
    {
      width: 1080,
      height: 1350,
      fonts: [
        { name: 'Display', data: display, weight: 700, style: 'normal' },
        { name: 'Body', data: body, weight: 600, style: 'normal' },
      ],
      headers: { 'Cache-Control': 'private, no-store' },
    },
  );
}
