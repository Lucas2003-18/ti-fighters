import React from 'react'
import { CHARACTERS } from '../../data/characters'
import { TaskCategory } from '../../game/systems/AssistanceSystem'

interface AssistanceOverlayProps {
  category: TaskCategory
  description: string
  onChoose: (characterId: string) => void
  onCancel: () => void
}

export const AssistanceOverlay: React.FC<AssistanceOverlayProps> = ({ 
  category, description, onChoose, onCancel 
}) => {
  const availableHelpers = CHARACTERS.filter(c => c.playable && c.unlocked)

  return (
    <div style={overlayStyle}>
      <div style={containerStyle}>
        <h2 style={titleStyle}>[ SOLICITAR AJUDA TÉCNICA ]</h2>
        
        <div style={taskCardStyle}>
          <div style={{ color: '#7b61ff', fontSize: 10, marginBottom: 4 }}>DOMÍNIO: {category.toUpperCase()}</div>
          <div style={{ color: '#eee', fontSize: 13, marginBottom: 10 }}>{description}</div>
          <div style={{ color: '#666', fontSize: 10 }}>"Quem é o melhor para lidar com isso?"</div>
        </div>

        <div style={helperGridStyle}>
          {availableHelpers.map(helper => {
            const isExpert = helper.domains.includes(category)
            return (
              <div 
                key={helper.id} 
                onClick={() => onChoose(helper.id)}
                style={{
                  ...helperCardStyle,
                  borderColor: isExpert ? '#00e5a0' : '#2a2a50',
                  boxShadow: isExpert ? '0 0 10px rgba(0, 229, 160, 0.2)' : 'none'
                }}
              >
                <div style={{ color: helper.color, fontWeight: 'bold' }}>{helper.name}</div>
                <div style={{ color: '#666', fontSize: 9 }}>{helper.role}</div>
                {isExpert && (
                  <div style={{ 
                    marginTop: 6, 
                    fontSize: 8, 
                    background: '#00e5a033', 
                    color: '#00e5a0',
                    padding: '2px 4px',
                    borderRadius: 2,
                    textAlign: 'center'
                  }}>Expert</div>
                )}
              </div>
            )
          })}
        </div>

        <button onClick={onCancel} style={cancelButtonStyle}>TENTAR RESOLVER SOZINHO (30% CHANCE)</button>
      </div>
    </div>
  )
}

const overlayStyle: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  background: 'rgba(0,0,0,0.85)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1500,
  fontFamily: 'monospace',
}

const containerStyle: React.CSSProperties = {
  background: '#131326',
  padding: 30,
  borderRadius: 12,
  border: '1px solid #2a2a50',
  width: 500,
  display: 'flex',
  flexDirection: 'column',
  gap: 20,
}

const titleStyle: React.CSSProperties = {
  color: '#00e5a0',
  fontSize: 16,
  textAlign: 'center',
  letterSpacing: 2,
}

const taskCardStyle: React.CSSProperties = {
  background: '#0d0d1a',
  padding: 16,
  borderRadius: 6,
  borderLeft: '4px solid #7b61ff',
}

const helperGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr 1fr',
  gap: 12,
}

const helperCardStyle: React.CSSProperties = {
  background: '#0d0d1a',
  padding: 10,
  borderRadius: 6,
  border: '1px solid #2a2a50',
  cursor: 'pointer',
  transition: 'all 0.2s',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
}

const cancelButtonStyle: React.CSSProperties = {
  padding: '12px',
  background: 'none',
  border: '1px solid #333',
  color: '#666',
  borderRadius: 4,
  cursor: 'pointer',
  fontSize: 10,
  marginTop: 10,
}
