// Molde das páginas de texto (trocas, privacidade, sobre).
export default function PaginaTexto({
  titulo,
  atualizado,
  children,
}: {
  titulo: string;
  atualizado?: string;
  children: React.ReactNode;
}) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-display text-3xl text-texto md:text-4xl">{titulo}</h1>
      {atualizado && <p className="mt-2 text-sm text-suave">Atualizado em {atualizado}</p>}
      <div className="mt-8 space-y-4 leading-relaxed text-suave [&_a]:text-ouro [&_a:hover]:underline [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-xl [&_h2]:text-texto [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-texto">
        {children}
      </div>
    </article>
  );
}
