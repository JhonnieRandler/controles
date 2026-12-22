/* Lista dos controles mostrados na página.
   Para acrescentar um controle novo, copie um bloco { ... }, troque os textos e o endereço, e publique.
   A ordem aqui é a ordem dos cartões na tela.
     nome      título do cartão
     descricao uma ou duas linhas sobre o que o controle mostra
     url       endereço publicado (GitHub Pages)
     logo      desenho do ícone (uma das chaves de LOGOS abaixo); sem logo, o ícone mostra a sigla
     sigla     até 2 letras no ícone do cartão (quando não há logo)
     cor       cor do ícone com sigla (opcional; padrão = azul do tema)
     gerencial (opcional) só aparece para quem tem a marcação "Painel Gerencial" na lista de acessos;
               a página do controle continua barrando os demais por conta própria                        */

/* Logos (o mesmo selo em todos; as cores seguem o tema pelo CSS: .lf fundo, .li desenho, .ll/.la traços).
   São os mesmos desenhos de img/logo.svg de cada controle. */
window.LOGOS = {
  // sigla oficial do consórcio (traçado de LOGO CSD/CSD_SIGLA.pdf): C em amarelo/verde e o resto na cor do desenho
  csd: `<rect class="lf" width="64" height="64" rx="14"/><g transform="matrix(0.09466 0 0 0.09466 -7.848 3.825)"><path class="li" d="M618.87 343.86C632.65 343.86 641.03 343.30 644.01 342.18C662.39 335.60 671.58 320.70 671.58 297.48C671.58 279.10 664.37 265.76 649.97 257.44C644.63 254.33 638.61 252.78 631.91 252.78L578.45 252.78L578.45 331.38C578.45 337.21 584.10 341.00 595.40 342.74C600.12 343.48 607.94 343.86 618.87 343.86M695.60 297.48C695.60 321.20 687.90 338.21 672.51 348.51C659.72 356.95 640.85 361.18 615.89 361.18L572.31 361.18C568.46 361.18 562.93 360.62 555.73 359.50C545.43 357.76 537.79 355.09 532.82 351.49C526.37 346.65 523.14 339.57 523.14 330.26L523.14 233.79L615.89 233.79C640.72 233.79 659.53 238.07 672.32 246.64C687.84 256.94 695.60 273.89 695.60 297.48"/><path class="li" d="M503.86 252.41L503.86 233.79C481.76 231.67 459.54 230.62 437.19 230.62C430.23 230.62 412.79 231.12 384.85 232.11C352.57 233.23 336.43 243.35 336.43 262.47L336.43 273.83C336.43 285.50 341.95 293.76 353.01 298.60C360.08 301.83 370.70 303.75 384.85 304.37L419.12 305.86C435.76 306.61 444.08 311.70 444.08 321.13L444.08 328.58C444.08 334.42 441.35 338.52 435.88 340.88C432.78 342.12 427.44 343.11 419.87 343.86C406.95 344.97 393.92 345.53 380.76 345.53C364.24 345.53 349.47 344.54 336.43 342.55L336.43 361.18C358.66 363.04 381.13 363.97 403.85 363.97C410.93 363.97 428.25 363.47 455.81 362.48C488.09 361.36 504.24 351.24 504.24 332.12L504.24 319.08C504.24 310.15 501.32 303.38 495.48 298.78C490.89 295.06 483.81 292.33 474.25 290.59C467.17 289.35 461.03 288.66 455.81 288.54C447.49 288.42 434.95 288.17 418.19 287.80C402.05 287.30 393.98 282.27 393.98 272.71L393.98 265.26C393.98 259.42 396.90 255.33 402.73 252.97C406.09 251.48 411.49 250.49 418.94 249.99C424.15 249.62 436.63 249.43 456.37 249.43C475.00 249.43 490.83 250.42 503.86 252.41"/><path fill="#7cbf6a" d="M233.65 340.78C216.73 337.10 200.01 329.38 186.87 318.42C181.93 314.29 177.49 309.71 173.74 304.70C170.35 300.18 167.53 295.31 165.41 290.13C160.84 279.00 160.60 265.83 163.13 252.54C163.33 252.36 163.52 252.18 163.72 252.00C170.17 246.32 178.10 242.29 187.94 238.65L188.20 238.56C188.33 258.37 196.96 276.11 207.64 283.60C206.53 288.45 206.29 292.58 206.29 297.55C206.29 317.03 211.99 329.09 225.51 337.02C227.94 338.45 230.65 339.69 233.65 340.78" fill-rule="evenodd"/><path class="li" d="M316.21 361.61L316.21 346.23C315.62 346.34 315.04 346.45 314.46 346.56C314.08 346.62 313.69 346.69 313.31 346.76C312.75 346.86 312.19 346.95 311.62 347.04C311.18 347.12 310.74 347.19 310.30 347.26C309.79 347.34 309.27 347.41 308.76 347.49C308.22 347.57 307.68 347.65 307.14 347.72C306.74 347.78 306.33 347.83 305.93 347.88C305.30 347.97 304.68 348.04 304.05 348.12L303.00 348.24C302.29 348.33 301.58 348.40 300.87 348.48L300.12 348.55C299.32 348.63 298.52 348.70 297.71 348.77L297.17 348.82C296.28 348.89 295.40 348.96 294.51 349.02L294.16 349.04C293.24 349.10 292.32 349.15 291.40 349.20L291.10 349.22C290.14 349.26 289.17 349.30 288.21 349.34L288.06 349.34C287.05 349.37 286.05 349.40 285.04 349.42L284.92 349.42C283.89 349.44 282.86 349.44 281.82 349.44C280.79 349.44 279.75 349.44 278.73 349.42L278.60 349.42C277.60 349.40 276.60 349.38 275.61 349.34L275.44 349.34C274.48 349.30 273.53 349.26 272.57 349.22L272.21 349.20C271.33 349.15 270.44 349.10 269.56 349.04L269.02 349.01C268.21 348.95 267.42 348.89 266.62 348.83L265.82 348.76C265.10 348.70 264.38 348.63 263.67 348.56L262.65 348.46C262.01 348.40 261.37 348.33 260.73 348.25C260.30 348.21 259.87 348.15 259.44 348.10C258.92 348.04 258.40 347.97 257.89 347.91C257.39 347.84 256.89 347.77 256.39 347.71C255.92 347.64 255.45 347.57 254.98 347.50C254.44 347.43 253.91 347.34 253.37 347.26L253.36 347.26C245.60 346.39 239.77 344.82 234.06 342.75L234.05 342.74C197.25 334.49 153.49 305.36 159.97 261.12L160.03 260.70C160.11 260.21 160.20 259.71 160.29 259.22C160.33 259.00 160.37 258.79 160.42 258.57C160.50 258.15 160.59 257.72 160.69 257.29C160.75 257.02 160.82 256.74 160.88 256.47C160.97 256.10 161.07 255.73 161.16 255.36C161.24 255.06 161.33 254.76 161.41 254.45C161.50 254.12 161.60 253.79 161.70 253.46C154.45 260.13 149.76 269.48 147.62 281.50C146.73 286.52 146.29 292.01 146.29 297.96C146.29 318.56 151.62 333.57 162.29 343.00C180.16 358.76 211.05 366.63 254.98 366.63C275.57 366.63 295.98 364.96 316.21 361.61"/><path fill="#fdb913" d="M209.23 232.70C222.97 229.98 238.96 228.64 257.20 228.64C277.80 228.64 295.94 229.71 316.17 233.06L316.17 252.05C302.64 248.32 290.14 247.07 274.13 247.07C254.06 247.07 238.79 249.84 228.38 255.48C228.51 255.58 227.42 256.10 227.27 256.19C217.49 261.93 210.94 269.29 208.23 281.08C207.08 280.20 205.96 279.29 204.90 278.35C201.24 275.11 198.64 270.48 196.48 266.18C192.69 258.68 190.71 250.27 190.35 238.31C196.38 236.10 201.93 234.14 209.23 232.70" fill-rule="evenodd"/></g>`,
  dragagem: `<rect class="lf" width="64" height="64" rx="14"/><path class="ll" d="M7 33 q3.5 -2.5 7 0 t7 0 t7 0 t7 0 t7 0 t7 0 t7 0" fill="none" stroke-width="2.2" stroke-opacity=".7" stroke-linecap="round"/><path class="ll" d="M8 45 H35 L39.5 53 H52.5 L57 45" fill="none" stroke-width="2" stroke-opacity=".7" stroke-dasharray="3 2.5" stroke-linejoin="round"/><g class="li"><rect x="11" y="12" width="12" height="8" rx="1.5"/><path d="M7 19 H38 L35 27 H10 Z"/><rect x="43" y="38" width="6" height="3" rx="1"/><path d="M40 42 H45.2 V51 Q40 50.5 40 42 Z"/><path d="M46.8 42 H52 Q52 50.5 46.8 51 Z"/></g><path class="la" d="M19 15 L46 6" stroke-width="3.2" stroke-linecap="round"/><path class="la" d="M46 6 V38" stroke-width="1.6"/>`,
  gerencial: `<rect class="lf" width="64" height="64" rx="14"/><path class="ll" d="M8 50 H56" stroke-width="2" stroke-opacity=".7" stroke-dasharray="3 2.5"/><g class="li"><rect x="11" y="36" width="8" height="12" rx="1.5"/><rect x="23" y="28" width="8" height="20" rx="1.5"/><rect x="35" y="21" width="8" height="27" rx="1.5"/><rect x="47" y="13" width="8" height="35" rx="1.5"/></g>`,
  premoldados: `<rect class="lf" width="64" height="64" rx="14"/><g class="li"><rect x="8" y="14" width="22" height="7" rx="1.5"/><rect x="34" y="14" width="22" height="7" rx="1.5"/><rect x="10" y="23" width="44" height="6" rx="1.5"/><rect x="15" y="31" width="6" height="22" rx="1.5"/><rect x="43" y="31" width="6" height="22" rx="1.5"/></g><path class="ll" d="M8 46 H56" stroke-width="2" stroke-opacity=".7" stroke-dasharray="3 2.5"/>`,
  estacas: `<rect class="lf" width="64" height="64" rx="14"/><path class="ll" d="M7 33 q3.5 -2.5 7 0 t7 0 t7 0 t7 0 t7 0 t7 0 t7 0" fill="none" stroke-width="2.2" stroke-opacity=".7" stroke-linecap="round"/><path class="ll" d="M8 46 H56" stroke-width="2" stroke-opacity=".7" stroke-dasharray="3 2.5"/><g class="li"><rect x="9" y="13" width="46" height="8" rx="2"/><rect x="14" y="20" width="6" height="34" rx="1.5"/><rect x="29" y="20" width="6" height="34" rx="1.5"/><rect x="44" y="20" width="6" height="34" rx="1.5"/></g>`,
};
const svgLogo = (k, cls) => `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true">${window.LOGOS[k]}</svg>`;

