'use client';
import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

type Msg = { id: string; nome: string; texto: string };

export default function AoVivo() {
  const socket = useRef<Socket>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [status, setStatus] = useState('');
  const [convite, setConvite] = useState<RTCIceServer[]>();
  const pc = useRef<RTCPeerConnection>(null);
  const mic = useRef<MediaStream>(null);
  const retorno = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const s = io();
    socket.current = s;
    const sair = () => {
       pc.current?.close();
       mic.current?.getTracks().forEach((t) => t.stop());
       setConvite(undefined);
    };
    s.on('historico', setMsgs);
    s.on('publicada', (m: Msg) => setMsgs((l) => [...l.slice(-49), m]));
    s.on('aceita', setConvite);
    s.on('encerrada', () => { sair(); setStatus('Ligação encerrada.'); });
    s.on('sinal', async (d) => {
       if (d.sdp) await pc.current?.setRemoteDescription(d.sdp);
       else if (d.ice) await pc.current?.addIceCandidate(d.ice);
    });
    return () => { sair(); s.disconnect(); };
  }, []);

  // O microfone só abre depois de um toque do ouvinte
  async function entrar() {
    try {
      document.querySelector<HTMLAudioElement>('#radio')?.pause();
      mic.current = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true } });
      const p = new RTCPeerConnection({ iceServers: convite });
      pc.current = p;
      mic.current.getTracks().forEach((t) => p.addTrack(t, mic.current!));
      p.onicecandidate = (e) =>
        e.candidate && socket.current!.emit('sinal', { ice: e.candidate });
      p.ontrack = (e) => { retorno.current!.srcObject = e.streams[0]; };
      await p.setLocalDescription(await p.createOffer());
      socket.current!.emit('sinal', { sdp: p.localDescription });
      setStatus('VOCÊ ESTÁ NO AR. Use fones.');
      setConvite(undefined);
    } catch { setStatus('Não foi possível usar o microfone.'); }
  }

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget;
    const d = Object.fromEntries(new FormData(f));
    socket.current!.emit('mensagem', d);
    f.querySelector<HTMLInputElement>('[name=texto]')!.value = '';
    setStatus('Mensagem enviada para moderação.');
  }

  function pedir(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    socket.current!.emit('pedirLigacao',
      { nome: d.nome, autorizo: d.autorizo === 'on' });
    setStatus('Você está na fila. Mantenha a página aberta.');
  }

  return (
    <>
       <h1 className="text-2xl font-bold">Ao vivo</h1>
       <div className="max-h-72 overflow-y-auto" aria-live="polite">
         {msgs.map((m) => <p key={m.id}><b>{m.nome}:</b> {m.texto}</p>)}
       </div>
       <form onSubmit={enviar}>
         <input name="nome" placeholder="Nome" maxLength={30} required />
         <input name="texto" placeholder="Mensagem" maxLength={300} required />
         <button>Enviar</button>
       </form>
       <form onSubmit={pedir}>
         <h2 className="mt-4 font-bold">Falar no ar</h2>
         <input name="nome" placeholder="Nome" maxLength={30} required />
         <label><input type="checkbox" name="autorizo" required /> Tenho 18 anos
           ou mais e autorizo a transmissão da minha voz.</label>
         <button>Pedir para falar</button>
       </form>
       {convite && <button onClick={entrar}>O estúdio chamou: entrar no ar</button>}
       <p role="status">{status}</p>
        <audio ref={retorno} autoPlay />
      </>
    );
}
