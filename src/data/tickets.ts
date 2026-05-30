export type TicketPriority = 'baixa' | 'normal' | 'alta' | 'critica'

export interface Ticket {
  id: string
  number: string
  title: string
  description: string
  priority: TicketPriority
  openedBy: string
  location: string
  boss: {
    name: string
    title: string
    hp: number
    atk: number
    def: number
    skill: string
    quote: string
    bossId: string   // matches id in BOSSES array
  }
  environment: 'escritorio' | 'enxuto' | 'flex' | 'asp' | 'datacenter' | 'sede'
  diagnosticQuestion?: {
    question: string
    options: string[]
    correctIndex: number
    hintOnFail: string
  }
}

export const TICKETS: Ticket[] = [
  // ── HUB — Tutorial ──────────────────────────────────────────────────────
  {
    id:          'tutorial',
    number:      'HUB-000',
    title:       'Onboarding — bem-vindo ao suporte',
    description: 'Hora de conhecer o escritório e aprender os controles antes de encarar os chamados.',
    priority:    'baixa',
    openedBy:    'Carlos Lima',
    location:    'Escritório TI — Campinas',
    boss: {
      name:   'Impressora Zumbi',
      title:  'Hardware Hostil',
      hp:     40, atk: 8, def: 2,
      skill:  'Papel Jam — stun por 1s',
      quote:  '"PAPEL PRESO. PAPEL PRESO. PAPEL PRESO."',
      bossId: 'enemy-boss',
    },
    environment: 'escritorio',
  },

  // ── F-01 — ASP Loja 1 — João Gomes ──────────────────────────────────────
  {
    id:          'f01_asp_joao_gomes',
    number:      '#4521',
    title:       '"Sistema travou de novo — caixa parado!"',
    description: 'Gerente da ASP Loja 1 reporta que o PDV principal travou às 11h e ainda não voltou. Dois caixas offline, fila acumulando. Situação crítica — segunda vez na semana.',
    priority:    'critica',
    openedBy:    'João Gomes — Gerente ASP Loja 1',
    location:    'Loja ASP 1 — Campinas',
    boss: {
      name:   'João Gomes',
      title:  'Gerente ASP Loja 1',
      hp:     110, atk: 16, def: 7,
      skill:  'Fecha o Caixa — desativa ataque do player por 10s',
      quote:  '"O sistema travou de novo. Isso acontece toda semana!"',
      bossId: 'joao_gomes',
    },
    environment: 'asp',
    diagnosticQuestion: {
      question:     'PDV Arius travado, concentrador sem resposta. O que fazer primeiro?',
      options: [
        'Formatar o computador do caixa',
        'SSH retag@[IP_LOJA] → reiniciar serviço em /posnet',
        'Ligar pro fornecedor Scanntech diretamente',
        'Deixar no modo offline por hoje',
      ],
      correctIndex: 1,
      hintOnFail:   'SSH retag, diretório /posnet — tá no POP TI-PDV-001',
    },
  },

  // ── F-02 — Enxuto — Nota Fiscal ──────────────────────────────────────────
  {
    id:          'f02_enxuto_nf',
    number:      '#4421',
    title:       '"Não consigo emitir nota fiscal"',
    description: 'Gerente da Loja Enxuto Cosmópolis reporta que o sistema PDV está travado e não emite NF desde as 14h. Caixas parados. Movimento do dia comprometido.',
    priority:    'critica',
    openedBy:    'Gerente Enxuto Cosmópolis',
    location:    'Loja Enxuto — Cosmópolis',
    boss: {
      name:   'Pedro Zaqueu',
      title:  'Gerente Enxuto Cosmópolis',
      hp:     120, atk: 18, def: 9,
      skill:  'Caixa Parado — player perde SP continuamente por 10s',
      quote:  '"Tem fila de 20 pessoas aqui e o caixa tá parado. Resolve AGORA."',
      bossId: 'pedro_zaqueu',
    },
    environment: 'enxuto',
    diagnosticQuestion: {
      question:     'O PDV Arius não emite NF. Qual a primeira ação?',
      options: [
        'Reiniciar o concentrador Arius na loja',
        'Verificar conectividade com servidor 10.1.1.80',
        'Formatar a máquina do caixa',
        'Ligar pro fornecedor Scanntech',
      ],
      correctIndex: 1,
      hintOnFail:   'Sempre verifica a rede antes de mexer no hardware, né...',
    },
  },

  // ── F-03 — Flex — Sistema de ponto ───────────────────────────────────────
  {
    id:          'f03_flex_ponto',
    number:      '#4488',
    title:       '"Sistema de ponto não abre"',
    description: 'Loja Flex Valinhos com sistema de ponto eletrônico offline. Funcionários sem bater ponto desde a manhã. RH já ligou cobrando.',
    priority:    'alta',
    openedBy:    'Antonio Pecorari — Gerente Flex Valinhos',
    location:    'Loja Flex Valinhos',
    boss: {
      name:   'Antonio Pecorari',
      title:  'Gerente Flex Valinhos',
      hp:     120, atk: 18, def: 9,
      skill:  'Modo Offline — imune por 4s',
      quote:  '"Antigamente a gente resolvia tudo no papel."',
      bossId: 'antonio_pecorari',
    },
    environment: 'flex',
    diagnosticQuestion: {
      question:     'Sistema de ponto offline. O que verificar primeiro?',
      options: [
        'Reinstalar o software de ponto',
        'Verificar se o serviço AD está respondendo (10.1.1.14)',
        'Trocar o computador do ponto',
        'Pedir pra funcionário usar papel por hoje',
      ],
      correctIndex: 1,
      hintOnFail:   'Sistema de ponto depende de autenticação AD...',
    },
  },

  // ── F-04 — Datacenter — Webhook ─────────────────────────────────────────
  {
    id:          'f04_dns_webhook',
    number:      '#4537',
    title:       '"Bot não recebe mensagens do WhatsApp"',
    description: 'Webhook Evolution API não recebe em produção. DNS filtering no 10.1.1.80 suspeito.',
    priority:    'critica',
    openedBy:    'Lucas "Glitch" — próprio chamado',
    location:    'Servidor 10.1.1.80 — Datacenter',
    boss: {
      name:   'DNS Filter Daemon',
      title:  'Guardião do Firewall',
      hp:     160, atk: 24, def: 16,
      skill:  'Block All Cloudflare — anula próximo ataque do player',
      quote:  '"trycloudflare.com? BLOQUEADO. Tudo BLOQUEADO."',
      bossId: 'enemy-boss',
    },
    environment: 'datacenter',
    diagnosticQuestion: {
      question:     'Webhook não recebe. DNS filtering suspeito. O que testar?',
      options: [
        'Reiniciar a Evolution API no Docker',
        'Testar curl no trycloudflare.com direto do servidor 10.1.1.80',
        'Mudar a porta do webhook',
        'Recriar o container do FastAPI',
      ],
      correctIndex: 1,
      hintOnFail:   'Precisa confirmar se é o servidor que bloqueia antes de qualquer outra coisa',
    },
  },

  // ── F-10 — Sede — Diretor Aurélio ────────────────────────────────────────
  {
    id:          'f10_boss_aurelio',
    number:      '#9999',
    title:       '"Quero um relatório completo de todos os sistemas"',
    description: 'Diretor Aurélio solicitou relatório executivo de todos os sistemas TI. Prazo: ontem.',
    priority:    'critica',
    openedBy:    'Aurélio Pavan — Diretor Financeiro',
    location:    'Sede Corporativa',
    boss: {
      name:   'Aurélio Pavan',
      title:  'Diretor Financeiro',
      hp:     320, atk: 34, def: 25,
      skill:  'Relatório pra Ontem — reseta 25% HP ao ser derrotado uma vez',
      quote:  '"Preciso disso para ontem. Com gráficos."',
      bossId: 'aurelio',
    },
    environment: 'sede',
  },

  // ── SECRET — Acelerato Supremo ───────────────────────────────────────────
  {
    id:          'secret_acelerato',
    number:      '#0001',
    title:       '"Sistema não responde"',
    description: 'O próprio Acelerato enviou um ticket reportando que o sistema não responde. Irônico. Assustador.',
    priority:    'critica',
    openedBy:    'Acelerato System',
    location:    'Sala dos Servidores — Nível Secreto',
    boss: {
      name:   'Acelerato Supremo',
      title:  'Boss Secreto Final',
      hp:     400, atk: 40, def: 30,
      skill:  'SLA Breach — dano massivo em área + 3 tickets novos',
      quote:  '"TICKET EXPIRADO. AVALIAÇÃO PENDENTE. TICKET EXPIRADO."',
      bossId: 'enemy-boss',
    },
    environment: 'datacenter',
  },
]

export const getTicket = (id: string) => TICKETS.find(t => t.id === id)
