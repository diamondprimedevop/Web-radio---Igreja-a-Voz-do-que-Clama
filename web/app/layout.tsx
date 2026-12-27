import './globals.css';
import Link from 'next/link';
import Player from '../components/Player';

export const metadata = { title: 'Rádio A Voz do que Clama',
  description: 'Pregações, louvor e oração ao vivo.' };

const menu = [['/', 'Início'], ['/ao-vivo', 'Ao Vivo'],
  ['/programacao', 'Programação'], ['/oracao', 'Oração'],
  ['/pregacoes', 'Pregações'], ['/sobre', 'Sobre'], ['/contato', 'Contato'],
  ['/contribua', 'Contribua'], ['/privacidade', 'Privacidade']];

export default function Layout({ children }: { children: React.ReactNode }) {
  const zap = process.env.NEXT_PUBLIC_WHATSAPP;
  return (
     <html lang="pt-BR">
       <body>
         <header className="bg-[var(--azul)] p-4 text-white">
           <strong>A Voz do que Clama</strong>
           <nav>{menu.map(([h, n]) =>
              <Link key={h} href={h} className="mr-4">{n}</Link>)}</nav>
         </header>
         <main className="mx-auto max-w-3xl p-4">{children}</main>
         <a href={`https://wa.me/${zap}`} target="_blank" rel="noopener"
           className="fixed bottom-32 right-4 z-50 rounded-full bg-[#0b6e4f]
              px-5 py-3 font-bold text-white shadow-lg"> WhatsApp</a>
         <Player />
       </body>
     </html>
  );
}
