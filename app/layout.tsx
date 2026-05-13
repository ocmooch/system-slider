import Script from 'next/script'
import './globals.css'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        {process.env.NODE_ENV === 'development' && (
          <>
            <Script src="/eruda.js" strategy="beforeInteractive" />
            <Script id="eruda-init" strategy="beforeInteractive"
              dangerouslySetInnerHTML={{ __html: 'eruda.init()' }} />
          </>
        )}
      </body>
    </html>
  )
}
