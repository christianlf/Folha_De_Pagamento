import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  aplicarCupom,
  calcularFrete,
  calcularTotais,
  precoAtual,
  type Cupom,
} from '../lib/pedido/regras.ts';

const REGRAS = {
  regiao: 15,
  regiaoCepInicio: '13000-000',
  regiaoCepFim: '13149-999',
  estado: 25,
  estadoCepInicio: '01000-000',
  estadoCepFim: '19999-999',
  outros: 40,
  gratisAcima: 499,
};
const AGORA = Date.parse('2026-12-01T12:00:00Z');

test('promoção válida cobra o preço promocional', () => {
  const r = precoAtual({ price: 189.9, compare_at_price: 249.9, promo_ends_at: '2026-12-31T00:00:00Z' }, AGORA);
  assert.deepEqual(r, { preco: 189.9, precoDe: 249.9 });
});

test('promoção vencida volta ao preço normal', () => {
  const r = precoAtual({ price: '189.90', compare_at_price: '249.90', promo_ends_at: '2026-11-30T00:00:00Z' }, AGORA);
  assert.deepEqual(r, { preco: 249.9, precoDe: undefined });
});

test('preço "de" menor ou igual não vira promoção', () => {
  assert.equal(precoAtual({ price: 100, compare_at_price: 90, promo_ends_at: null }, AGORA).precoDe, undefined);
});

test('frete por faixa de CEP', () => {
  assert.equal(calcularFrete('retirada', '', 100, REGRAS), 0);
  assert.equal(calcularFrete('envio', '13070-000', 100, REGRAS), 15);
  assert.equal(calcularFrete('envio', '01310-100', 100, REGRAS), 25);
  assert.equal(calcularFrete('envio', '20040-020', 100, REGRAS), 40);
  assert.equal(calcularFrete('envio', '123', 100, REGRAS), null);
});

test('frete sem faixas cadastradas cobra o valor de outros CEPs', () => {
  const semFaixa = { ...REGRAS, regiaoCepInicio: '', regiaoCepFim: '', estadoCepInicio: '', estadoCepFim: '' };
  assert.equal(calcularFrete('envio', '13070-000', 100, semFaixa), 40);
});

test('frete grátis a partir do valor mínimo', () => {
  assert.equal(calcularFrete('envio', '20040-020', 499, REGRAS), 0);
  assert.equal(calcularFrete('envio', '20040-020', 600, { ...REGRAS, gratisAcima: 0 }), 40);
});

const cupom = (c: Partial<Cupom>): Cupom => ({
  code: 'BEMVINDO',
  tipo: 'percentual',
  valor: 10,
  minimo: null,
  validade: null,
  limite_usos: null,
  usos: 0,
  active: true,
  ...c,
});

test('cupom percentual e em reais', () => {
  assert.deepEqual(aplicarCupom(cupom({}), 200, AGORA), { ok: true, desconto: 20 });
  assert.deepEqual(aplicarCupom(cupom({ tipo: 'valor', valor: '30' }), 200, AGORA), { ok: true, desconto: 30 });
});

test('cupom nunca passa do subtotal', () => {
  assert.deepEqual(aplicarCupom(cupom({ tipo: 'valor', valor: 500 }), 200, AGORA), { ok: true, desconto: 200 });
  assert.deepEqual(aplicarCupom(cupom({ valor: 150 }), 200, AGORA), { ok: true, desconto: 200 });
});

test('cupom recusado: inativo, vencido, esgotado ou abaixo do mínimo', () => {
  assert.equal(aplicarCupom(null, 200, AGORA).ok, false);
  assert.equal(aplicarCupom(cupom({ active: false }), 200, AGORA).ok, false);
  assert.equal(aplicarCupom(cupom({ validade: '2026-11-01T00:00:00Z' }), 200, AGORA).ok, false);
  assert.equal(aplicarCupom(cupom({ limite_usos: 5, usos: 5 }), 200, AGORA).ok, false);
  assert.equal(aplicarCupom(cupom({ minimo: 300 }), 200, AGORA).ok, false);
});

test('totais sem erro de centavos', () => {
  const t = calcularTotais(
    [
      { preco: 0.1, quantidade: 1 },
      { preco: 0.2, quantidade: 1 },
    ],
    0,
    0,
  );
  assert.equal(t.total, 0.3);
  assert.deepEqual(calcularTotais([{ preco: 189.9, quantidade: 2 }], 37.98, 15), {
    subtotal: 379.8,
    desconto: 37.98,
    frete: 15,
    total: 356.82,
  });
});
