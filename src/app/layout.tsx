import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Audio Visualizer',
  description: 'Real-time audio visualizer — spectrum, waveform, and bass-reactive pulse.',
  keywords: ['audio visualizer', 'web audio', 'spectrum analyzer', 'music visualizer'],
};

export const viewport: Viewport = {
  themeColor: '#06060a',
  colorScheme: 'dark',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
