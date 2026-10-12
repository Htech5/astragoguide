"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

export interface BranchOption {
  id: string;
  name: string;
  city: string;
}

interface Props {
  branches: BranchOption[];
  valueId: string;
  valueLabel: string;
  onSelect: (branch: BranchOption | null) => void;
  invalid?: boolean;
  inputId: string;
}

export function branchLabel(b: BranchOption) {
  return `${b.name} (${b.city})`;
}

/** Combobox cabang: ketik untuk mencari, hasil dikelompokkan per kota. */
export function BranchCombobox({
  branches,
  valueId,
  valueLabel,
  onSelect,
  invalid = false,
  inputId,
}: Props) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return branches;
    return branches.filter(
      (b) => b.name.toLowerCase().includes(q) || b.city.toLowerCase().includes(q),
    );
  }, [branches, query]);

  // Kelompokkan per kota, urutan mengikuti data yang sudah terurut dari server.
  const groups = useMemo(() => {
    const map = new Map<string, BranchOption[]>();
    for (const b of filtered) {
      const list = map.get(b.city) ?? [];
      list.push(b);
      map.set(b.city, list);
    }
    return [...map.entries()];
  }, [filtered]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setQuery("");
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>('[data-active="true"]');
    el?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  function openList(nextQuery = "") {
    setQuery(nextQuery);
    const index = Math.max(
      0,
      branches.findIndex((b) => b.id === valueId),
    );
    setActiveIndex(nextQuery ? 0 : index);
    setOpen(true);
  }

  function closeList() {
    setQuery("");
    setOpen(false);
  }

  function toggleList() {
    if (open) closeList();
    else openList();
    inputRef.current?.focus();
  }

  function choose(branch: BranchOption) {
    onSelect(branch);
    closeList();
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openList();
        return;
      }
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((i) => {
        if (filtered.length === 0) return 0;
        return (i + step + filtered.length) % filtered.length;
      });
      return;
    }

    if (event.key === "Home" && open) {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }
    if (event.key === "End" && open) {
      event.preventDefault();
      setActiveIndex(Math.max(0, filtered.length - 1));
      return;
    }
    if (event.key === "Enter" && open) {
      event.preventDefault();
      const branch = filtered[activeIndex];
      if (branch) choose(branch);
      return;
    }
    if (event.key === "Escape" && open) {
      event.preventDefault();
      closeList();
    }
  }

  const display = open ? query : valueLabel;
  const activeOption = filtered[activeIndex];

  return (
    <div ref={rootRef} className="relative">
      <div
        className="flex items-center gap-2 rounded-[var(--radius-sm)] border bg-[color:var(--surface)] px-3"
        style={{
          borderColor: invalid
            ? "var(--color-stop)"
            : open
              ? "var(--color-astra-500)"
              : "var(--line)",
        }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-4 shrink-0 fill-[color:var(--ink-muted)]"
        >
          <path d="M10 1.8a5.6 5.6 0 0 0-5.6 5.6c0 4 5 10.3 5.2 10.5a.5.5 0 0 0 .8 0c.2-.2 5.2-6.5 5.2-10.5A5.6 5.6 0 0 0 10 1.8Zm0 7.9a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6Z" />
        </svg>

        <input
          ref={inputRef}
          id={inputId}
          data-field="branchId"
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && activeOption ? `${listId}-${activeOption.id}` : undefined}
          autoComplete="off"
          value={display}
          placeholder="Cari nama cabang atau kota"
          onChange={(e) => openList(e.target.value)}
          onClick={() => {
            if (!open) openList();
          }}
          onKeyDown={handleKeyDown}
          className="w-full bg-transparent py-2.5 text-[15px] outline-none"
        />

        {valueId && !open && (
          <button
            type="button"
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => {
              onSelect(null);
              openList();
              inputRef.current?.focus();
            }}
            className="shrink-0 rounded-full p-1 text-[color:var(--ink-muted)] hover:bg-[color:var(--surface-sunken)]"
            aria-label="Hapus pilihan cabang"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 fill-current">
              <path d="M6.2 5 10 8.8 13.8 5 15 6.2 11.2 10l3.8 3.8-1.2 1.2L10 11.2 6.2 15 5 13.8 8.8 10 5 6.2 6.2 5Z" />
            </svg>
          </button>
        )}

        <button
          type="button"
          tabIndex={-1}
          aria-label={open ? "Tutup daftar cabang" : "Buka daftar cabang"}
          aria-expanded={open}
          aria-controls={listId}
          onPointerDown={(e) => e.preventDefault()}
          onClick={toggleList}
          className="shrink-0 rounded-full p-1 text-[color:var(--ink-muted)] hover:bg-[color:var(--surface-sunken)]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="size-4 fill-current transition-transform"
            style={{ transform: open ? "rotate(180deg)" : undefined }}
          >
            <path d="M5.5 7.5 10 12l4.5-4.5-1.2-1.2L10 9.6 6.7 6.3 5.5 7.5Z" />
          </svg>
        </button>
      </div>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Daftar cabang"
          className="absolute z-20 mt-1.5 max-h-64 w-full overflow-y-auto rounded-[var(--radius-md)] border border-[color:var(--line)] bg-[color:var(--surface)] py-1 shadow-[0_18px_40px_-20px_rgba(6,32,70,0.5)]"
        >
          {filtered.length === 0 && (
            <li className="px-3 py-6 text-center text-[13px] ink-muted">
              Cabang tidak ditemukan. Hubungi admin bila cabang Anda belum terdaftar.
            </li>
          )}

          {groups.map(([city, list]) => (
            <li key={city} role="group" aria-label={city}>
              <p className="label-caps sticky top-0 bg-[color:var(--surface-sunken)] px-3 py-1.5">
                {city}
              </p>
              <ul role="none">
                {list.map((branch) => {
                  const index = filtered.indexOf(branch);
                  const active = index === activeIndex;
                  const selected = branch.id === valueId;
                  return (
                    <li key={branch.id} role="none">
                      <button
                        type="button"
                        id={`${listId}-${branch.id}`}
                        role="option"
                        aria-selected={selected}
                        data-active={active}
                        onPointerDown={(e) => e.preventDefault()}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => choose(branch)}
                        className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-[14px]"
                        style={{
                          background: active ? "var(--color-astra-50)" : undefined,
                          fontWeight: selected ? 600 : 400,
                        }}
                      >
                        <span>{branch.name}</span>
                        {selected && (
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 16 16"
                            className="size-4 shrink-0 fill-[color:var(--color-astra-500)]"
                          >
                            <path d="M6.6 11.4 3.4 8.2l1.2-1.2 2 2 4.8-4.8 1.2 1.2-6 6Z" />
                          </svg>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
