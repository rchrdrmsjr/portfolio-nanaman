import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Richard M. Ramos Jr — Full Stack Developer',
  description:
    'Interactive portfolio of Richard M. Ramos Jr — Full Stack Developer & Software Engineer. Explore projects, skills, and case studies as an interconnected system map.',
  keywords: [
    'Richard Ramos', 'Full Stack Developer', 'Software Engineer',
    'Laravel', 'Next.js', 'React', 'Portfolio', 'Philippines',
    'System Map', 'Case Study',
  ],
  authors: [{ name: 'Richard M. Ramos Jr' }],
  openGraph: {
    type: 'website',
    title: 'Richard M. Ramos Jr — Full Stack Developer',
    description: 'Explore my work as an interconnected system map.',
    siteName: 'Richard Ramos Portfolio',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Richard M. Ramos Jr — Full Stack Developer',
    description: 'Full Stack Developer & Software Engineer. Available for hire.',
  },
  robots: { index: true, follow: true },
};

// Run before React hydration to prevent flash of wrong theme
const themeScript = `
(function() {
  try {
    var s = localStorage.getItem('theme');
    var p = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', s || p);
  } catch(e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@300;400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
