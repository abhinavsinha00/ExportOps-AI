import './globals.css';
import { Providers } from './providers';
import { Toaster } from 'sonner';

export const metadata = {
  title: 'ExportOps AI — Shipment documentation for Indian exporters',
  description:
    'B2B SaaS for Indian MSME exporters: manage shipments, documentation, compliance reviews and AI-generated export documents for EU buyers.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground antialiased">
        <Providers>
          {children}
          <Toaster richColors position="top-right" />
        </Providers>
      </body>
    </html>
  );
}
