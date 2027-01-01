"use client";

import { move } from "@dnd-kit/helpers";
import { DragDropProvider } from "@dnd-kit/react";
import { useSortable } from "@dnd-kit/react/sortable";
import { ArrowDown, ArrowUp, GripVertical, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  deleteItem,
  saveOrder,
  setVisible,
} from "@/app/admin/(protected)/content-actions";
import type { SaveState } from "@/lib/admin-action";
import type { Collection } from "@/lib/validation";
import { DeleteQuestion } from "./delete-button";

export type ListItem = {
  id: string;
  title: string;
  detail?: string;
  image?: string;
  visible: boolean;
};

type Direction = "up" | "down";

/**
 * A list as the site orders it. Items move by dragging, with the arrow buttons,
 * or with the keyboard: Enter on the handle, the arrow keys, Enter again.
 */
export function SortableList({
  collection,
  page,
  items,
}: {
  collection: Collection;
  /** Where the items are edited. */
  page: string;
  items: ListItem[];
}) {
  const [order, showOrder] = useOptimistic(items);
  const [state, setState] = useState<SaveState>({});
  const [pending, start] = useTransition();
  const list = useRef<HTMLUListElement>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const moved = useRef<{ id: string; direction: Direction } | null>(null);

  function save(next: ListItem[]) {
    if (next.every((item, index) => item.id === order[index].id)) return;
    start(async () => {
      showOrder(next);
      setState(
        await saveOrder(
          collection,
          next.map(({ id }) => id),
        ),
      );
    });
  }

  function step(index: number, direction: Direction) {
    const other = direction === "up" ? index - 1 : index + 1;
    if (!order[other]) return;
    const next = [...order];
    [next[index], next[other]] = [next[other], next[index]];
    moved.current = { id: order[index].id, direction };
    save(next);
  }

  // A moved row is put in the page anew, which takes the focus off its button.
  useEffect(() => {
    if (!moved.current) return;
    const { id, direction } = moved.current;
    moved.current = null;
    list.current
      ?.querySelector<HTMLElement>(`[data-move="${direction}-${id}"]`)
      ?.focus();
  }, [order]);

  const message = pending ? "Saving…" : (state.error ?? state.saved);
  return (
    <>
      <p
        ref={status}
        role="status"
        tabIndex={-1}
        className={`mt-6 min-h-6 font-medium ${!pending && state.error ? "text-error" : "text-muted"}`}
      >
        {message}
      </p>
      <DragDropProvider
        onDragEnd={(event) => {
          if (!event.canceled) save(move(order, event));
        }}
      >
        <ul ref={list} className="mt-3 grid gap-3">
          {order.map((item, index) => (
            <Row
              key={item.id}
              item={item}
              index={index}
              last={index === order.length - 1}
              href={`${page}/${item.id}`}
              onStep={(direction) => step(index, direction)}
              onVisible={(visible) => setVisible(collection, item.id, visible)}
              onDelete={async () => {
                const result = await deleteItem(collection, item.id);
                if (result.error) return result;
                setState(result);
                // The row takes its buttons with it, and so the focus.
                status.current?.focus({ preventScroll: true });
                return {};
              }}
              onDone={setState}
            />
          ))}
        </ul>
      </DragDropProvider>
    </>
  );
}

const iconButton =
  "grid size-11 place-items-center rounded-full text-muted hover:bg-text/10 hover:text-text aria-disabled:pointer-events-none aria-disabled:opacity-30";

function Row({
  item,
  index,
  last,
  href,
  onStep,
  onVisible,
  onDelete,
  onDone,
}: {
  item: ListItem;
  index: number;
  last: boolean;
  href: string;
  onStep: (direction: Direction) => void;
  onVisible: (visible: boolean) => Promise<SaveState>;
  onDelete: () => Promise<SaveState>;
  onDone: (state: SaveState) => void;
}) {
  const { ref, handleRef, isDragging } = useSortable({ id: item.id, index });
  const [visible, showVisible] = useOptimistic(item.visible);
  const [, start] = useTransition();
  const [asked, setAsked] = useState(false);
  const deleteButton = useRef<HTMLButtonElement>(null);

  return (
    <li
      ref={ref}
      className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-line bg-surface p-3 ${isDragging ? "shadow-2xl" : ""}`}
    >
      <button
        ref={handleRef}
        type="button"
        aria-label={`Move ${item.title}`}
        className="grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-full text-muted hover:bg-text/10 hover:text-text active:cursor-grabbing"
      >
        <GripVertical aria-hidden className="size-5" />
      </button>
      {item.image && (
        <span className="relative h-14 w-18 shrink-0 overflow-hidden rounded-xl bg-text/5 max-sm:hidden">
          <Image
            src={item.image}
            alt=""
            fill
            sizes="5rem"
            className="object-cover"
          />
        </span>
      )}
      <div className="min-w-40 flex-1">
        <Link
          href={href}
          className="font-semibold break-words underline-offset-4 hover:underline"
        >
          {item.title}
        </Link>
        {item.detail && <p className="text-muted">{item.detail}</p>}
      </div>
      <div className="ml-auto flex items-center gap-1">
        <label className="mr-3 flex items-center gap-2">
          <input
            type="checkbox"
            checked={visible}
            onChange={(event) => {
              const next = event.currentTarget.checked;
              start(async () => {
                showVisible(next);
                onDone(await onVisible(next));
              });
            }}
            className="size-5 accent-violet"
          />
          On the site<span className="sr-only">: {item.title}</span>
        </label>
        <button
          type="button"
          data-move={`up-${item.id}`}
          aria-label={`Move ${item.title} up`}
          aria-disabled={index === 0}
          onClick={() => onStep("up")}
          className={iconButton}
        >
          <ArrowUp aria-hidden className="size-5" />
        </button>
        <button
          type="button"
          data-move={`down-${item.id}`}
          aria-label={`Move ${item.title} down`}
          aria-disabled={last}
          onClick={() => onStep("down")}
          className={iconButton}
        >
          <ArrowDown aria-hidden className="size-5" />
        </button>
        <button
          ref={deleteButton}
          type="button"
          aria-label={`Delete ${item.title}`}
          aria-expanded={asked}
          onClick={() => setAsked(!asked)}
          className={`${iconButton} hover:text-error!`}
        >
          <Trash2 aria-hidden className="size-5" />
        </button>
      </div>
      {asked && (
        <div className="w-full border-t border-line px-2 pt-4 pb-2">
          <DeleteQuestion
            name={item.title}
            remove={onDelete}
            alternative="To take it off the site only, untick “On the site” instead."
            onKeep={() => {
              setAsked(false);
              deleteButton.current?.focus();
            }}
          />
        </div>
      )}
    </li>
  );
}
