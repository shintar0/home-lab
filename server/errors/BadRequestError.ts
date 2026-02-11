export class BadRequestError extends Error {
	status = 400;
	constructor(message = "Bad Request") {
		super(message);
		this.name = "BadRequestError";
	}
}
