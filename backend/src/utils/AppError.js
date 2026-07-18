/**
 * An error we threw on purpose, with an HTTP status and a message that is
 * safe to show to the client (e.g. "Only 2 left in stock").
 * Anything that is NOT an AppError is treated as a bug and gets a generic
 * 500 response instead of leaking internals to the client.
 */
export class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}
