import { useState, type ReactNode } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { DotsSixVertical } from "@phosphor-icons/react";
import type { Card } from "@/domain/card";

const dropId = "deck-cards-drop";
// All feedback uses the editor's consolidated polite region, including in its sheet.
const silentAnnouncements = {
  onDragStart: () => undefined,
  onDragOver: () => undefined,
  onDragEnd: () => undefined,
  onDragCancel: () => undefined,
};

export function DeckCardDrag({
  children,
  onAdd,
  onMessage,
}: {
  children: ReactNode;
  onAdd: (card: Card) => void;
  onMessage: (message: string) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );
  const [active, setActive] = useState<Card>();
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      accessibility={{
        announcements: silentAnnouncements,
        screenReaderInstructions: {
          draggable: "Use the plus button to add a copy without dragging.",
        },
      }}
      onDragStart={({ active }) => {
        const card = active.data.current?.card as Card | undefined;
        setActive(card);
        if (card)
          onMessage(
            `Dragging ${card.name}. Drop on Cards in this Deck to add one copy. Use + to add without dragging.`,
          );
      }}
      onDragCancel={() => {
        setActive(undefined);
        onMessage("Drag cancelled. No copy added.");
      }}
      onDragEnd={({ active, over }) => {
        setActive(undefined);
        const card = active.data.current?.card as Card | undefined;
        if (card && over?.id === dropId) {
          onMessage("");
          onAdd(card);
        } else
          onMessage("No copy added. Drop on Cards in this Deck, or use +.");
      }}
    >
      {children}
      <DragOverlay
        dropAnimation={null}
        style={{ width: 280, pointerEvents: "none", transition: "none" }}
      >
        {active && (
          <div
            aria-hidden="true"
            data-drag-preview
            className="rounded-panel border-2 bg-blue-100 px-4 py-3 font-bold shadow-brutal"
          >
            {active.name} · +1 copy
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

export function DeckDropZone({
  children,
  enabled,
}: {
  children: ReactNode;
  enabled: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: dropId,
    disabled: !enabled,
  });
  return (
    <section
      ref={setNodeRef}
      aria-labelledby="deck-cards"
      data-drop-active={isOver && enabled ? "true" : "false"}
      className={`panel space-y-6 ${isOver && enabled ? "bg-blue-100 outline outline-[3px] outline-offset-4 outline-blue-600 [outline-style:dashed]" : "bg-surface"}`}
    >
      {children}
    </section>
  );
}

export function CardDragHandle({ card }: { card: Card }) {
  const { setNodeRef, listeners, isDragging } = useDraggable({
    id: `add-${card.id}`,
    data: { card },
  });
  return (
    <span
      ref={setNodeRef}
      aria-hidden="true"
      title={`Drag ${card.name} to this Deck`}
      className={`inline-flex min-h-11 min-w-11 touch-auto select-none items-center justify-center rounded-pill border-2 ${isDragging ? "cursor-grabbing bg-blue-100" : "cursor-grab bg-bg-subtle"}`}
      onPointerDown={(event) => {
        // PointerSensor also accepts touch by default. Never activate it for touch:
        // scrolling (including on the handle) must keep its native behavior.
        if (event.pointerType !== "touch") listeners?.onPointerDown?.(event);
      }}
    >
      <DotsSixVertical size={24} />
    </span>
  );
}
