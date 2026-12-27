'use client';
import { useEffect, useRef } from 'react';
import Hls from 'hls.js';
import { usePlayer } from '../lib/store';

export default function Player() {
  const ref = useRef<HTMLAudioElement>(null);
  const { tocando, volume, programa, set } = usePlayer();

    useEffect(() => {
      const audio = ref.current!;
      let hls: Hls | undefined;
      if (audio.canPlayType('audio/mpeg')) audio.src = '/radio.mp3';
      else if (Hls.isSupported()) {
        hls = new Hls();
        hls.loadSource('/hls/radio.m3u8');
        hls.attachMedia(audio);
      } else audio.src = '/hls/radio.m3u8';

      const ler = () => fetch('/api/agora').then((r) => r.json())
        .then((d) => set({ programa: d.titulo })).catch(() => {});
      ler();
      const t = setInterval(ler, 15000);
      return () => { clearInterval(t); hls?.destroy(); };
    }, [set]);

    useEffect(() => { ref.current!.volume = volume; }, [volume]);

    const alternar = () => {
       const a = ref.current!;
       if (a.paused) a.play().catch(() => set({ tocando: false }));
       else a.pause();
    };

    return (
       <div className="fixed inset-x-0 bottom-0 bg-[var(--azul)] p-3 text-white">
         <audio id="radio" ref={ref} preload="none"
           onPlay={() => set({ tocando: true })}
           onPause={() => set({ tocando: false })} />
         <button onClick={alternar}>{tocando ? 'Pausar' : 'Ouvir ao vivo'}</button>
         <span className="ml-2">{programa}</span>
         <input type="range" min={0} max={1} step={0.05} value={volume}
           aria-label="Volume"
           onChange={(e) => set({ volume: Number(e.target.value) })} />
       </div>
    );
}
