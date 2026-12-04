// An error that carries the HTTP status code the client should receive.
// Route handlers throw it; the error handler middleware turns it into JSON.
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
