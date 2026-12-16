import type { ReactNode } from 'react'
import { createContext, useContext, useMemo, useRef, useState } from 'react'

/** Full drag-handler contract returned by drag gesture hooks and accepted by controllers. */
export interface DragHandlers {
  canDrag: (offset: number) => boolean
  onDragStart: () => void
  onDragMove: (offset: number) => void
  onDragEnd: (offset: number, direction: number, velocity: number, cancelled?: boolean) => void
}

export interface DragController extends DragHandlers {
  isDragging: boolean
}

export type HorizontalDragHandlers = DragHandlers
export type VerticalDragHandlers = DragHandlers
export type HorizontalDragController = DragController
export type VerticalDragController = DragController

const HorizontalDragContext = createContext<DragController | null>(null)
const VerticalDragContext = createContext<DragController | null>(null)

function useDragController(handlers: Partial<DragHandlers>): DragController {
  const handlersRef = useRef(handlers)
  handlersRef.current = handlers
  const [isDragging, setIsDragging] = useState(false)

  return useMemo<DragController>(
    () => ({
      isDragging,
      canDrag(offset) {
        return handlersRef.current.canDrag ? handlersRef.current.canDrag(offset) : true
      },
      onDragStart() {
        setIsDragging(true)
        handlersRef.current.onDragStart?.()
      },
      onDragMove(offset) {
        handlersRef.current.onDragMove?.(offset)
      },
      onDragEnd(offset, direction, velocity, cancelled) {
        setIsDragging(false)
        handlersRef.current.onDragEnd?.(offset, direction, velocity, cancelled)
      }
    }),
    [isDragging]
  )
}

/** Builds a horizontal drag controller and owns its dragging state. */
export function useHorizontalDragController(handlers: Partial<DragHandlers>) {
  return useDragController(handlers)
}

/** Builds a vertical drag controller and owns its dragging state. */
export function useVerticalDragController(handlers: Partial<DragHandlers>) {
  return useDragController(handlers)
}

export interface DragProviderProps extends Partial<DragHandlers> {
  children: ReactNode
}

export type HorizontalDragProviderProps = DragProviderProps
export type VerticalDragProviderProps = DragProviderProps

/** Provides a self-contained horizontal drag controller to descendants. */
export function HorizontalDragProvider({
  canDrag,
  onDragStart,
  onDragMove,
  onDragEnd,
  children
}: DragProviderProps) {
  const controller = useHorizontalDragController({ canDrag, onDragStart, onDragMove, onDragEnd })
  return (
    <HorizontalDragContext.Provider value={controller}>{children}</HorizontalDragContext.Provider>
  )
}

/** Provides a self-contained vertical drag controller to descendants. */
export function VerticalDragProvider({
  canDrag,
  onDragStart,
  onDragMove,
  onDragEnd,
  children
}: DragProviderProps) {
  const controller = useVerticalDragController({ canDrag, onDragStart, onDragMove, onDragEnd })
  return <VerticalDragContext.Provider value={controller}>{children}</VerticalDragContext.Provider>
}

/** Reads the nearest horizontal drag controller provided by an ancestor. */
export function useHorizontalDrag() {
  return useContext(HorizontalDragContext)
}

/** Reads the nearest vertical drag controller provided by an ancestor. */
export function useVerticalDrag() {
  return useContext(VerticalDragContext)
}
