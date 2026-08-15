import { IUserRepository } from '../repositories/user.repository.interface';
import { User, CreateUserDto, UpdateUserDto } from '../models/user.model';
import { publishUserEvent } from '../events/user.publisher';
import { NotFoundError, ConflictError } from '../errors/app.errors';

/**
 * UserService — owns all business logic.
 * Has no knowledge of HTTP (no req/res) or transport (no NATS import directly).
 * Event publishing is fire-and-forget (`void`) so HTTP responses are never
 * blocked by NATS availability. See user.publisher.ts for the outbox trade-off.
 */
export class UserService {
  constructor(private readonly repo: IUserRepository) {}

  async findAll(): Promise<User[]> {
    return this.repo.findAll();
  }

  async findById(id: string): Promise<User> {
    const user = await this.repo.findById(id);
    if (!user) throw new NotFoundError(`User '${id}' not found`);
    return user;
  }

  async create(data: CreateUserDto): Promise<User> {
    const existing = await this.repo.findByEmail(data.email);
    if (existing) throw new ConflictError(`Email '${data.email}' is already registered`);

    const user = await this.repo.create(data);

    // Publish event asynchronously — never blocks or fails the HTTP response
    void publishUserEvent('user.created', {
      id: user.id, name: user.name, email: user.email,
    });

    return user;
  }

  async update(id: string, data: UpdateUserDto): Promise<User> {
    // If email is changing, check it isn't taken by another user
    if (data.email) {
      const existing = await this.repo.findByEmail(data.email);
      if (existing && existing.id !== id) {
        throw new ConflictError(`Email '${data.email}' is already registered`);
      }
    }

    const user = await this.repo.update(id, data);
    if (!user) throw new NotFoundError(`User '${id}' not found`);

    void publishUserEvent('user.updated', {
      id: user.id, name: user.name, email: user.email,
    });

    return user;
  }

  async delete(id: string): Promise<void> {
    const user = await this.repo.findById(id);
    if (!user) throw new NotFoundError(`User '${id}' not found`);

    await this.repo.delete(id);

    void publishUserEvent('user.deleted', {
      id: user.id, name: user.name, email: user.email,
    });
  }
}
