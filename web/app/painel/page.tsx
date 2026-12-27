'use client';
import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

type Item = { id: string; nome: string; texto?: string };

export default function Painel() {
  const [token, setToken] = useState('');
  const [dados, setDados] = useState<{ pendentes: Item[]; fila: Item[] }>(
    { pendentes: [], fila: [] });
  const socket = useRef<Socket>(null);
  const pc = useRef<RTCPeerConnection>(null);
  const mic = useRef<MediaStream>(null);
  const saida = useRef<HTMLAudioElement>(null);

    async function entrar(e: React.FormEvent<HTMLFormElement>) {
      e.preventDefault();
      const r = await fetch('/api/login', { method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))) });
      if (r.ok) setToken((await r.json()).token);
      else alert('Dados inválidos');
    }

    useEffect(() => {
      if (!token) return;
      const s = io({ auth: { token } });
      socket.current = s;
      let ice: RTCIceServer[] = [];
      let espera: RTCIceCandidateInit[] = [];
      // limpa tudo para a próxima ligação não reaproveitar a anterior
      const fechar = () => {
         pc.current?.close();
         pc.current = null;
         espera = [];
         mic.current?.getTracks().forEach((t) => t.stop());
      };
      s.on('painel', setDados);
      s.on('iceServers', (i) => { ice = i; });
      s.on('encerrada', fechar);
      s.on('sinal', async (d) => {
         if (d.ice) {
           if (pc.current?.remoteDescription) await pc.current.addIceCandidate(d.ice);
           else espera.push(d.ice);
           return;
         }
         const p = new RTCPeerConnection({ iceServers: ice });
         pc.current = p;
         p.onicecandidate = (e) =>
           e.candidate && s.emit('sinal', { ice: e.candidate });
         p.ontrack = (e) => { saida.current!.srcObject = e.streams[0]; };
         await p.setRemoteDescription(d.sdp);
         mic.current = await navigator.mediaDevices.getUserMedia({ audio: true });
         mic.current.getTracks().forEach((t) => p.addTrack(t, mic.current!));
         await p.setLocalDescription(await p.createAnswer());
         s.emit('sinal', { sdp: p.localDescription });
         for (const c of espera) await p.addIceCandidate(c);
         espera = [];
      });
      return () => { fechar(); s.disconnect(); };
    }, [token]);

    if (!token) return (
       <form onSubmit={entrar}>
         <input name="email" type="email" placeholder="E-mail" required />
         <input name="senha" type="password" placeholder="Senha" required />
         <input name="codigo" placeholder="Código de 6 dígitos" required />
         <button>Entrar</button>
       </form>
    );
    const emit = (ev: string, v?: unknown) => socket.current!.emit(ev, v);
    return (
      <>
        <h2 className="font-bold">Mensagens</h2>
        {dados.pendentes.map((m) => (
          <p key={m.id}>{m.nome}: {m.texto}
            <button onClick={() => emit('moderar', { id: m.id, aprovar: true })}>
              Aprovar</button>
            <button onClick={() => emit('moderar', { id: m.id, aprovar: false })}>
              Rejeitar</button></p>
        ))}
        <h2 className="font-bold">Ligações</h2>
        {dados.fila.map((l) => (
          <p key={l.id}>{l.nome}
            <button onClick={() => emit('atender', l.id)}>Atender</button></p>
        ))}
        <button onClick={() => emit('encerrar')}>Encerrar ligação</button>
        <audio ref={saida} autoPlay />
      </>
    );
}
