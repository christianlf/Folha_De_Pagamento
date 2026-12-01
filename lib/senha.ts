// Regra de senha do painel da loja (a mesma do Painel Dev)
export function senhaForte(senha: string): string | null {
  if (senha.length < 10) return 'A senha precisa ter pelo menos 10 caracteres.';
  if (senha.length > 72) return 'A senha pode ter no máximo 72 caracteres.';
  if (!/[a-z]/.test(senha) || !/[A-Z]/.test(senha) || !/\d/.test(senha)) {
    return 'Use letras maiúsculas, minúsculas e números.';
  }
  return null;
}
