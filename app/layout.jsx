import { Inter } from 'next/font/google';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-inter',
});

export const metadata = {
  title: 'ACBSP Accreditation Management Portal',
  description: 'Manage accreditation, institutional quality assurance and continuous improvement.',
};

// Runs before the page paints, so there is no flash of the wrong theme.
// Uses the saved choice if there is one, otherwise the system setting.
const themeScript = `(function(){try{var t=localStorage.getItem('accredPortal.theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
