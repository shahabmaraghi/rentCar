import {
  BUILTIN_HOMEPAGE_SECTIONS,
  type BuiltinHomepageSection,
  type HomepageBlock,
  type HomepageLayoutItem,
} from "@/lib/cms-types";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown) {
  return typeof value === "string" ? value : "";
}

function asBoolean(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback;
}

function asNumber(value: unknown, fallback: number) {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function isBuiltinSection(value: string): value is BuiltinHomepageSection {
  return (BUILTIN_HOMEPAGE_SECTIONS as readonly string[]).includes(value);
}

export const builtinHomepageSectionLabels: Record<BuiltinHomepageSection, string> =
  {
    hero: "Hero",
    howItWorks: "How it works",
    features: "Features",
    benefits: "Benefits",
    openSource: "Open source",
    cta: "Call to action",
  };

export function defaultHomepageLayout(): HomepageLayoutItem[] {
  return BUILTIN_HOMEPAGE_SECTIONS.map((id, index) => ({
    id,
    kind: "builtin",
    enabled: id !== "openSource",
    priority: index + 1,
  }));
}

export function assignHomepageLayoutPriorities(
  items: HomepageLayoutItem[]
): HomepageLayoutItem[] {
  return items.map((item, index) => ({ ...item, priority: index + 1 }));
}

export function sortHomepageLayout(
  items: HomepageLayoutItem[]
): HomepageLayoutItem[] {
  return [...items]
    .map((item, index) => ({ item, index }))
    .sort((left, right) => {
      const leftPriority =
        left.item.priority > 0 ? left.item.priority : left.index + 1;
      const rightPriority =
        right.item.priority > 0 ? right.item.priority : right.index + 1;
      if (leftPriority !== rightPriority) return leftPriority - rightPriority;
      return left.index - right.index;
    })
    .map((entry) => entry.item);
}

export function moveHomepageLayoutItemToPriority(
  items: HomepageLayoutItem[],
  id: string,
  priority: number
): HomepageLayoutItem[] {
  const ordered = sortHomepageLayout(items);
  const from = ordered.findIndex((item) => item.id === id);
  if (from < 0) return assignHomepageLayoutPriorities(ordered);

  const to = Math.min(Math.max(Math.round(priority), 1), ordered.length) - 1;
  if (from === to) return assignHomepageLayoutPriorities(ordered);

  const next = [...ordered];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return assignHomepageLayoutPriorities(next);
}

function normalizeLayoutItem(raw: unknown): HomepageLayoutItem | null {
  if (!isObject(raw)) return null;
  const id = asString(raw.id).trim();
  if (!id) return null;

  const kind =
    raw.kind === "block" || (!isBuiltinSection(id) && raw.kind !== "builtin")
      ? "block"
      : "builtin";

  if (kind === "builtin" && !isBuiltinSection(id)) return null;

  return {
    id,
    kind,
    enabled: asBoolean(raw.enabled, id !== "openSource"),
    priority: asNumber(raw.priority, 0),
  };
}

export function syncHomepageLayout(
  layout: HomepageLayoutItem[],
  blocks: HomepageBlock[]
): HomepageLayoutItem[] {
  const blockIds = new Set(blocks.map((block) => block.id));
  const seen = new Set<string>();
  const next: HomepageLayoutItem[] = [];

  for (const item of sortHomepageLayout(layout)) {
    if (item.kind === "builtin") {
      if (!isBuiltinSection(item.id) || seen.has(item.id)) continue;
      seen.add(item.id);
      next.push(item);
      continue;
    }

    if (!blockIds.has(item.id) || seen.has(item.id)) continue;
    seen.add(item.id);
    next.push({ ...item, kind: "block" });
  }

  for (const id of BUILTIN_HOMEPAGE_SECTIONS) {
    if (seen.has(id)) continue;
    seen.add(id);
    next.push({
      id,
      kind: "builtin",
      enabled: id !== "openSource",
      priority: next.length + 1,
    });
  }

  for (const block of blocks) {
    if (seen.has(block.id)) continue;
    seen.add(block.id);
    next.push({
      id: block.id,
      kind: "block",
      enabled: block.enabled,
      priority: next.length + 1,
    });
  }

  return assignHomepageLayoutPriorities(next);
}

export function normalizeHomepageLayout(
  raw: unknown,
  blocks: HomepageBlock[]
): HomepageLayoutItem[] {
  const incoming = Array.isArray(raw)
    ? raw
        .map(normalizeLayoutItem)
        .filter((item): item is HomepageLayoutItem => Boolean(item))
    : defaultHomepageLayout();

  return syncHomepageLayout(
    incoming.length > 0 ? incoming : defaultHomepageLayout(),
    blocks
  );
}

export function applyLayoutEnabledToBlocks(
  blocks: HomepageBlock[],
  layout: HomepageLayoutItem[]
): HomepageBlock[] {
  const enabledById = new Map(
    layout
      .filter((item) => item.kind === "block")
      .map((item) => [item.id, item.enabled])
  );

  return blocks.map((block) => ({
    ...block,
    enabled: enabledById.get(block.id) ?? block.enabled,
    priority:
      layout.find((item) => item.id === block.id)?.priority ?? block.priority,
  }));
}
