import { User, CreateUserDto, UpdateUserDto } from '../models/user.model';

/**
 * IUserRepository
 * Storage-agnostic interface. Swap implementations (in-memory → Postgres)
 * by changing the binding in user.routes.ts — nothing else in the codebase changes.
 */
export interface IUserRepository {
  findAll(): Promise<User[]>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  create(data: CreateUserDto): Promise<User>;
  update(id: string, data: UpdateUserDto): Promise<User | null>;
  delete(id: string): Promise<boolean>;
}
