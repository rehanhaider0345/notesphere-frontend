import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Trash2 } from 'lucide-react'

// Appears while a note card is being dragged; drop a card on it to bin the note
export default function DropZone({ visible, onDrop })
{
  const [over, setOver] = useState(false)

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className={`dropzone${over ? ' over' : ''}`}
          initial={{ opacity: 0, y: 40, x: '-50%', scale: 0.9 }}
          animate={{ opacity: 1, y: 0, x: '-50%', scale: over ? 1.06 : 1 }}
          exit={{ opacity: 0, y: 40, x: '-50%', scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          onDragOver={(e) =>
          {
            e.preventDefault()
            e.dataTransfer.dropEffect = 'move'
            if (!over) setOver(true)
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) =>
          {
            e.preventDefault()
            setOver(false)
            const id = Number(e.dataTransfer.getData('noteId'))
            if (id) onDrop(id)
          }}
        >
          <span className="dz-icon"><Trash2 size={19} /></span>
          {over ? 'Release to move to bin' : 'Drag here to move to bin'}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
