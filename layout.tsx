import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'StudySpace — Your study library', description: 'Your files, organized. Your questions, answered.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ar"><body>{children}</body></html>;
}