window.CONTROLES = [
  {
    nome: "Controle de Dragagem",
    descricao: "Ciclos dos batelões, volume dragado e ajustado pela batimetria, avanço contra o cronograma e mapa de quadrantes.",
    url: "https://jhonnierandler.github.io/controle-dragagem/",
    logo: "dragagem",
    sigla: "Dr",
    cor: "#2370cd",
  },
  {
    nome: "Controle de Estacas",
    descricao: "Cravação das estacas, apontamentos, avanço por bloco e vista 3D.",
    url: "https://jhonnierandler.github.io/controle-estacas/",
    logo: "estacas",
    sigla: "Es",
    cor: "#e08a3c",
  },
  {
    nome: "Controle de Pré-moldados",
    descricao: "Fabricação das peças da laje (capitéis, vigas e lajes): concretadas por tipo e segmento contra os desenhos de arranjo.",
    url: "https://jhonnierandler.github.io/controle-pre-moldados/",
    logo: "premoldados",
    sigla: "Pm",
  },
  {
    nome: "Painel Gerencial",
    descricao: "Relatório gerencial da obra: curvas, programação, financeiro, efetivo e análise do cronograma.",
    url: "https://jhonnierandler.github.io/painel-gerencial/",
    logo: "gerencial",
    sigla: "Pg",
    gerencial: true,
  },
];
