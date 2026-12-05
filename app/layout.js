import { Geist, Geist_Mono } from 'next/font/google';
import localFont from 'next/font/local';
import './globals.css';
import { AppProvider } from '@/components/providers/AppProvider';
import { TopBar } from '@/components/layout/TopBar';
import { Footer } from '@/components/layout/Footer';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  display: 'swap',
});

// Self-hosted Bengali subset: renders without a runtime request to Google.
const bengali = localFont({
  src: './fonts/noto-sans-bengali.woff2',
  variable: '--font-bengali',
  weight: '400 700',
  style: 'normal',
  display: 'swap',
  preload: true,
});

export const metadata = {
  title: {
    default: 'ScamSathi — One Smart Check Can Save You From a Scam',
    template: '%s | ScamSathi',
  },
  description:
    'Bangla-first cyber safety tools to detect suspicious messages, fake job offers, phishing links, and online fraud with explainable results.',
  applicationName: 'ScamSathi',
};

const themeScript = `
try {
  var t = localStorage.getItem('scamsathi.theme');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  var l = localStorage.getItem('scamsathi.language');
  if (l === 'bn' || l === 'en') document.documentElement.lang = l;
} catch (e) {}
`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="dark" className={`${geistSans.variable} ${geistMono.variable} ${bengali.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-screen flex-col antialiased">
        <AppProvider>
          <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-panel focus:px-4 focus:py-2">
            Skip to content
          </a>
          <TopBar />
          <div id="main-content" className="flex-1">{children}</div>
          <Footer />
        </AppProvider>
      </body>
    </html>
  );
}
