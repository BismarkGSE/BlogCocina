const mongoose = require('mongoose');

// Esquema principal de una receta publicada en el blog.
const RecipeSchema = new mongoose.Schema({
    // Datos basicos y SEO.
    title: { type: String, required: true },
    slug: { type: String, required: true, index: true },
    description: { type: String, required: true },
    category: { type: String, required: true },

    // Metadatos de preparacion.
    difficulty: { type: String, default: 'Media' },
    prepTime: { type: String, required: true },
    cookTime: { type: String },

    // Ruta publica de la imagen de portada.
    imageUrl: { type: String },

    // Ingredientes agrupados por bloques (ej: masa, salsa, topping).
    ingredients: [{
        groupName: { type: String, default: '' },
        items: [{ type: String }]
    }],

    // Pasos planos para compatibilidad con formatos anteriores.
    instructions: [{ type: String }],

    // Pasos agrupados por bloque para la vista nueva de detalle.
    instructionGroups: [{
        groupName: { type: String, default: '' },
        steps: [{ type: String }]
    }],

    // Fecha de alta en base de datos.
    createdAt: { type: Date, default: Date.now }
});

// Exporta el modelo para usarlo en rutas y servicios.
module.exports = mongoose.model('Recipe', RecipeSchema);
