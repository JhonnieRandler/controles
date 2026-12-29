// Confere o PDF: o índice do arquivo tem de apontar para cada objeto, e os cortes de página não podem perder nem partir blocos.
// Uso: node ferramentas/testar_pdf.mjs
import assert from "node:assert/strict";
globalThis.document = { addEventListener() {} };                 // só as funções puras são usadas aqui
const { pdfDeImagens } = await import("../js/relatorio.js"), { cortes } = await import("../js/imprimir.js");

const img = Uint8Array.from([0xff, 0xd8, 0, 10, 13, 200, 0xff, 0xd9]);
const t = Buffer.from(pdfDeImagens([{ w: 10, h: 7, img }, { w: 10, h: 7, img }])).toString("latin1");
const ini = +/startxref\n(\d+)/.exec(t)[1];
assert.ok(t.startsWith("%PDF-1.4") && t.slice(ini).startsWith("xref\n0 9\n"));
const linhas = t.slice(ini).split("\n").slice(3, 11);
linhas.forEach((l, i) => { assert.equal(l.length, 19); assert.ok(t.slice(+l.slice(0, 10)).startsWith(`${i + 1} 0 obj`), `objeto ${i + 1}`); });
assert.equal((t.match(/\/MediaBox\[0 0 1190\.55 841\.89\]/g) || []).length, 2);
assert.ok(t.includes(Buffer.from(img).toString("latin1")));
assert.ok(Buffer.from(pdfDeImagens([{ w: 10, h: 7, img }], 1200, 675)).toString("latin1").includes("/MediaBox[0 0 1200 675]"));

const pag = (l) => l.map((p) => [p.y, p.h]);
assert.deepEqual(pag(cortes(500, 890, [])), [[0, 500]]);                             // cabe numa página
assert.deepEqual(pag(cortes(1500, 890, [[0, 600], [600, 1200]])), [[0, 600], [600, 900]]);               // o 2º bloco desce inteiro e os 10 px finais não viram outra folha
const q = cortes(960, 890, [[0, 300], [316, 960]]);                                  // passa pouco: encolhe em vez de pular
assert.equal(q.length, 1); assert.ok(q[0].esc < 1 && q[0].esc * 960 <= 890.01);
assert.deepEqual(pag(cortes(1600, 890, [[0, 800], [800, 1600]])).length, 2);
assert.ok(cortes(1600, 890, [[0, 800], [800, 1600]]).every((p) => p.esc === 1));     // cabe sem encolher: não encolhe
assert.deepEqual(pag(cortes(2000, 890, [[0, 2000]])), [[0, 890], [890, 1110]]);      // maior que a página: parte
// tabela longa: linhas inteiras, sem buraco nem sobreposição, tudo cabe na folha e o cabeçalho reserva lugar nas páginas seguintes
const trs = Array.from({ length: 100 }, (_, i) => [130 + 30 * i, 160 + 30 * i]), l = cortes(3130, 890, trs, [{ y: 100, h: 30, fim: 3130 }]);
l.forEach((p, i) => { assert.equal(p.y, i ? l[i - 1].y + l[i - 1].h : 0); assert.equal(!!p.cab, i > 0); assert.ok(p.esc >= 0.8 && (p.h + (p.cab ? 30 : 0)) * p.esc <= 890.01 && (p.y + p.h - 130) % 30 === 0); });
assert.equal(l.at(-1).y + l.at(-1).h, 3130);
console.log("ok");
