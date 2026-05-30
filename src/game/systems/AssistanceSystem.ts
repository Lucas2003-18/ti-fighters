import { CHARACTERS, type Character } from '../../data/characters'
import { EventBus } from '../EventBus'

export type TaskCategory = 
  | 'Hardware' 
  | 'BI / Banco de Dados' 
  | 'Infra' 
  | 'Redes, Wifi, Servidores' 
  | 'Gestão de contratos, serviços, SLA' 
  | 'ITSM' 
  | 'Gestão de pessoas' 
  | 'ERP' 
  | 'PDV'

export interface AssistanceRequest {
  category: TaskCategory
  description: string
  onResolve: (success: boolean, helper?: Character) => void
}

class AssistanceSystem {
  private activeRequest: AssistanceRequest | null = null

  constructor() {
    // Listen for help requests from Phaser scenes
    EventBus.on('assistance:request', (request: AssistanceRequest) => {
      this.activeRequest = request
      this.showUI()
    })
  }

  private showUI() {
    if (!this.activeRequest) return

    // This would trigger a React Overlay in App.tsx
    EventBus.emit('ui:show-assistance', {
      category: this.activeRequest.category,
      description: this.activeRequest.description
    })
  }

  // Called from React UI when player picks a helper
  resolveRequest(characterId: string) {
    if (!this.activeRequest) return

    const character = CHARACTERS.find(c => c.id === characterId)
    if (!character) return

    // Check if character has the required domain
    const isExpert = character.domains.includes(this.activeRequest.category)
    
    // Logic: 
    // - Expert = 100% Success
    // - Non-Expert = 30% Success (High risk)
    const success = isExpert || Math.random() < 0.3

    this.activeRequest.onResolve(success, character)
    this.activeRequest = null
    
    EventBus.emit('ui:close-assistance')
  }
}

export const assistanceSystem = new AssistanceSystem()
