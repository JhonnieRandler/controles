# Controles — Consórcio Santa Dulce

Página de entrada com o link de todos os controles da obra (mesmo visual dos controles de Dragagem e Estacas,
com tema claro/escuro compartilhado).

## Arquivos usados por todos os sites

Dragagem, Estacas, Pré-moldados e Painel Gerencial carregam daqui (`../controles/...`), sem cópia nos outros repositórios:

| Pasta | O quê |
|---|---|
| `firebase/` | configuração e funções do Firebase, login, **regras** (`firestore.rules`) e índices (`firestore.indexes.json`) |
| `js/` | janela de login, sessão, tela de acessos, uso pelo teclado, uso no celular (`celular.js`: abas embaixo, filtros, cartões, rolagem), leitor de Excel (SheetJS 0.20.3) |
| `css/` | `base.css` (cores e peças de todos) e `painel.css` (Estacas, Pré-moldados e Painel Gerencial) e `celular.css` (carregado por último nos quatro controles) |

**Ao mudar um deles:** publique este repositório **primeiro**, espere o site atualizar e só então troque a versão (`?v=...`) no
`index.html` dos outros. Um erro aqui afeta todos os sites. Os outros sites não funcionam sem este publicado.

## Acrescentar um controle

Edite `controles.js` e copie um dos blocos `{ ... }`, trocando nome, descrição, endereço e logo (ou sigla e cor, para um controle ainda sem logo). As logos ficam em `LOGOS`, no mesmo arquivo.
Depois troque o número de versão (`?v=...`) em `index.html` para o navegador não usar a lista antiga do cache.

## Publicar (GitHub Pages)

Arquivos estáticos, sem build. Publique esta pasta num repositório e ative o Pages na branch principal (pasta raiz).
