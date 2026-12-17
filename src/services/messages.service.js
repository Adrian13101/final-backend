import { NotFoundError } from "../utils/errors.js";

// Los datos ya llegan validados por los middlewares (solo customerEmail y message).
export default class MessagesService {
  constructor(repository) {
    this.repository = repository;
  }

  async getMessages() {
    return this.repository.getAll();
  }

  async getMessageById(mid) {
    const message = await this.repository.getById(mid);
    if (!message) throw new NotFoundError("Mensaje no encontrado");
    return message;
  }

  async createMessage(data) {
    return this.repository.create(data);
  }
}
