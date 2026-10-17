import fs from "node:fs/promises";

const REQUIRED_FIELDS = ["serviceId", "customerName", "customerEmail", "date", "time"];

export default class BookingManager {
  constructor(filePath) {
    this.filePath = filePath;
  }

  async #readFile() {
    try {
      const data = await fs.readFile(this.filePath, "utf-8");
      return JSON.parse(data);
    } catch (error) {
      if (error.code === "ENOENT") return [];
      throw error;
    }
  }

  async #writeFile(bookings) {
    await fs.writeFile(this.filePath, JSON.stringify(bookings, null, 2));
  }

  #generateId(bookings) {
    return bookings.length > 0 ? Math.max(...bookings.map((b) => b.id)) + 1 : 1;
  }

  // Filtros opcionales: { serviceId?: number, status?: string, date?: string }
  async getBookings({ serviceId, status, date } = {}) {
    let bookings = await this.#readFile();

    if (serviceId !== undefined) bookings = bookings.filter((b) => b.serviceId === serviceId);
    if (status !== undefined) bookings = bookings.filter((b) => b.status === status);
    if (date !== undefined) bookings = bookings.filter((b) => b.date === date);

    return bookings;
  }

  async getBookingById(id) {
    const bookings = await this.#readFile();
    return bookings.find((b) => b.id === Number(id)) ?? null;
  }

  // Devuelve la reserva activa (no cancelada) que ocupa el mismo servicio, fecha y hora,
  // o null si el horario está libre. excludeId evita chocar con la propia reserva al actualizar.
  async findConflict({ serviceId, date, time }, excludeId) {
    const bookings = await this.#readFile();
    return (
      bookings.find(
        (b) =>
          b.id !== excludeId &&
          b.status !== "cancelled" &&
          b.serviceId === serviceId &&
          b.date === date &&
          b.time === time
      ) ?? null
    );
  }

  async addBooking(bookingData = {}) {
    const missing = REQUIRED_FIELDS.filter(
      (field) =>
        bookingData[field] === undefined ||
        bookingData[field] === null ||
        bookingData[field] === ""
    );

    if (missing.length > 0) {
      throw new Error(`Reserva incompleta. Faltan campos: ${missing.join(", ")}`);
    }

    const bookings = await this.#readFile();

    // Se ignora cualquier id recibido: se genera internamente.
    const { serviceId, customerName, customerEmail, date, time, status } = bookingData;
    const newBooking = {
      id: this.#generateId(bookings),
      serviceId,
      customerName,
      customerEmail,
      date,
      time,
      status: status ?? "pending",
    };

    bookings.push(newBooking);
    await this.#writeFile(bookings);
    return newBooking;
  }

  async updateBooking(id, updatedData = {}) {
    const bookings = await this.#readFile();
    const index = bookings.findIndex((b) => b.id === Number(id));

    if (index === -1) return null;

    // Se descarta el id para que no pueda modificarse.
    const { id: _ignored, ...safeData } = updatedData;
    bookings[index] = { ...bookings[index], ...safeData, id: bookings[index].id };

    await this.#writeFile(bookings);
    return bookings[index];
  }

  async deleteBooking(id) {
    const bookings = await this.#readFile();
    const index = bookings.findIndex((b) => b.id === Number(id));

    if (index === -1) return null;

    const [deleted] = bookings.splice(index, 1);
    await this.#writeFile(bookings);
    return deleted;
  }
}
