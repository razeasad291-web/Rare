import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Rare Build® — We make brands impossible to ignore',
  description: 'Rare Build is an independent creative technology and digital transformation studio building digital experiences, brands and technology that move businesses forward.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
