export interface CharacterSkill {
  id: string
  name: string
  description: string
  spCost: number
  cooldown: number
  type: 'damage' | 'defense' | 'heal' | 'buff' | 'wildcard' | 'debuff'
}

export interface Character {
  id: string
  name: string
  fullName: string
  role: string
  department: string
  color: string
  stats: { hp: number; atk: number; def: number; spd: number; sp: number }
  skill: CharacterSkill
  passive: string
  lore: string
  playable: boolean
  unlocked: boolean
  domains: string[]
}

export interface BossCharacter {
  id: string
  name: string
  fullName: string
  role: string
  department: string
  color: string
  stats: { hp: number; atk: number; def: number }
  skill: { name: string; description: string }
  quote: string
  lore: string
  tier: 'loja' | 'coordenador' | 'gerente' | 'diretor' | 'ceo'
}

// ============================================================
// PERSONAGENS JOGÁVEIS — Equipe de TI
// ============================================================
export const CHARACTERS: Character[] = [
  {
    id: 'lucas', name: 'GLITCH', fullName: 'Lucas Ribeiro',
    role: 'Analista de TI Pleno', department: 'TI', color: '#00e5a0',
    stats: { hp: 100, atk: 22, def: 8, spd: 85, sp: 100 },
    skill: { id: 'deploy_rapido', name: 'Deploy Rápido', description: 'Script automatizado — dano em área + stun 1.5s em todos na tela', spCost: 40, cooldown: 8000, type: 'damage' },
    passive: '3º hit do combo sempre crítico. Automatiza tudo.',
    lore: 'Analista Pleno que na prática faz de tudo. Python, Docker, FastAPI, React — se tem bug, tem solução.',
    playable: true, unlocked: true,
    domains: ['BI / Banco de Dados', 'Gestão de contratos, serviços, SLA', 'ITSM', 'Gestão de pessoas', 'ERP', 'PDV'],
  },
  {
    id: 'elton', name: 'ELTON', fullName: 'Elton Foratto',
    role: 'Especialista de TI', department: 'TI', color: '#4488ff',
    stats: { hp: 135, atk: 17, def: 16, spd: 48, sp: 80 },
    skill: { id: 'infra_lock', name: 'Infra Lock', description: 'Escudo por 5s que rebate 50% do dano recebido de volta', spCost: 35, cooldown: 10000, type: 'defense' },
    passive: '+30% HP máximo. Imune a knockback. Conhece cada cabo.',
    lore: 'Especialista de TI. Tank absoluto. Infraestrutura é território dele.',
    playable: true, unlocked: true,
    domains: ['BI / Banco de Dados', 'Infra', 'ERP'],
  },
  {
    id: 'johnny', name: 'JOHNNY', fullName: 'Johnny Oliveira',
    role: 'Especialista de BI', department: 'BI', color: '#ff9900',
    stats: { hp: 95, atk: 26, def: 9, spd: 72, sp: 110 },
    skill: { id: 'dashboard_mortal', name: 'Dashboard Mortal', description: 'Abre planilha de 500MB — crash em todos os inimigos, stun 3s', spCost: 45, cooldown: 12000, type: 'damage' },
    passive: 'Análise de dados — enxerga HP real dos inimigos antes de atacar.',
    lore: 'BI sabe de tudo. Quando o Johnny aparece com uma planilha, ninguém sai ileso.',
    playable: true, unlocked: true,
    domains: ['BI / Banco de Dados'],
  },
  {
    id: 'robert', name: 'ROBERT', fullName: 'Robert Estevan',
    role: 'Analista de TI Jr', department: 'TI', color: '#88aaff',
    stats: { hp: 110, atk: 18, def: 12, spd: 70, sp: 90 },
    skill: { id: 'suporte_tatico', name: 'Suporte Tático', description: 'Cura 35 HP (próprio ou aliado) + +20% ATK por 8s', spCost: 30, cooldown: 9000, type: 'heal' },
    passive: 'Escala o chamado — cada inimigo derrotado +2% ATK (máx 30%)',
    lore: 'Analista Jr com cabeça de pleno. Resolve antes de escalar.',
    playable: true, unlocked: true,
    domains: ['Hardware', 'ERP', 'PDV'],
  },
  {
    id: 'miguel', name: 'MIGUEL', fullName: 'Miguel Lima',
    role: 'Assistente de TI', department: 'TI', color: '#ffd600',
    stats: { hp: 90, atk: 28, def: 6, spd: 82, sp: 80 },
    skill: { id: 'dns_wild_guess', name: 'DNS Wild Guess', description: '55% crítico massivo (3x ATK). 45% falha e stun no próprio Miguel por 2s.', spCost: 25, cooldown: 6000, type: 'wildcard' },
    passive: '20% chance de ataque duplo. Alta energia, resultados imprevisíveis.',
    lore: 'Assistente de TI. Às vezes resolve antes de entender o problema. Às vezes piora.',
    playable: true, unlocked: true,
    domains: ['Hardware', 'PDV'],
  },
  {
    id: 'marcelo', name: 'MARCELO', fullName: 'Marcelo Zanfolin',
    role: 'Estagiário de TI', department: 'TI', color: '#cc88ff',
    stats: { hp: 85, atk: 20, def: 7, spd: 60, sp: 120 },
    skill: { id: 'bug_feature', name: 'Bug Feature', description: 'Converte último dano recebido em ataque (x1.5). Bug virou feature.', spCost: 20, cooldown: 7000, type: 'damage' },
    passive: '15% chance de confundir inimigo por 3s com código inesperado',
    lore: 'Estagiário dev. O código funciona. Por quê? Melhor não questionar.',
    playable: true, unlocked: true,
    domains: ['Hardware', 'PDV'],
  },
  {
    id: 'carlos', name: 'CARLOS', fullName: 'Carlos Lima',
    role: 'Gerente de TI', department: 'TI', color: '#ffd600',
    stats: { hp: 145, atk: 26, def: 19, spd: 65, sp: 100 },
    skill: { id: 'alinhamento', name: 'Reunião de Alinhamento', description: 'Buff geral — todos os aliados +40% ATK e +20% DEF por 10s', spCost: 45, cooldown: 15000, type: 'buff' },
    passive: 'Experiência de campo — imune ao 1º hit crítico por fase.',
    lore: 'Gerente de TI. Anos de campo. OP por mérito. Conhece cada loja, cada gerente difícil.',
    playable: true, unlocked: true,
    domains: ['Infra', 'Redes, Wifi, Servidores', 'Gestão de contratos, serviços, SLA', 'ITSM', 'Gestão de pessoas', 'ERP'],
  },
]

