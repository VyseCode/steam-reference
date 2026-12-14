export type DomainEvent = { type: string; entity: string; entityId?: string; actorId?: string; occurredAt: string; payload?: Record<string, unknown> };
export function publish(event: Omit<DomainEvent, "occurredAt"> & { occurredAt?: string }) {
  const full: DomainEvent = { ...event, occurredAt: event.occurredAt ?? new Date().toISOString() };
  console.log("[event]", full.type, full.entity, full.entityId ?? "");
  return full;
}
