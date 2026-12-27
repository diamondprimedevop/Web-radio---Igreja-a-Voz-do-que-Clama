import Link from 'next/link';

export default function Inicio() {
  return (
     <>
        <h1 className="text-3xl font-bold">Uma voz clamando pelas almas</h1>
        <p className="my-4">Aperte “Ouvir ao vivo” e participe conosco.</p>
        <Link href="/ao-vivo">Entrar no chat</Link> ·{' '}
        <Link href="/oracao">Pedir oração</Link>
     </>
  );
}
