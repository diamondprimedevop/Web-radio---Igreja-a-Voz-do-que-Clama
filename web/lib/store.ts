import { create } from 'zustand';

type Estado = { tocando: boolean; volume: number; programa: string;
  set: (p: Partial<Omit<Estado, 'set'>>) => void };

export const usePlayer = create<Estado>((set) => ({
  tocando: false, volume: 0.8, programa: '', set: (p) => set(p),
}));
