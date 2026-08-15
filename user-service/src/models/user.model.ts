/**
 * User entity and DTOs.
 * This interface is the only shape the rest of the codebase sees.
 * Swapping to a Postgres ORM means changing the repository, not this model.
 */

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserDto {
  name: string;
  email: string;
}

export interface UpdateUserDto {
  name?: string;
  email?: string;
}

// ── Event payload (versioned) ─────────────────────────────────────────────────
export type UserEventType = 'user.created' | 'user.updated' | 'user.deleted';

export interface UserEvent {
  eventId: string;
  eventType: UserEventType;
  occurredAt: string; // ISO 8601
  version: '1.0';
  data: {
    id: string;
    name: string;
    email: string;
  };
}
