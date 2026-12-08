// Checklist de diligências mínimas por natureza, com a base legal ou normativa.
// Bases conferidas em 08/12/2026: CPP (Planalto / CPP comentado), art. 158-B conforme Manual de Cadeia de Custódia da PCES (2021),
// cronotacógrafo conforme Inmetro (Res. CONTRAN 912/2022) e Res. CONTRAN 938/2022 (requisitos técnicos).
// "mod": módulo da natureza que ativa o item ('*' = todos os locais).
export const DILIGENCIAS = [
  { id: 'D01', mod: '*', texto: 'Registrar quem preservou o local, a viatura e quem entrou primeiro na cena', base: 'POP SENASP 6.01 e 6.02, check-list itens 14, 20 e 21' },
  { id: 'D02', mod: '*', texto: 'Registrar as alterações do estado das coisas e discutir suas consequências na dinâmica', base: 'CPP art. 169, parágrafo único' },
  { id: 'D03', mod: '*', texto: 'Descrever minuciosamente o que foi examinado', base: 'CPP art. 160' },
  { id: 'D04', mod: '*', texto: 'Vestígios: reconhecer, isolar, fixar, coletar e acondicionar individualmente', base: 'CPP art. 158-B, I a V' },
  { id: 'D05', mod: '*', texto: 'Registrar lacre e destino de cada vestígio coletado (transporte e recebimento documentados)', base: 'CPP art. 158-B, VI e VII; art. 158-D' },
  { id: 'D06', mod: ['CompVida', 'CompTransito'], texto: 'Com cadáver: fotografá-lo na posição em que foi encontrado, com as lesões externas e os vestígios', base: 'CPP art. 164' },
  { id: 'D07', mod: ['CompVida', 'CompTransito'], texto: 'Com cadáver: esquema ou desenho das lesões, quando possível', base: 'CPP art. 165' },
  { id: 'D08', mod: ['CompVida', 'CompPatrimonio'], texto: 'Instrumentos empregados: examinar natureza e eficiência, ou encaminhar para exame', base: 'CPP art. 175' },
  { id: 'D09', mod: ['CompPatrimonio'], texto: 'Rompimento de obstáculo ou escalada: descrever os vestígios, indicar instrumentos, meios e época', base: 'CPP art. 171' },
  { id: 'D10', mod: ['CompIncendio'], texto: 'Verificar causa, lugar de início, perigo resultante, extensão do dano e valor', base: 'CPP art. 173' },
  { id: 'D11', mod: ['CompTransito'], texto: 'Verificar cronotacógrafo nos veículos obrigados e recolher o disco ou os dados', base: 'CTB art. 105, II; Res. CONTRAN 912/2022 e 938/2022' },
  { id: 'D12', mod: ['CompTransito'], texto: 'Registrar se o condutor sobrevivente foi submetido a teste de alcoolemia', base: 'CTB art. 277; Res. CONTRAN 432/2013' },
  { id: 'D13', mod: ['CompTrabalho'], texto: 'Verificar proteções, dispositivo de parada de emergência e EPIs exigidos para a atividade', base: 'NR-12 (máquinas), NR-35 (altura), NR-10 (eletricidade), conforme o caso' },
];

export function diligenciasDo(modTables) {
  return DILIGENCIAS.filter((d) => d.mod === '*' || d.mod.some((m) => modTables.includes(m)));
}
