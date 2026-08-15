export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}
export class UnauthorizedError    extends AppError { constructor(m = 'Unauthorized')              { super(401, 'UNAUTHORIZED', m); } }
export class ForbiddenError       extends AppError { constructor(m = 'Forbidden')                 { super(403, 'FORBIDDEN', m); } }
export class NotFoundError        extends AppError { constructor(m = 'Not found')                 { super(404, 'NOT_FOUND', m); } }
export class ValidationError      extends AppError { constructor(m: string)                       { super(400, 'VALIDATION_ERROR', m); } }
export class BadGatewayError      extends AppError { constructor(m = 'Bad gateway')               { super(502, 'BAD_GATEWAY', m); } }
export class ServiceUnavailableError extends AppError { constructor(m = 'Service unavailable')   { super(503, 'SERVICE_UNAVAILABLE', m); } }
