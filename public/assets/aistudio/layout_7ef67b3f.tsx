import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Rare Build® — Make the ordinary impossible to ignore',
  description: 'An independent creative technology studio building distinctive brands, digital products and experiences.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
