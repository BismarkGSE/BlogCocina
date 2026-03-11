const mongoose = require('mongoose');

// Genera una clave estable para comparar categorias sin depender de tildes o mayusculas.
const toCategoryKey = (value) => (
    String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/\s+/g, ' ')
);

// Catalogo de categorias disponibles en el sitio.
const CategorySchema = new mongoose.Schema({
    // Nombre visible para el usuario.
    name: { type: String, required: true, trim: true },

    // Clave normalizada para controlar duplicados de forma robusta.
    nameKey: { type: String, required: true, unique: true, index: true },

    // Fecha de creacion.
    createdAt: { type: Date, default: Date.now }
});

// Antes de validar/guardar, normaliza nombre y clave.
CategorySchema.pre('validate', function normalizeCategory(next) {
    const normalizedName = String(this.name || '').replace(/\s+/g, ' ').trim();
    this.name = normalizedName;
    this.nameKey = toCategoryKey(normalizedName);
    next();
});

// Exporta el modelo para las rutas de admin y sincronizacion.
module.exports = mongoose.model('Category', CategorySchema);
