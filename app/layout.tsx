import type { Metadata } from 'next'
import Script from 'next/script'
import './globals.css'
import CustomCursor from '@/components/CustomCursor'
import { monument, monumentBlack, funnel } from './fonts'

export const metadata: Metadata = {
  metadataBase: new URL('https://www.latamvisatravel.com'),
  title: 'LATAM VISA — Consultora de Viajes, Educación y Trámites de Visa para Latinoamericanos',
  description: 'Consultora de viajes y educación en Brisbane, Australia. Acompañamiento para visas de estudio y turismo hacia Australia, Estados Unidos, Canadá, Reino Unido, Japón y Nueva Zelanda.',
  keywords: 'visa australia latinoamericanos, visa estudiante australia, visa turismo australia, consultora viajes brisbane, latam visa, trámites visa turismo colombia perú méxico',
  openGraph: {
    title: 'LATAM VISA — Tu puerta de entrada a Australia y el mundo',
    description: 'Consultora de viajes y educación para latinoamericanos. Acompañamiento para visas de estudio, turismo y viajes internacionales.',
    url: 'https://www.latamvisatravel.com',
    siteName: 'LATAM VISA',
    images: [{ url: '/logo.png', width: 800, height: 400, alt: 'LATAM VISA Logo' }],
    locale: 'es_LA',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LATAM VISA — Consultora de Viajes y Educación',
    description: 'Tu puerta de entrada a Australia y el mundo.',
    images: ['/logo.png'],
  },
  robots: { index: true, follow: true },
  alternates: { canonical: 'https://www.latamvisatravel.com' },
  icons: {
    icon: '/FotoPerfil.png',
    apple: '/FotoPerfil.png',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${monument.variable} ${monumentBlack.variable} ${funnel.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              "name": "LATAM VISA",
              "alternateName": "Latam Visa Travel",
              "url": "https://www.latamvisatravel.com",
              "logo": "https://www.latamvisatravel.com/logo.png",
              "image": "https://www.latamvisatravel.com/logo.png",
              "description": "Consultora de viajes y educación para latinoamericanos en Brisbane, Australia. Acompañamiento en trámites de visa de estudio y turismo para Australia, Estados Unidos, Canadá, Reino Unido, Japón y Nueva Zelanda.",
              "address": {
                "@type": "PostalAddress",
                "addressLocality": "Brisbane",
                "addressRegion": "Queensland",
                "addressCountry": "AU"
              },
              "contactPoint": {
                "@type": "ContactPoint",
                "telephone": "+61-426-779-731",
                "contactType": "customer service",
                "email": "future@latamvisas.com.au",
                "availableLanguage": ["Spanish", "English"]
              },
              "areaServed": [
                "Colombia", "México", "Perú", "Bolivia", 
                "Argentina", "Ecuador", "Venezuela", "Chile",
                "Paraguay", "Uruguay", "Brasil"
              ],
              "serviceType": [
                "Visa de Estudiante Australia",
                "Visa de Turismo Australia",
                "Visa de Turismo USA desde Australia",
                "Reagendamiento de cita Visa USA",
                "Consultoría de Viajes y Educación"
              ],
              "sameAs": [
                "https://www.instagram.com/latamvisa",
                "https://www.facebook.com/latamvisa"
              ],
              "foundingDate": "2026",
              "founder": {
                "@type": "Person",
                "name": "Cristian Montenegro"
              }
            })
          }}
        />
      </head>
      <body>
        <Script
          id="fb-pixel"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '1966411244081767');
              fbq('track', 'PageView');
            `,
          }}
        />
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: 'none' }}
            src="https://www.facebook.com/tr?id=1966411244081767&ev=PageView&noscript=1"
          />
        </noscript>
        <CustomCursor />
        {children}
      </body>
    </html>
  )
}
