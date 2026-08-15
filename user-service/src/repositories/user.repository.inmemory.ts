import { randomUUID } from 'crypto';
import { IUserRepository } from './user.repository.interface';
import { User, CreateUserDto, UpdateUserDto } from '../models/user.model';

export class InMemoryUserRepository implements IUserRepository {
  private readonly store = new Map<string, User>();

  async findAll(): Promise<User[]> {
    return Array.from(this.store.values()).sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
    );
  }

  async findById(id: string): Promise<User | null> {
    return this.store.get(id) ?? null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const normalised = email.toLowerCase();
    for (const user of this.store.values()) {
      if (user.email === normalised) return user;
    }
    return null;
  }

  async create(data: CreateUserDto): Promise<User> {
    const now = new Date();
    const user: User = {
      id:        randomUUID(),
      name:      data.name.trim(),
      email:     data.email.toLowerCase().trim(),
      createdAt: now,
      updatedAt: now,
    };
    this.store.set(user.id, user);
    return user;
  }

  async update(id: string, data: UpdateUserDto): Promise<User | null> {
    const existing = this.store.get(id);
    if (!existing) return null;
    const updated: User = {
      ...existing,
      ...(data.name  !== undefined && { name:  data.name.trim() }),
      ...(data.email !== undefined && { email: data.email.toLowerCase().trim() }),
      updatedAt: new Date(),
    };
    this.store.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    return this.store.delete(id);
  }
}
