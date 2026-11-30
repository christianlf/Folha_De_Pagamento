'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { Banner } from '@/lib/catalogo';
import { IconeSeta } from '@/components/icones';

const INTERVALO = 6000; // troca de slide a cada 6 segundos

// Carrossel grande do topo da página inicial. Os slides vêm dos banners
// cadastrados no painel. No celular dá para arrastar com o dedo.
export default function Carrossel({ banners }: { banners: Banner[] }) {
  const trilho = useRef<HTMLDivElement>(null);
  const [atual, setAtual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const total = banners.length;

  const irPara = useCallback(
    (i: number) => {
      const el = trilho.current;
      if (!el) return;
      const alvo = (i + total) % total;
      el.scrollTo({ left: alvo * el.clientWidth, behavior: 'smooth' });
    },
    [total],
  );

  // acompanha qual slide está na tela (inclusive quando arrasta com o dedo)
  useEffect(() => {
    const el = trilho.current;
    if (!el) return;
    const aoRolar = () => setAtual(Math.round(el.scrollLeft / Math.max(el.clientWidth, 1)));
    el.addEventListener('scroll', aoRolar, { passive: true });
    return () => el.removeEventListener('scroll', aoRolar);
  }, []);

  // troca automática (para quando o mouse está em cima ou se a pessoa prefere menos animação)
  useEffect(() => {
    if (total < 2 || pausado) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => irPara(atual + 1), INTERVALO);
    return () => clearInterval(t);
  }, [atual, pausado, total, irPara]);

  return (
    <section
      className="relative border-b border-borda"
      aria-roledescription="carrossel"
      aria-label="Destaques da loja"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') irPara(atual + 1);
        if (e.key === 'ArrowLeft') irPara(atual - 1);
      }}
    >
      <div ref={trilho} className="sem-barra flex snap-x snap-mandatory overflow-x-auto scroll-smooth">
        {banners.map((b, i) => (
          <div
            key={b.id}
            className="relative h-[75vh] min-h-[440px] max-h-[760px] w-full min-w-0 flex-none snap-start"
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} de ${total}`}
          >
            <Image src={b.imageUrl} alt={b.title} fill priority={i === 0} sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-fundo via-fundo/40 to-fundo/5" />
            <div className="absolute inset-0 bg-gradient-to-r from-fundo/60 to-transparent md:via-transparent" />
            <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-16 md:pb-24">
              <h2 className="max-w-2xl font-display text-4xl leading-[1.05] text-texto md:text-6xl">{b.title}</h2>
              {b.subtitle && <p className="mt-3 max-w-xl text-base text-texto/85 md:text-lg">{b.subtitle}</p>}
              <Link
                href={b.buttonLink || '/produtos'}
                className="botao-ouro mt-7 inline-flex w-fit items-center gap-2 rounded-full px-8 py-3.5 font-medium"
                tabIndex={i === atual ? 0 : -1}
              >
                {b.buttonText || 'Ver agora'} <IconeSeta />
              </Link>
            </div>
          </div>
        ))}
      </div>

      {total > 1 && (
        <>
          <button
            onClick={() => irPara(atual - 1)}
            className="absolute left-4 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-borda bg-fundo/60 text-texto backdrop-blur transition-colors hover:border-ouro hover:text-ouro md:flex"
            aria-label="Slide anterior"
          >
            <IconeSeta className="h-5 w-5 rotate-180" />
          </button>
          <button
            onClick={() => irPara(atual + 1)}
            className="absolute right-4 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-borda bg-fundo/60 text-texto backdrop-blur transition-colors hover:border-ouro hover:text-ouro md:flex"
            aria-label="Próximo slide"
          >
            <IconeSeta className="h-5 w-5" />
          </button>
          <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-2">
            {banners.map((b, i) => (
              <button
                key={b.id}
                onClick={() => irPara(i)}
                className={`h-1.5 rounded-full transition-all ${i === atual ? 'w-8 bg-ouro' : 'w-3 bg-texto/40 hover:bg-texto/70'}`}
                aria-label={`Ir para o slide ${i + 1}`}
                aria-current={i === atual}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
