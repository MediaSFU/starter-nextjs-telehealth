import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Video consults',
  description: 'Private video consults that work on weak connections.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <footer>
          Video by{' '}
          <a href="https://mediasfu.com/?utm_source=tpl-telehealth&utm_medium=template&utm_campaign=growth-2026q4">
            MediaSFU
          </a>
        </footer>
      </body>
    </html>
  );
}
