import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { validarAssinaturaMP } from '../lib/pagamento/assinatura.ts';

const SEGREDO = 'segredo-de-teste';
const assinar = (manifesto: string) => createHmac('sha256', SEGREDO).update(manifesto).digest('hex');

test('aceita assinatura correta', () => {
  const v1 = assinar('id:123456;request-id:abc-1;ts:1700000000;');
  assert.equal(
    validarAssinaturaMP({ xSignature: `ts=1700000000,v1=${v1}`, xRequestId: 'abc-1', dataId: '123456', segredo: SEGREDO }),
    true,
  );
});

test('data.id alfanumérico é comparado em minúsculas', () => {
  const v1 = assinar('id:abc123;request-id:r;ts:1;');
  assert.equal(validarAssinaturaMP({ xSignature: `ts=1,v1=${v1}`, xRequestId: 'r', dataId: 'ABC123', segredo: SEGREDO }), true);
});

test('recusa assinatura alterada, sem cabeçalho ou com outro segredo', () => {
  const v1 = assinar('id:123456;request-id:abc-1;ts:1700000000;');
  const base = { xRequestId: 'abc-1', dataId: '123456', segredo: SEGREDO };
  assert.equal(validarAssinaturaMP({ ...base, xSignature: `ts=1700000001,v1=${v1}` }), false);
  assert.equal(validarAssinaturaMP({ ...base, dataId: '999', xSignature: `ts=1700000000,v1=${v1}` }), false);
  assert.equal(validarAssinaturaMP({ ...base, xSignature: null }), false);
  assert.equal(validarAssinaturaMP({ ...base, segredo: 'outro', xSignature: `ts=1700000000,v1=${v1}` }), false);
  assert.equal(validarAssinaturaMP({ ...base, segredo: '', xSignature: `ts=1700000000,v1=${v1}` }), false);
});
