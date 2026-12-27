// Renderizada no servidor: o Google lê a programação
export const dynamic = 'force-dynamic';

type Programa = { id: string; titulo: string; descricao: string;
  startsAt: string };

export default async function Programacao() {
  const lista: Programa[] = await fetch('http://api:4000/api/programacao',
    { cache: 'no-store' }).then((r) => r.json()).catch(() => []);
  return (
    <>
       <h1 className="text-2xl font-bold">Programação</h1>
       {lista.length === 0 && <p>Em breve.</p>}
       {lista.map((p) => (
         <article key={p.id} className="my-3 rounded-lg bg-white p-4">
           <h2 className="font-bold">{p.titulo}</h2>
           <time>{new Date(p.startsAt).toLocaleString('pt-BR',
             { timeZone: 'America/Sao_Paulo' })}</time>
           <p>{p.descricao}</p>
         </article>
        ))}
      </>
    );
}
