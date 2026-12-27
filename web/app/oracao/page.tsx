'use client';
import { useState } from 'react';

export default function Oracao() {
  const [aviso, setAviso] = useState('');
  async function enviar(e: React.FormEvent<HTMLFormElement>) {
     e.preventDefault();
     const form = e.currentTarget;
     const d = Object.fromEntries(new FormData(form));
     const r = await fetch('/api/oracao', { method: 'POST',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify({ ...d, consentimento: d.consentimento === 'on' }) });
     if (r.ok) form.reset();
     setAviso(r.ok ? 'Recebemos. Estaremos orando!' : 'Não foi possível enviar.');
  }
  return (
     <form onSubmit={enviar}>
       <h1 className="text-2xl font-bold">Pedido de oração</h1>
       <input name="nome" placeholder="Nome" maxLength={60} required />
       <input name="contato" placeholder="WhatsApp (opcional)" maxLength={80} />
       <textarea name="pedido" placeholder="Seu pedido" maxLength={1000}
         required />
       <label><input type="checkbox" name="consentimento" required /> Autorizo a
         equipe de oração a tratar estes dados (LGPD).</label>
       <button>Enviar</button>
       <p role="status">{aviso}</p>
     </form>
  );
}
