import { Fraunces, Plus_Jakarta_Sans, IBM_Plex_Mono } from 'next/font/google';
import localFont from 'next/font/local';
import './globals.css';
import { AppProvider } from '@/components/providers/AppProvider';
import { TopBar } from '@/components/layout/TopBar';
import { Footer } from '@/components/layout/Footer';
import { TooltipProvider } from '@/components/ui/tooltip';

const fraunces = Fraunces({
  variable: '--font-fraunces',
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const ibmMono = IBM_Plex_Mono({
  variable: '--font-ibm-mono',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
});

// Self-hosted Bengali subset: renders conjuncts cleanly without runtime CDN fetch.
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
    default: 'ScamShield — One Smart Check Can Save You From a Scam',
    template: '%s | ScamShield',
  },
  description:
    'Bangla-first cyber safety tools to detect suspicious messages, fake job offers, phishing links, and online fraud with explainable results.',
  applicationName: 'ScamShield',
  openGraph: {
    title: 'ScamShield — Bangla-First Cyber Safety Toolkit',
    description:
      'Detect suspicious messages, fake job offers, phishing links, and online fraud with explainable heuristic checks in Bangla and English.',
    siteName: 'ScamShield',
    type: 'website',
  },
};

const themeScript = `
try {
  var t = localStorage.getItem('scamshield.theme');
  var activeTheme = (t === 'dark' || t === 'light') ? t : 'light';
  document.documentElement.dataset.theme = activeTheme;
  if (activeTheme === 'dark') document.documentElement.classList.add('dark');
  else document.documentElement.classList.remove('dark');
  var l = localStorage.getItem('scamshield.language');
  if (l === 'bn' || l === 'en') document.documentElement.lang = l;
} catch (e) {}
`;

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      data-theme="light"
      className={`${fraunces.variable} ${jakarta.variable} ${ibmMono.variable} ${bengali.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-screen flex-col bg-background text-foreground antialiased">
        <TooltipProvider>
          <AppProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:border focus:border-border focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:font-medium"
            >
              Skip to content
            </a>
            <TopBar />
            <div id="main-content" className="flex-1">{children}</div>
            <Footer />
          </AppProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
