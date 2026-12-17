import { Service } from "../models/index.js";

// Búsqueda sin distinguir mayúsculas ni tildes ("estetica" encuentra "Estética").
// Se arma una regex donde cada letra acepta sus variantes con tilde.
// Por defecto el texto debe coincidir completo; con { partial: true } alcanza con que esté contenido.
const VARIANTS = { a: "áàäâãå", e: "éèëê", i: "íìïî", o: "óòöôõ", u: "úùüû", n: "ñ", c: "ç" };
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const accentInsensitive = (text, { partial = false } = {}) => {
  const base = String(text).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const pattern = [...base]
    .map((ch) => {
      const chars = ch + (VARIANTS[ch] ?? "");
      return VARIANTS[ch] ? `[${chars}${chars.toUpperCase()}]` : escapeRegex(ch);
    })
    .join("");
  return new RegExp(partial ? pattern : `^${pattern}$`, "i");
};

// DAO: único lugar que sabe CÓMO se guardan los servicios (ahora, MongoDB con Mongoose).
// No tiene reglas de negocio ni conoce req/res. Devuelve objetos planos (toJSON) o null.
export default class ServicesDAO {
  constructor(model = Service) {
    this.model = model;
  }

  // Traduce los filtros del negocio a una consulta de MongoDB
  // Filtros: { category, available, search, minPrice, maxPrice }
  #buildQuery({ category, available, search, minPrice, maxPrice } = {}) {
    const query = {};

    if (category !== undefined) query.category = accentInsensitive(category);
    if (available !== undefined) query.available = available;

    if (search !== undefined) {
      const regex = accentInsensitive(search, { partial: true });
      query.$or = [{ name: regex }, { description: regex }];
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      query.price = {};
      if (minPrice !== undefined) query.price.$gte = minPrice;
      if (maxPrice !== undefined) query.price.$lte = maxPrice;
    }
    return query;
  }

  // Lista completa sin paginar
  async getAll(filters = {}) {
    const docs = await this.model.find(this.#buildQuery(filters)).sort({ _id: 1 });
    return docs.map((d) => d.toJSON());
  }

  // Una página de resultados + el total de documentos que cumplen los filtros ({ docs, total }).
  // `sort` es { campo: 1 | -1 }; el _id desempata para que el orden sea siempre estable.
  async findPaginated({ filters = {}, sort = {}, page = 1, limit = 10 } = {}) {
    const query = this.#buildQuery(filters);

    const [docs, total] = await Promise.all([
      this.model
        .find(query)
        .sort({ ...sort, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      this.model.countDocuments(query),
    ]);
    return { docs: docs.map((d) => d.toJSON()), total };
  }

  async getById(id) {
    const doc = await this.model.findById(id);
    return doc ? doc.toJSON() : null;
  }

  async create(data) {
    const doc = await this.model.create(data);
    return doc.toJSON();
  }

  async update(id, data) {
    // El id nunca se toca: $set solo recibe los campos permitidos.
    const doc = await this.model.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true });
    return doc ? doc.toJSON() : null;
  }

  async delete(id) {
    const doc = await this.model.findByIdAndDelete(id);
    return doc ? doc.toJSON() : null;
  }
}
