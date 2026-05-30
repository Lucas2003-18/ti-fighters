export interface ProjectStage {
  name: string
  description: string
  bossId: string // ID from BOSSES or a generic enemy
  rewardXP: number
}

export interface Project {
  id: string
  name: string
  description: string
  type: 'dungeon' | 'achievement' | 'powerup'
  status: 'em_andamento' | 'concluido'
  stages?: ProjectStage[]
  reward?: {
    type: 'xp' | 'powerup' | 'achievement'
    value: string
  }
}

export const PROJECTS: Project[] = [
  {
    id: 'central_empregos',
    name: 'Central de Empregos',
    description: 'Portal de vagas unificado para o grupo. Múltiplas integrações e prazos apertados.',
    type: 'dungeon',
    status: 'em_andamento',
    stages: [
      { name: 'Definição de Escopo', description: 'Reunião infinita com RH', bossId: 'sheylla', rewardXP: 100 },
      { name: 'Desenvolvimento Backend', description: 'Luta contra APIs instáveis', bossId: 'enemy-boss', rewardXP: 200 },
      { name: 'Homologação', description: 'O teste final com usuários reais', bossId: 'alessander', rewardXP: 500 },
    ]
  },
  {
    id: 'nf_automacao',
    name: 'Automação de NF',
    description: 'Sistema automático de captura e lançamento de notas fiscais.',
    type: 'dungeon',
    status: 'em_andamento',
    stages: [
      { name: 'Mapeamento Fiscal', description: 'Entender as regras de cada estado', bossId: 'rosemar', rewardXP: 150 },
      { name: 'Integração Prefeitura', description: 'Batalha contra o webservice da prefeitura', bossId: 'enemy-boss', rewardXP: 250 },
    ]
  },
  {
    id: 'hub_xixica',
    name: 'Hub / Xixica Bot',
    description: 'Ferramentas de infraestrutura que automatizam o suporte.',
    type: 'powerup',
    status: 'concluido',
    reward: {
      type: 'powerup',
      value: 'Xixica Scan: Revela HP e fraquezas de todos os inimigos'
    }
  }
]

export const getProject = (id: string) => PROJECTS.find(p => p.id === id)
export const getProjectsByType = (type: Project['type']) => PROJECTS.filter(p => p.type === type)
