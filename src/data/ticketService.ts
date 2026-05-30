import { TICKETS, type Ticket } from './tickets'
export type { Ticket }

const DYNAMIC_TICKETS_KEY = 'ti_fighters_dynamic_tickets'

export interface DynamicTicket extends Omit<Ticket, 'boss' | 'environment'> {
  status: 'aberto' | 'resolvendo' | 'resolvido'
  type: 'incident' | 'request' | 'project_task'
  realId: string 
  number: string // Sync with Ticket interface
}

class TicketService {
  private dynamicTickets: DynamicTicket[] = []

  constructor() {
    this.load()
    if (this.dynamicTickets.length === 0) {
      this.seed()
    }
  }

  private seed() {
    const initialData: Omit<DynamicTicket, 'id' | 'number'>[] = [
      { realId: '41240', title: 'Selo de Segurança Balança', priority: 'normal', openedBy: 'Gerente Loja 1', location: 'Loja 1 - ASP Supermercados', description: 'Balança do açougue com selo rompido, impossibilitando venda.', status: 'aberto', type: 'incident' },
      { realId: '41235', title: 'Impressora não imprime cupom', priority: 'alta', openedBy: 'Caixa 04', location: 'Loja 3 - ASP Paraíso', description: 'Impressora térmica parou no meio da venda. Reiniciada mas sem sucesso.', status: 'aberto', type: 'incident' },
      { realId: '41220', title: 'Erro de consulta de preço', priority: 'critica', openedBy: 'Prevenção', location: 'Loja 208 - Enxuto Campinas', description: 'Consulta de preço no totem retornando erro 500.', status: 'aberto', type: 'incident' },
      { realId: '41215', title: 'Link de Internet Lento', priority: 'baixa', openedBy: 'Escritório', location: 'Sede Corporativa', description: 'Navegação lenta no setor de Marketing.', status: 'aberto', type: 'incident' },
      { realId: '41210', title: 'Bloqueio de Usuário AD', priority: 'normal', openedBy: 'RH', location: 'Sede - Grupo Uni-X', description: 'Analista de RH não consegue logar após 3 tentativas erradas.', status: 'aberto', type: 'incident' },
    ]

    initialData.forEach(t => this.addTicket(t as any))
  }

  private load() {
    const saved = localStorage.getItem(DYNAMIC_TICKETS_KEY)
    if (saved) {
      try {
        this.dynamicTickets = JSON.parse(saved)
      } catch (e) {
        console.error('Falha ao carregar tickets dinâmicos:', e)
        this.dynamicTickets = []
      }
    }
  }

  private save() {
    localStorage.setItem(DYNAMIC_TICKETS_KEY, JSON.stringify(this.dynamicTickets))
  }

  getAllStatic(): Ticket[] {
    return TICKETS
  }

  getDynamic(): DynamicTicket[] {
    return this.dynamicTickets
  }

  addTicket(ticket: Omit<DynamicTicket, 'id'>) {
    const newTicket: DynamicTicket = {
      ...ticket,
      id: `dynamic_${Date.now()}`,
      number: ticket.realId // Ensure number matches realId
    }
    this.dynamicTickets.push(newTicket)
    this.save()
    return newTicket
  }

  updateStatus(id: string, status: DynamicTicket['status']) {
    const ticket = this.dynamicTickets.find(t => t.id === id)
    if (ticket) {
      ticket.status = status
      this.save()
    }
  }

  deleteTicket(id: string) {
    this.dynamicTickets = this.dynamicTickets.filter(t => t.id !== id)
    this.save()
  }

  // Helper to convert dynamic ticket to playable game ticket (Layer 3)
  convertToGameStage(dynamicTicket: DynamicTicket): Ticket {
    // Map priority
    const priority = dynamicTicket.priority

    return {
      id: dynamicTicket.id,
      number: dynamicTicket.realId,
      title: dynamicTicket.title,
      description: dynamicTicket.description,
      priority: priority,
      openedBy: dynamicTicket.openedBy,
      location: dynamicTicket.location,
      environment: 'escritorio', // Default
      boss: {
        name: 'Problema Técnico',
        title: 'Incidente Real',
        hp: dynamicTicket.priority === 'critica' ? 200 : 80,
        atk: dynamicTicket.priority === 'critica' ? 25 : 12,
        def: 10,
        skill: 'Lentidão no Sistema',
        quote: '"Estou esperando faz 2 horas!"',
        bossId: 'enemy-boss'
      }
    }
  }
}

export const ticketService = new TicketService()