// ============================================================
// BOSSES — organizados por tier
// ============================================================
export const BOSSES: BossCharacter[] = [
  // TIER: LOJA
  { id: 'joao_gomes', name: 'João Gomes', fullName: 'João Gomes', role: 'Gerente', department: 'Loja 1 — ASP Supermercados', color: '#ff6644', tier: 'loja', stats: { hp: 110, atk: 16, def: 7 }, skill: { name: 'Fecha o Caixa', description: 'Desativa 1 botão de ataque do player por 10s' }, quote: '"O sistema travou de novo. Isso acontece toda semana!"', lore: 'Gerente da ASP Loja 1. Paciência zero pra problema de TI.' },
  { id: 'tatiane', name: 'Tatiane', fullName: 'Tatiane', role: 'Gerente', department: 'Loja 3 — ASP Paraíso', color: '#ff6644', tier: 'loja', stats: { hp: 100, atk: 15, def: 6 }, skill: { name: 'Ligação Urgente', description: 'Chama reforço — spawna 1 inimigo extra' }, quote: '"Vocês já viram isso? Tá escrito ERRO na tela. O que significa?"', lore: 'Gerente da ASP Paraíso. Liga antes de tentar resolver.' },
  { id: 'antonio_pecorari', name: 'Antonio Pecorari', fullName: 'Antonio Pecorari', role: 'Gerente', department: 'Loja 6 — Flex Valinhos', color: '#ff6644', tier: 'loja', stats: { hp: 120, atk: 18, def: 9 }, skill: { name: 'Modo Offline', description: 'Fica imune por 4s — "vou operar no manual"' }, quote: '"Antigamente a gente resolvia tudo no papel."', lore: 'Veterano das lojas. Resistente a qualquer mudança tecnológica.' },
  { id: 'cleyton', name: 'Cleyton', fullName: 'Cleyton', role: 'Gerente', department: 'Loja 5 — ASP Vinhedo', color: '#ff6644', tier: 'loja', stats: { hp: 105, atk: 17, def: 7 }, skill: { name: 'Reinstalei Tudo', description: 'Dano aleatório — pode acertar aliados também' }, quote: '"Tentei resolver aqui, aí formatei o computador do caixa."', lore: 'Iniciativa própria. Resultados imprevisíveis.' },
  { id: 'leandro', name: 'Leandro', fullName: 'Leandro', role: 'Gerente', department: 'Loja 7 — Flex Capela', color: '#ff6644', tier: 'loja', stats: { hp: 115, atk: 18, def: 8 }, skill: { name: 'Escala pro Diretor', description: 'Player fica com -20% ATK por 8s (pressão psicológica)' }, quote: '"Já falei pro Aurélio que isso tava acontecendo."', lore: 'Usa a hierarquia como arma.' },
  { id: 'eliane', name: 'Eliane', fullName: 'Eliane', role: 'Gerente', department: 'Loja 8 — Flex Itatiba', color: '#ff6644', tier: 'loja', stats: { hp: 108, atk: 14, def: 10 }, skill: { name: 'Email Urgentíssimo', description: 'Envia 5 emails simultâneos — stun por 2s' }, quote: '"Mandei e-mail, WhatsApp e liguei três vezes. Ninguém responde!"', lore: 'Mestre em comunicação multi-canal simultânea.' },
  { id: 'gerson', name: 'Gerson', fullName: 'Gerson', role: 'Gerente', department: 'Loja 10 — Flex Jaguariúna', color: '#ff6644', tier: 'loja', stats: { hp: 130, atk: 20, def: 10 }, skill: { name: 'Concentrador Travado', description: 'Desativa skill do player por 15s' }, quote: '"O sistema caiu segunda-feira. Hoje é quinta. QUINTA."', lore: 'Tem memória perfeita de cada chamado não resolvido.' },
  { id: 'rafael', name: 'Rafael', fullName: 'Rafael', role: 'Gerente', department: 'Loja 11 — Flex Zambom', color: '#ff6644', tier: 'loja', stats: { hp: 110, atk: 17, def: 8 }, skill: { name: 'Sem Internet', description: 'Reduz SPD do player em 50% por 8s' }, quote: '"A internet caiu de novo. Como vou trabalhar sem internet?!"', lore: 'A internet é o centro do universo.' },
  { id: 'paulo', name: 'Paulo', fullName: 'Paulo', role: 'Gerente', department: 'Loja 12 — Flex Sto Antonio de Posse', color: '#ff6644', tier: 'loja', stats: { hp: 105, atk: 16, def: 7 }, skill: { name: 'SLA Vencido', description: 'Aumenta próprio ATK em 40% (raiva do SLA estourado)' }, quote: '"Abri o chamado há 3 dias. 3 DIAS. Qual o SLA de vocês?"', lore: 'Monitora o SLA melhor que o próprio sistema.' },
  { id: 'ramon', name: 'Ramon', fullName: 'Ramon', role: 'Gerente', department: 'Loja 13 — Flex Pedreira', color: '#ff6644', tier: 'loja', stats: { hp: 115, atk: 19, def: 8 }, skill: { name: 'Ligar/Desligar', description: 'Reseta 20% do próprio HP uma vez' }, quote: '"Já desliguei e liguei. Já desliguei e liguei de novo. Agora não liga mais."', lore: 'O botão de power está gasto de tanto uso.' },
  { id: 'pedro_zaqueu', name: 'Pedro Zaqueu', fullName: 'Pedro Zaqueu', role: 'Gerente', department: 'Loja 202 — Enxuto Cosmópolis', color: '#ff6644', tier: 'loja', stats: { hp: 120, atk: 18, def: 9 }, skill: { name: 'Caixa Parado', description: 'Player perde SP continuamente por 10s' }, quote: '"Tem fila de 20 pessoas aqui e o caixa tá parado. Resolve AGORA."', lore: 'Urgência máxima, sempre.' },
  { id: 'luciene', name: 'Luciene Basso', fullName: 'Luciene Basso', role: 'Gerente', department: 'Loja 208 — Enxuto Campinas', color: '#ff6644', tier: 'loja', stats: { hp: 135, atk: 20, def: 12 }, skill: { name: 'Liga pro Carlos Lima', description: 'Debuff de pressão no player por 12s' }, quote: '"Já falei com o Carlos Lima e ele disse que vocês viriam hoje."', lore: 'Maior loja da rede. Tem linha direta com a gestão.' },
  { id: 'bruno', name: 'Bruno Signorette', fullName: 'Bruno Signorette', role: 'Gerente', department: 'Enxuto Aqui', color: '#ff6644', tier: 'loja', stats: { hp: 125, atk: 19, def: 10 }, skill: { name: 'Operação Contínua', description: 'Regenera 15 HP por turno' }, quote: '"Aqui não pode parar. Nunca. Resolve enquanto atendemos."', lore: 'Operação 24/7. Não aceita downtime.' },

  // TIER: COORDENADOR
  { id: 'sheylla', name: 'Sheylla', fullName: 'Sheylla', role: 'Gerente de RH', department: 'RH', color: '#ff44aa', tier: 'coordenador', stats: { hp: 160, atk: 22, def: 14 }, skill: { name: 'Admissão Urgente', description: 'Spawna 3 inimigos novatos em campo' }, quote: '"O sistema de admissão caiu no dia de integração. Tenho 15 pessoas aqui esperando."', lore: 'O sistema cai sempre no pior momento possível.' },
  { id: 'ludmilla', name: 'Ludmilla Vieira', fullName: 'Ludmilla Vieira', role: 'Coordenadora de RH', department: 'RH', color: '#ff44aa', tier: 'coordenador', stats: { hp: 145, atk: 19, def: 13 }, skill: { name: 'Folha de Ponto', description: 'Reduz ATK do player em 30%' }, quote: '"A integração com o ponto eletrônico não está funcionando. Folha fecha amanhã."', lore: 'Nunca tem problema até ser véspera de fechamento.' },
  { id: 'carina', name: 'Carina Oliveira', fullName: 'Carina Oliveira', role: 'Coordenadora de DP', department: 'DP', color: '#ff44aa', tier: 'coordenador', stats: { hp: 150, atk: 20, def: 14 }, skill: { name: 'Folha de Pagamento', description: 'Stun geral por 3s' }, quote: '"Hoje é processamento da folha. O sistema travou. Não aceito desculpa."', lore: 'Dia de folha é sagrado. TI sabe disso.' },
  { id: 'cristina', name: 'Cristina Pacheco', fullName: 'Cristina Pacheco', role: 'Coordenadora Financeiro', department: 'Financeiro', color: '#ff9900', tier: 'coordenador', stats: { hp: 155, atk: 21, def: 15 }, skill: { name: 'Conciliação Bancária', description: 'Drena 20 SP do player por 8s' }, quote: '"O sistema financeiro está com erro de conciliação desde ontem."', lore: 'Números não fecham = problema de TI, sempre.' },
  { id: 'rosemar', name: 'Rosemar Vilas', fullName: 'Rosemar Vilas', role: 'Coordenadora Recebimento/Fiscal', department: 'Fiscal', color: '#ff9900', tier: 'coordenador', stats: { hp: 145, atk: 20, def: 13 }, skill: { name: 'NF Pendente', description: 'Acumula dano — cada segundo sem resolver aumenta o ataque' }, quote: '"Tenho 200 notas fiscais para lançar e o sistema não abre o XML."', lore: 'Nota fiscal pendente é assunto sério.' },
  { id: 'gabriella', name: 'Gabriella Angelo', fullName: 'Gabriella Angelo', role: 'Coordenadora de Marketing', department: 'Marketing', color: '#ff44ff', tier: 'coordenador', stats: { hp: 140, atk: 19, def: 12 }, skill: { name: 'Arte da Campanha', description: 'Arquivo de 4GB trava o servidor — stun por 2s' }, quote: '"O servidor de arquivos está lento e preciso subir a arte da campanha agora."', lore: 'Arte do tamanho de um banco de dados.' },
  { id: 'fernanda', name: 'Fernanda Correia', fullName: 'Fernanda Correia', role: 'Coordenadora Nutrição', department: 'Nutrição', color: '#44bb66', tier: 'coordenador', stats: { hp: 135, atk: 17, def: 12 }, skill: { name: 'Vigilância Sanitária', description: 'Debuff de velocidade por 10s' }, quote: '"O sistema de rotulagem parou. Tem auditoria da Vigilância amanhã."', lore: 'Auditoria da Vigilância Sanitária: prazo improrrogável.' },
  { id: 'patricia', name: 'Patricia Takata', fullName: 'Patricia Takata', role: 'Coordenadora de Importação', department: 'Importação', color: '#44bb66', tier: 'coordenador', stats: { hp: 150, atk: 22, def: 13 }, skill: { name: 'Carga no Porto', description: 'Ataque de área — carga parada = prejuízo por segundo' }, quote: '"O sistema de desembaraço não conecta. Tenho carga retida no porto."', lore: 'Carga parada no porto: cada hora custa dinheiro real.' },
  { id: 'ester', name: 'Ester Reis', fullName: 'Ester Reis', role: 'Coordenadora Segurança do Trabalho', department: 'Seg. Trabalho', color: '#ffaa00', tier: 'coordenador', stats: { hp: 140, atk: 18, def: 14 }, skill: { name: 'NR-12', description: 'Para tudo — nenhuma ação até resolver' }, quote: '"O sistema de gestão de acidentes não registra. É item de auditoria do MTE."', lore: 'Conformidade não é opcional.' },

  // TIER: GERENTE
  { id: 'eduardo', name: 'Eduardo Gisbert', fullName: 'Eduardo Gisbert', role: 'Gerente de Controladoria', department: 'Controladoria', color: '#ff7700', tier: 'gerente', stats: { hp: 200, atk: 26, def: 18 }, skill: { name: 'Fechamento Contábil', description: 'Ataque em área + reduz HP máximo do player por 20s' }, quote: '"O ERP travou no fechamento. Resposta do conselho é amanhã às 8h."', lore: 'O fechamento contábil não espera ninguém.' },
  { id: 'reginaldo_s', name: 'Reginaldo Simionato', fullName: 'Reginaldo Simionato', role: 'Coordenador de Pricing', department: 'Pricing', color: '#ff7700', tier: 'gerente', stats: { hp: 185, atk: 24, def: 16 }, skill: { name: 'Preço Errado', description: 'Inverte ATK e DEF do player por 12s' }, quote: '"O sistema de preços está mostrando valor errado em 200 produtos. AGORA."', lore: 'Preço errado na gôndola = prejuízo + fiscalização.' },
  { id: 'rodrigo', name: 'Rodrigo Cieta', fullName: 'Rodrigo Cieta', role: 'Gerente Multi-Área', department: 'Operações', color: '#ff7700', tier: 'gerente', stats: { hp: 220, atk: 28, def: 20 }, skill: { name: 'Multi-Departamento', description: 'Chama 4 mini-bosses simultâneos (um de cada área)' }, quote: '"Tenho 4 setores com problema. Nutrição, CD, Prevenção e Seg. do Trabalho. Tudo hoje."', lore: 'Gerente de 4 áreas. 4 vezes mais problemas.' },
  { id: 'priscila_m', name: 'Priscila Medeiros', fullName: 'Priscila Medeiros', role: 'Gerente de Prevenção de Lucro', department: 'Prevenção', color: '#ff7700', tier: 'gerente', stats: { hp: 195, atk: 25, def: 18 }, skill: { name: 'Perda de Inventário', description: 'Drena 30% do HP atual do player' }, quote: '"As câmeras e o sistema de inventário estão offline. Não posso controlar perdas assim."', lore: 'Câmera offline = prejuízo sem controle.' },
  { id: 'doane', name: 'Doane Moda', fullName: 'Doane Moda', role: 'Gerente de Marketing', department: 'Marketing', color: '#ff44ff', tier: 'gerente', stats: { hp: 185, atk: 23, def: 15 }, skill: { name: 'Campanha no Ar', description: 'Todos os inimigos em campo +25% ATK' }, quote: '"A campanha vai ao ar em 2 horas e o site está fora. Isso é inaceitável."', lore: 'Campanha não espera. Servidor sim.' },
  { id: 'daniel_m', name: 'Daniel', fullName: 'Daniel', role: 'Gerente de Manutenção', department: 'Manutenção', color: '#ff7700', tier: 'gerente', stats: { hp: 190, atk: 24, def: 19 }, skill: { name: 'Obra em Andamento', description: 'Bloqueia metade do cenário por 10s' }, quote: '"A reforma da loja cortou o cabo de rede. Precisava de um plano B de TI."', lore: 'Reforma e TI nunca se comunicam antes.' },

  // TIER: DIRETOR
  { id: 'carlos_neto', name: 'Carlos Neto', fullName: 'Carlos Neto', role: 'Diretor de Expansão', department: 'Diretoria', color: '#cc2200', tier: 'diretor', stats: { hp: 300, atk: 32, def: 22 }, skill: { name: 'Nova Loja', description: 'Spawna fase nova no meio da batalha' }, quote: '"Abrimos mais uma loja. Precisamos de toda a infraestrutura de TI em 3 dias."', lore: 'A empresa cresce. A equipe de TI não.' },
  { id: 'junior_pavan', name: 'Junior Pavan', fullName: 'Junior Pavan', role: 'Diretor Administrativo', department: 'Diretoria', color: '#cc2200', tier: 'diretor', stats: { hp: 280, atk: 28, def: 24 }, skill: { name: 'Corte de Orçamento', description: 'Reduz HP máximo e SP máximo do player em 25% por 20s' }, quote: '"Precisamos reduzir os custos de TI. Que investimentos podemos cortar?"', lore: 'O orçamento de TI é sempre o primeiro a cortar.' },
  { id: 'amilcar', name: 'Amilcar Pavan', fullName: 'Amilcar Pavan', role: 'Diretor de Marketing', department: 'Diretoria', color: '#cc2200', tier: 'diretor', stats: { hp: 290, atk: 30, def: 20 }, skill: { name: 'Rebranding Total', description: 'Muda as cores e controles do player por 15s' }, quote: '"Vamos relançar todas as marcas. O novo e-commerce entra junto."', lore: 'Rebranding significa refazer tudo de TI junto.' },
  { id: 'aurelio', name: 'Aurélio Pavan', fullName: 'Aurélio Pavan', role: 'Diretor Financeiro', department: 'Diretoria', color: '#cc2200', tier: 'diretor', stats: { hp: 320, atk: 34, def: 25 }, skill: { name: 'Relatório pra Ontem', description: 'Reseta 25% do HP ao ser derrotado uma vez' }, quote: '"Preciso do relatório consolidado de todos os sistemas. Para ontem. Com gráficos."', lore: 'Prazo de ontem para o relatório de hoje.' },

  // TIER: CEO
  {
    id: 'alessander', name: 'ALESSANDER', fullName: 'Alessander Stella',
    role: 'CEO', department: 'Presidência', color: '#ff0044', tier: 'ceo',
    stats: { hp: 500, atk: 42, def: 30 },
    skill: { name: 'Visão Estratégica', description: 'Muda o objetivo da batalha no meio do combate' },
    quote: '"Quero que a TI seja protagonista da transformação digital do Grupo Uni-X. Até sexta."',
    lore: 'CEO do Grupo Uni-X. Visão de longo prazo, prazo de curto prazo. Boss final absoluto.',
  },
]

export const getCharacter = (id: string) => CHARACTERS.find(c => c.id === id)
export const getBoss = (id: string) => BOSSES.find(b => b.id === id)
export const getBossesByTier = (tier: BossCharacter['tier']) => BOSSES.filter(b => b.tier === tier)
