// Esqueleto mostrado enquanto a lista de produtos carrega (ao trocar filtro)
export default function Carregando() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10" aria-busy="true" aria-label="Carregando produtos">
      <div className="h-10 w-64 animate-pulse rounded-lg bg-superficie" />
      <div className="mt-8 flex gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-10 w-24 animate-pulse rounded-full bg-superficie" />
        ))}
      </div>
      <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i}>
            <div className="aspect-[4/5] animate-pulse rounded-xl bg-superficie" />
            <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-superficie" />
            <div className="mt-2 h-4 w-1/3 animate-pulse rounded bg-superficie" />
          </div>
        ))}
      </div>
    </div>
  );
}
