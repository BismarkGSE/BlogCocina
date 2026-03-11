const express = require('express');
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const ROOT_DIR = path.resolve(__dirname, '..');

const Recipe = require('../models/Recipe');
const Category = require('../models/Category');
const {
    AUTH_COOKIE_NAME,
    COOKIE_SECRET,
    AUTH_COOKIE_OPTIONS,
    AUTH_COOKIE_CLEAR_OPTIONS,
    isAuthenticatedAdmin
} = require('../cookies/config');

const app = express();
const PORT = process.env.PORT || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
app.disable('x-powered-by');

const PUBLIC_STATIC_OPTIONS = {
    dotfiles: 'deny',
    index: false,
    redirect: false
};

const ADMIN_STATIC_OPTIONS = {
    dotfiles: 'deny',
    index: false,
    redirect: false,
    fallthrough: false
};

const DEFAULT_CATEGORY_NAMES = ['Cenas', 'Comidas', 'Desayunos', 'Postres', 'Vegana'];

const DEFAULT_RECIPES = [
    {
        title: 'Risotto de Setas Silvestres y Parmesano',
        description: 'Arroz cremoso cocinado a fuego lento con setas salteadas, mantequilla y parmesano.',
        category: 'Comidas',
        difficulty: 'Media',
        prepTime: '20 min',
        cookTime: '35 min',
        imageUrl: '/img/hero_risotto_1772246788594.png',
        ingredients: [
            {
                groupName: 'Base del risotto',
                items: [
                    '320 g de arroz arborio',
                    '1 cebolla blanca mediana picada fina',
                    '2 dientes de ajo picados',
                    '80 ml de vino blanco seco',
                    '1.2 l de caldo de verduras caliente'
                ]
            },
            {
                groupName: 'Setas',
                items: [
                    '300 g de setas variadas laminadas',
                    '2 cucharadas de aceite de oliva',
                    '20 g de mantequilla'
                ]
            },
            {
                groupName: 'Final y servicio',
                items: [
                    '60 g de queso parmesano rallado',
                    '30 g de mantequilla fria',
                    'Sal fina y pimienta negra',
                    'Perejil fresco picado (opcional)'
                ]
            }
        ],
        instructionGroups: [
            {
                groupName: 'Base del risotto',
                steps: [
                    'Calienta el caldo en un cazo y mantenlo a fuego bajo durante toda la coccion.',
                    'Pocha cebolla y ajo en una cazuela con aceite hasta que esten transparentes.',
                    'Anade el arroz y remueve 1 minuto para nacararlo.',
                    'Vierte el vino blanco y deja que se evapore casi por completo.',
                    'Incorpora el caldo poco a poco, removiendo con frecuencia hasta que el arroz quede cremoso y al dente.'
                ]
            },
            {
                groupName: 'Setas',
                steps: [
                    'Saltea las setas en una sarten con aceite y mantequilla hasta dorarlas.',
                    'Salpimienta las setas y reservalas para el final.'
                ]
            },
            {
                groupName: 'Final y servicio',
                steps: [
                    'Apaga el fuego del risotto y liga con la mantequilla fria y el parmesano.',
                    'Integra las setas, ajusta de sal y sirve con pimienta negra y perejil.'
                ]
            }
        ],
        instructions: [
            'Calienta el caldo en un cazo y mantenlo a fuego bajo durante toda la coccion.',
            'Pocha cebolla y ajo en una cazuela con aceite hasta que esten transparentes.',
            'Anade el arroz y remueve 1 minuto para nacararlo.',
            'Vierte el vino blanco y deja que se evapore casi por completo.',
            'Incorpora el caldo poco a poco, removiendo con frecuencia hasta que el arroz quede cremoso y al dente.',
            'Saltea las setas en una sarten con aceite y mantequilla hasta dorarlas.',
            'Salpimienta las setas y reservalas para el final.',
            'Apaga el fuego del risotto y liga con la mantequilla fria y el parmesano.',
            'Integra las setas, ajusta de sal y sirve con pimienta negra y perejil.'
        ]
    },
    {
        title: 'Pizza Margherita Autentica',
        description: 'Pizza casera de masa fina con salsa de tomate, mozzarella fresca y albahaca.',
        category: 'Cenas',
        difficulty: 'Facil',
        prepTime: '2 h 20 min',
        cookTime: '12 min',
        imageUrl: '/img/pizza_margherita_1772246825207.png',
        ingredients: [
            {
                groupName: 'Masa',
                items: [
                    '500 g de harina de fuerza',
                    '325 ml de agua tibia',
                    '7 g de levadura seca',
                    '10 g de sal',
                    '15 ml de aceite de oliva'
                ]
            },
            {
                groupName: 'Salsa',
                items: [
                    '400 g de tomate triturado',
                    '1 diente de ajo rallado',
                    '1 cucharadita de oregano seco',
                    'Sal y una pizca de azucar'
                ]
            },
            {
                groupName: 'Cobertura',
                items: [
                    '250 g de mozzarella fresca escurrida',
                    'Hojas de albahaca fresca',
                    'Aceite de oliva virgen extra'
                ]
            }
        ],
        instructionGroups: [
            {
                groupName: 'Masa',
                steps: [
                    'Disuelve la levadura en el agua tibia y deja reposar 5 minutos.',
                    'Mezcla harina y sal, anade el agua con levadura y el aceite, y amasa 10 minutos.',
                    'Forma una bola, cubre el bol y deja levar de 60 a 90 minutos.',
                    'Divide la masa en dos porciones, bolea y deja relajar 20 minutos.'
                ]
            },
            {
                groupName: 'Salsa',
                steps: [
                    'Mezcla tomate, ajo, oregano, sal y azucar en un bol.',
                    'Deja reposar la salsa 10 minutos para integrar sabores.'
                ]
            },
            {
                groupName: 'Horneado y acabado',
                steps: [
                    'Precalienta el horno al maximo con bandeja o piedra dentro.',
                    'Estira la masa, reparte salsa y mozzarella en trozos.',
                    'Hornea 10 a 12 minutos hasta dorar bordes y termina con albahaca y aceite de oliva.'
                ]
            }
        ],
        instructions: [
            'Disuelve la levadura en el agua tibia y deja reposar 5 minutos.',
            'Mezcla harina y sal, anade el agua con levadura y el aceite, y amasa 10 minutos.',
            'Forma una bola, cubre el bol y deja levar de 60 a 90 minutos.',
            'Divide la masa en dos porciones, bolea y deja relajar 20 minutos.',
            'Mezcla tomate, ajo, oregano, sal y azucar en un bol.',
            'Deja reposar la salsa 10 minutos para integrar sabores.',
            'Precalienta el horno al maximo con bandeja o piedra dentro.',
            'Estira la masa, reparte salsa y mozzarella en trozos.',
            'Hornea 10 a 12 minutos hasta dorar bordes y termina con albahaca y aceite de oliva.'
        ]
    },
    {
        title: 'Tarta de Queso con Fresas Frescas',
        description: 'Tarta de queso cremosa con base crujiente y cobertura de fresas naturales.',
        category: 'Postres',
        difficulty: 'Media',
        prepTime: '30 min',
        cookTime: '50 min + 4 h reposo',
        imageUrl: '/img/tarta_fresas_1772246838563.png',
        ingredients: [
            {
                groupName: 'Base',
                items: [
                    '200 g de galletas tipo digestive trituradas',
                    '90 g de mantequilla derretida',
                    '1 cucharada de azucar'
                ]
            },
            {
                groupName: 'Relleno',
                items: [
                    '600 g de queso crema',
                    '180 g de azucar',
                    '200 ml de nata para montar',
                    '3 huevos L',
                    '10 g de maicena',
                    '1 cucharadita de extracto de vainilla'
                ]
            },
            {
                groupName: 'Cobertura',
                items: [
                    '250 g de fresas frescas laminadas',
                    '2 cucharadas de mermelada de fresa',
                    '1 cucharada de zumo de limon'
                ]
            }
        ],
        instructionGroups: [
            {
                groupName: 'Base',
                steps: [
                    'Precalienta el horno a 170 C y forra la base de un molde desmontable.',
                    'Mezcla galleta, mantequilla y azucar; presiona en la base y hornea 10 minutos.'
                ]
            },
            {
                groupName: 'Relleno',
                steps: [
                    'Bate el queso crema con el azucar hasta obtener una mezcla lisa.',
                    'Anade nata, vainilla y maicena, mezclando a velocidad baja.',
                    'Incorpora los huevos uno a uno sin sobrebatir.',
                    'Vierte en el molde y hornea 45 a 50 minutos; deja enfriar y refrigera al menos 4 horas.'
                ]
            },
            {
                groupName: 'Cobertura',
                steps: [
                    'Calienta mermelada y limon unos segundos para aligerar la mezcla.',
                    'Cubre la tarta fria con fresas y pincela con la mermelada antes de servir.'
                ]
            }
        ],
        instructions: [
            'Precalienta el horno a 170 C y forra la base de un molde desmontable.',
            'Mezcla galleta, mantequilla y azucar; presiona en la base y hornea 10 minutos.',
            'Bate el queso crema con el azucar hasta obtener una mezcla lisa.',
            'Anade nata, vainilla y maicena, mezclando a velocidad baja.',
            'Incorpora los huevos uno a uno sin sobrebatir.',
            'Vierte en el molde y hornea 45 a 50 minutos; deja enfriar y refrigera al menos 4 horas.',
            'Calienta mermelada y limon unos segundos para aligerar la mezcla.',
            'Cubre la tarta fria con fresas y pincela con la mermelada antes de servir.'
        ]
    },
    {
        title: 'Pastel Red Velvet Clasico',
        description: 'Bizcocho rojo aterciopelado con crema de queso suave y acabado profesional.',
        category: 'Postres',
        difficulty: 'Media',
        prepTime: '45 min',
        cookTime: '35 min',
        imageUrl: '/img/red_velvet_cake.png',
        ingredients: [
            {
                groupName: 'Bizcocho',
                items: [
                    '300 g de harina de trigo',
                    '15 g de cacao en polvo sin azucar',
                    '5 g de bicarbonato',
                    '5 g de sal fina',
                    '115 g de mantequilla a temperatura ambiente',
                    '300 g de azucar',
                    '2 huevos L',
                    '240 ml de buttermilk',
                    '10 ml de extracto de vainilla',
                    '10 ml de vinagre blanco',
                    'Colorante rojo en gel'
                ]
            },
            {
                groupName: 'Crema de queso',
                items: [
                    '300 g de queso crema frio',
                    '150 g de mantequilla a temperatura ambiente',
                    '350 g de azucar glas tamizada',
                    '5 ml de extracto de vainilla',
                    'Una pizca de sal'
                ]
            },
            {
                groupName: 'Decoracion',
                items: [
                    'Migas del propio bizcocho',
                    'Frutos rojos frescos (opcional)'
                ]
            }
        ],
        instructionGroups: [
            {
                groupName: 'Bizcocho',
                steps: [
                    'Precalienta el horno a 175 C y prepara dos moldes de 20 cm con papel en la base.',
                    'Tamiza harina, cacao, bicarbonato y sal en un bol amplio.',
                    'Bate mantequilla y azucar hasta obtener una mezcla cremosa.',
                    'Incorpora los huevos uno a uno, batiendo despues de cada adicion.',
                    'Mezcla buttermilk con vainilla y colorante rojo en otro recipiente.',
                    'Anade alternando ingredientes secos y mezcla liquida en tandas, sin sobrebatir.',
                    'Agrega el vinagre al final y reparte la masa en los moldes.',
                    'Hornea 30 a 35 minutos; enfria 10 minutos, desmolda y deja enfriar por completo.'
                ]
            },
            {
                groupName: 'Crema de queso',
                steps: [
                    'Bate mantequilla con azucar glas y anade queso crema, vainilla y sal hasta textura firme.'
                ]
            },
            {
                groupName: 'Decoracion',
                steps: [
                    'Nivela los bizcochos, rellena, cubre con crema y termina con migas rojas o frutos rojos.'
                ]
            }
        ],
        instructions: [
            'Precalienta el horno a 175 C y prepara dos moldes de 20 cm con papel en la base.',
            'Tamiza harina, cacao, bicarbonato y sal en un bol amplio.',
            'Bate mantequilla y azucar hasta obtener una mezcla cremosa.',
            'Incorpora los huevos uno a uno, batiendo despues de cada adicion.',
            'Mezcla buttermilk con vainilla y colorante rojo en otro recipiente.',
            'Anade alternando ingredientes secos y mezcla liquida en tandas, sin sobrebatir.',
            'Agrega el vinagre al final y reparte la masa en los moldes.',
            'Hornea 30 a 35 minutos; enfria 10 minutos, desmolda y deja enfriar por completo.',
            'Bate mantequilla con azucar glas y anade queso crema, vainilla y sal hasta textura firme.',
            'Nivela los bizcochos, rellena, cubre con crema y termina con migas rojas o frutos rojos.'
        ]
    },
    {
        title: 'Hamburguesa Gourmet con Cebolla Caramelizada',
        description: 'Hamburguesa jugosa de vacuno con cebolla caramelizada, queso fundido y pan brioche.',
        category: 'Comidas',
        difficulty: 'Facil',
        prepTime: '25 min',
        cookTime: '20 min',
        imageUrl: '/img/hamburguesa_gourmet_1772246858466.png',
        ingredients: [
            {
                groupName: 'Carne y pan',
                items: [
                    '600 g de carne picada de vacuno 80/20',
                    'Sal fina y pimienta negra',
                    '1 cucharadita de salsa Worcestershire',
                    '4 panes brioche'
                ]
            },
            {
                groupName: 'Cebolla caramelizada',
                items: [
                    '2 cebollas grandes en pluma',
                    '20 g de mantequilla',
                    '1 cucharada de azucar moreno',
                    '1 cucharada de vinagre balsamico'
                ]
            },
            {
                groupName: 'Montaje',
                items: [
                    '4 lonchas de queso cheddar',
                    'Hojas de lechuga',
                    'Rodajas de tomate',
                    'Pepinillos y salsa al gusto'
                ]
            }
        ],
        instructionGroups: [
            {
                groupName: 'Cebolla caramelizada',
                steps: [
                    'Pocha la cebolla con mantequilla y una pizca de sal a fuego medio-bajo.',
                    'Cuando este blanda, anade azucar moreno y cocina hasta dorar.',
                    'Desglasa con vinagre balsamico y reserva caliente.'
                ]
            },
            {
                groupName: 'Carne y plancha',
                steps: [
                    'Mezcla la carne con sal, pimienta y Worcestershire y forma 4 hamburguesas.',
                    'Cocina en plancha muy caliente 2 a 3 minutos por lado.',
                    'Coloca el queso al final para que funda y tuesta ligeramente los panes.'
                ]
            },
            {
                groupName: 'Montaje',
                steps: [
                    'Monta cada hamburguesa con lechuga, tomate, carne con queso y cebolla caramelizada.',
                    'Anade pepinillos y salsa al gusto, cierra y sirve de inmediato.'
                ]
            }
        ],
        instructions: [
            'Pocha la cebolla con mantequilla y una pizca de sal a fuego medio-bajo.',
            'Cuando este blanda, anade azucar moreno y cocina hasta dorar.',
            'Desglasa con vinagre balsamico y reserva caliente.',
            'Mezcla la carne con sal, pimienta y Worcestershire y forma 4 hamburguesas.',
            'Cocina en plancha muy caliente 2 a 3 minutos por lado.',
            'Coloca el queso al final para que funda y tuesta ligeramente los panes.',
            'Monta cada hamburguesa con lechuga, tomate, carne con queso y cebolla caramelizada.',
            'Anade pepinillos y salsa al gusto, cierra y sirve de inmediato.'
        ]
    },
    {
        title: 'Ensalada Quinoa y Aguacate',
        description: 'Ensalada vegana ligera y saciante con quinoa, aguacate, verduras frescas y aliño citrico.',
        category: 'Vegana',
        difficulty: 'Muy Facil',
        prepTime: '15 min',
        cookTime: '15 min',
        imageUrl: '/img/ensalada_quinoa_1772246882314.png',
        ingredients: [
            {
                groupName: 'Base',
                items: [
                    '160 g de quinoa',
                    '320 ml de agua',
                    'Una pizca de sal'
                ]
            },
            {
                groupName: 'Verduras y extras',
                items: [
                    '1 aguacate maduro en cubos',
                    '150 g de tomate cherry partidos',
                    '1/2 pepino en medias lunas',
                    '1/4 de cebolla morada en pluma fina',
                    '80 g de garbanzos cocidos'
                ]
            },
            {
                groupName: 'Alino',
                items: [
                    '3 cucharadas de aceite de oliva virgen extra',
                    'Zumo de 1 limon',
                    '1 cucharadita de mostaza suave',
                    'Sal y pimienta negra'
                ]
            }
        ],
        instructionGroups: [
            {
                groupName: 'Base',
                steps: [
                    'Lava la quinoa bajo el grifo hasta que el agua salga clara.',
                    'Cuece la quinoa con agua y sal 12 a 15 minutos, escurre y enfria.'
                ]
            },
            {
                groupName: 'Verduras y extras',
                steps: [
                    'Corta aguacate, tomate, pepino y cebolla en tamanos uniformes.',
                    'Mezcla las verduras con los garbanzos y la quinoa templada o fria.'
                ]
            },
            {
                groupName: 'Alino y servicio',
                steps: [
                    'Emulsiona aceite, limon, mostaza, sal y pimienta en un cuenco pequeno.',
                    'Aliña la ensalada, mezcla suavemente y sirve al momento o fria.'
                ]
            }
        ],
        instructions: [
            'Lava la quinoa bajo el grifo hasta que el agua salga clara.',
            'Cuece la quinoa con agua y sal 12 a 15 minutos, escurre y enfria.',
            'Corta aguacate, tomate, pepino y cebolla en tamanos uniformes.',
            'Mezcla las verduras con los garbanzos y la quinoa templada o fria.',
            'Emulsiona aceite, limon, mostaza, sal y pimienta en un cuenco pequeno.',
            'Aliña la ensalada, mezcla suavemente y sirve al momento o fria.'
        ]
    }
];

const toUrlKey = (value) => (
    String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
);

const slugifyText = (value) => (
    toUrlKey(value) || 'receta'
);

const normalizeCategoryName = (rawValue) => (
    String(rawValue || '')
        .replace(/\s+/g, ' ')
        .trim()
);

const toCategoryKey = (value) => (
    String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/\s+/g, ' ')
);

const ensureCategoryExistsByName = async (rawCategoryName) => {
    const normalizedName = normalizeCategoryName(rawCategoryName);
    const nameKey = toCategoryKey(normalizedName);
    if (!normalizedName || !nameKey) return null;

    const existingCategory = await Category.findOne({ nameKey }).select('_id name nameKey');
    if (existingCategory) {
        return existingCategory;
    }

    try {
        const createdCategory = await Category.create({ name: normalizedName });
        return createdCategory;
    } catch (error) {
        if (error && error.code === 11000) {
            return Category.findOne({ nameKey }).select('_id name nameKey');
        }
        throw error;
    }
};

const getRecipeIdsByCategoryKey = async (categoryKey) => {
    const normalizedCategoryKey = toCategoryKey(categoryKey);
    if (!normalizedCategoryKey) return [];

    const recipeCategories = await Recipe.find({
        category: { $exists: true, $ne: null }
    }).select('_id category').lean();

    return recipeCategories
        .filter((recipe) => toCategoryKey(recipe?.category) === normalizedCategoryKey)
        .map((recipe) => recipe._id);
};

const isPublicCategoryKey = async (rawCategoryKey) => {
    const normalizedCategoryKey = toUrlKey(rawCategoryKey);
    if (!normalizedCategoryKey) return false;

    const categories = await Category.find()
        .select('name')
        .lean();

    if (categories.some((category) => toUrlKey(category?.name) === normalizedCategoryKey)) {
        return true;
    }

    const recipeCategories = await Recipe.distinct('category');
    return recipeCategories.some((categoryName) => toUrlKey(categoryName) === normalizedCategoryKey);
};

const normalizeInstructionItems = (instructions) => (
    Array.isArray(instructions)
        ? instructions.map((item) => {
            if (typeof item === 'string') return item.trim();
            if (item && typeof item.text === 'string') return item.text.trim();
            return '';
        }).filter(Boolean)
        : []
);

const normalizeInstructionGroups = (instructionGroups) => {
    if (!Array.isArray(instructionGroups)) return [];

    return instructionGroups.map((group) => {
        if (!group) return null;

        // Compatibilidad con formatos legacy inesperados
        if (typeof group === 'string') {
            const step = group.trim();
            return step ? { groupName: '', steps: [step] } : null;
        }

        if (Array.isArray(group)) {
            const steps = normalizeInstructionItems(group);
            return steps.length > 0 ? { groupName: '', steps } : null;
        }

        const groupName = typeof group.groupName === 'string' ? group.groupName.trim() : '';
        const rawSteps = Array.isArray(group.steps)
            ? group.steps
            : (Array.isArray(group.items) ? group.items : []);
        const steps = normalizeInstructionItems(rawSteps);

        if (steps.length === 0) return null;
        return { groupName, steps };
    }).filter(Boolean);
};

const flattenInstructionGroups = (groups) => (
    Array.isArray(groups)
        ? groups.reduce((allSteps, group) => {
            const steps = Array.isArray(group?.steps) ? group.steps : [];
            return allSteps.concat(steps);
        }, [])
        : []
);

const countInstructionGroupSteps = (groups) => (
    Array.isArray(groups)
        ? groups.reduce((total, group) => {
            const steps = Array.isArray(group?.steps) ? group.steps : [];
            return total + steps.length;
        }, 0)
        : 0
);

const countIngredientItems = (ingredients) => (
    Array.isArray(ingredients)
        ? ingredients.reduce((total, group) => {
            const items = Array.isArray(group?.items) ? group.items : [];
            return total + items.length;
        }, 0)
        : 0
);

const normalizeIngredientGroups = (ingredients) => (
    Array.isArray(ingredients)
        ? ingredients.map((group) => {
            if (!group || typeof group !== 'object') return null;
            const groupName = typeof group.groupName === 'string' ? group.groupName.trim() : '';
            const items = Array.isArray(group.items)
                ? group.items.map((item) => String(item || '').trim()).filter(Boolean)
                : [];
            if (items.length === 0) return null;
            return { groupName, items };
        }).filter(Boolean)
        : []
);

const normalizeScalarStringField = (rawValue, fieldName, invalidFields, defaultValue = '') => {
    if (rawValue === undefined || rawValue === null) {
        return defaultValue;
    }

    if (typeof rawValue !== 'string') {
        invalidFields.push(fieldName);
        return defaultValue;
    }

    return rawValue.trim();
};

const normalizeRecipePayload = (body, ingredients, instructions, instructionGroups) => {
    const invalidFields = [];
    const normalizedTitle = normalizeScalarStringField(body.title, 'title', invalidFields, '');
    const normalizedDescription = normalizeScalarStringField(body.description, 'description', invalidFields, '');
    const normalizedCategoryRaw = normalizeScalarStringField(body.category, 'category', invalidFields, '');
    const normalizedCategory = normalizedCategoryRaw || DEFAULT_CATEGORY_NAMES[0];
    const normalizedDifficultyRaw = normalizeScalarStringField(body.difficulty, 'difficulty', invalidFields, 'Media');
    const normalizedDifficulty = normalizedDifficultyRaw || 'Media';
    const normalizedPrepTime = normalizeScalarStringField(body.prepTime, 'prepTime', invalidFields, '');
    const normalizedCookTime = normalizeScalarStringField(body.cookTime, 'cookTime', invalidFields, '');
    const normalizedIngredients = Array.isArray(ingredients)
        ? ingredients.map((group) => {
            const groupName = typeof group.groupName === 'string' ? group.groupName.trim() : '';
            const items = Array.isArray(group.items)
                ? group.items.map((i) => String(i).trim()).filter(Boolean)
                : [];
            return { groupName, items };
        }).filter((group) => group.items.length > 0)
        : [];
    const normalizedInstructionGroups = normalizeInstructionGroups(instructionGroups);
    let normalizedInstructions = normalizeInstructionItems(instructions);
    if (normalizedInstructions.length === 0 && normalizedInstructionGroups.length > 0) {
        normalizedInstructions = flattenInstructionGroups(normalizedInstructionGroups);
    }

    return {
        title: normalizedTitle,
        description: normalizedDescription,
        category: normalizedCategory,
        difficulty: normalizedDifficulty,
        prepTime: normalizedPrepTime,
        cookTime: normalizedCookTime,
        ingredients: normalizedIngredients,
        instructions: normalizedInstructions,
        instructionGroups: normalizedInstructionGroups,
        invalidFields: Array.from(new Set(invalidFields))
    };
};

const validateNormalizedRecipe = (recipe) => {
    if (Array.isArray(recipe.invalidFields) && recipe.invalidFields.length > 0) {
        return `Campos invalidos en la receta: ${recipe.invalidFields.join(', ')}`;
    }
    if (!recipe.title || !recipe.description || !recipe.category || !recipe.prepTime) {
        return 'Faltan campos obligatorios de la receta';
    }
    if (recipe.ingredients.length === 0) {
        return 'Debes incluir al menos un ingrediente';
    }
    const totalInstructionSteps =
        (Array.isArray(recipe.instructions) ? recipe.instructions.length : 0) +
        countInstructionGroupSteps(recipe.instructionGroups);
    if (totalInstructionSteps === 0) {
        return 'Debes incluir al menos un paso';
    }
    return null;
};

const parseRecipeArrayField = (rawValue, fieldLabel) => {
    if (rawValue === undefined || rawValue === null || rawValue === '') {
        return [];
    }

    let candidate = rawValue;
    if (Array.isArray(candidate)) {
        if (candidate.length === 0) {
            return [];
        }

        const firstValue = candidate[0];
        const wrappedJsonArrayString = candidate.length === 1
            && typeof firstValue === 'string'
            && /^\s*\[/.test(firstValue);

        // Some multipart parsers may wrap a JSON array string in a one-item array.
        if (wrappedJsonArrayString) {
            candidate = firstValue;
        } else {
            // JSON clients can send the array directly.
            return candidate;
        }
    }

    if (Array.isArray(candidate)) {
        return candidate;
    }

    if (typeof candidate !== 'string') {
        throw new Error(`${fieldLabel} invalido`);
    }

    const parsed = JSON.parse(candidate);
    if (!Array.isArray(parsed)) {
        throw new Error(`${fieldLabel} invalido`);
    }

    return parsed;
};

const generateUniqueSlug = async (title, excludedId = null) => {
    const baseSlug = slugifyText(title);
    let candidate = baseSlug;
    let suffix = 2;

    while (true) {
        const query = excludedId
            ? { slug: candidate, _id: { $ne: excludedId } }
            : { slug: candidate };

        const exists = await Recipe.exists(query);
        if (!exists) return candidate;

        candidate = `${baseSlug}-${suffix}`;
        suffix += 1;
    }
};

const MONGO_URI =
    process.env.MONGO_URI || 'mongodb://admin:123@localhost:27017/micocina?authSource=admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '123';

if (!process.env.ADMIN_PASSWORD) {
    console.warn('ADMIN_PASSWORD no definido. Se usa contrasena de desarrollo.');
}

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser(COOKIE_SECRET));
app.use((req, res, next) => {
    const csp = [
        "default-src 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        "frame-ancestors 'none'",
        "img-src 'self' data: https: blob:",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "script-src 'self' 'unsafe-inline'",
        "connect-src 'self'",
        "form-action 'self'"
    ].join('; ');

    res.setHeader('Content-Security-Policy', csp);
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    if (IS_PROD) {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    return next();
});

const requireAuth = (req, res, next) => {
    if (isAuthenticatedAdmin(req)) {
        return next();
    }

    if (req.path.startsWith('/api/')) {
        return res.status(401).json({ error: 'No autorizado' });
    }

    return res.redirect('/login');
};

// Forzar URLs limpias: redirigir cualquier .html a su version sin extension
app.use((req, res, next) => {
    if (!req.path.endsWith('.html')) {
        return next();
    }

    let newPath = req.path.slice(0, -5);
    if (newPath === '/index') newPath = '/';
    if (newPath === '/admin/login') newPath = '/login';
    if (newPath === '/admin/admin') newPath = '/admin';
    if (newPath === '/cookies/politica-cookies') newPath = '/politica-cookies';

    return res.redirect(301, newPath);
});

// Public pages (evita exponer todo el proyecto por static root)
app.get('/', (req, res) => res.sendFile(path.join(ROOT_DIR, 'index.html')));
app.get('/sobre-mi', (req, res) => res.sendFile(path.join(ROOT_DIR, 'sobre-mi.html')));
app.get('/contacto', (req, res) => res.sendFile(path.join(ROOT_DIR, 'contacto.html')));
app.get('/politica-cookies', (req, res) => res.sendFile(path.join(ROOT_DIR, 'cookies', 'politica-cookies.html')));
app.get('/cookies/politica-cookies', (req, res) => res.redirect('/politica-cookies'));
app.get('/cookies/politica-cookies/', (req, res) => res.redirect('/politica-cookies'));
app.get('/recetas/categoria/:categoryKey', (req, res) => {
    const normalizedCategoryKey = toUrlKey(req.params.categoryKey);
    if (!normalizedCategoryKey) {
        return res.redirect(301, '/');
    }
    return res.redirect(301, `/recetas/${encodeURIComponent(normalizedCategoryKey)}`);
});
app.use('/css', express.static(path.join(ROOT_DIR, 'css'), PUBLIC_STATIC_OPTIONS));
app.use('/scripts', express.static(path.join(ROOT_DIR, 'scripts'), PUBLIC_STATIC_OPTIONS));
app.get('/cookies-consent.js', (req, res) => res.redirect(301, '/scripts/cookies-consent.js'));
app.get('/style.css', (req, res) => res.redirect(301, '/css/style.css'));
app.get('/site-categories.js', (req, res) => res.redirect(301, '/scripts/site-categories.js'));
app.use('/img', express.static(path.join(ROOT_DIR, 'img'), PUBLIC_STATIC_OPTIONS));
app.get('/recetas/:routeKey', async (req, res, next) => {
    const routeKey = String(req.params.routeKey || '').trim();
    if (!routeKey || routeKey.includes('.')) {
        return next();
    }

    try {
        const isCategoryRoute = await isPublicCategoryKey(routeKey);
        if (isCategoryRoute) {
            return res.sendFile(path.join(ROOT_DIR, 'index.html'));
        }
        return res.sendFile(path.join(ROOT_DIR, 'recetas', 'detalle.html'));
    } catch (error) {
        console.error('Error resolviendo ruta publica de recetas:', error);
        return next();
    }
});
app.use('/recetas', express.static(path.join(ROOT_DIR, 'recetas'), {
    ...PUBLIC_STATIC_OPTIONS,
    extensions: ['html']
}));

// Rutas explicitas de login/admin
const renderLogin = (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    if (isAuthenticatedAdmin(req)) {
        return res.redirect('/admin');
    }
    return res.sendFile(path.join(ROOT_DIR, 'admin', 'login.html'));
};

const renderAdmin = (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    return res.sendFile(path.join(ROOT_DIR, 'admin', 'admin.html'));
};

app.get('/login', renderLogin);
app.get('/login/', renderLogin);
app.get('/admin/login', (req, res) => res.redirect('/login'));
app.get('/admin/login/', (req, res) => res.redirect('/login'));

app.get('/admin', requireAuth, renderAdmin);
app.get('/admin/', requireAuth, renderAdmin);
app.get('/admin/admin', requireAuth, renderAdmin);
app.get('/admin/admin/', requireAuth, renderAdmin);

// Las imagenes de recetas pueden ser publicas
app.use('/admin/img_recetas', express.static(path.join(ROOT_DIR, 'admin', 'img_recetas'), PUBLIC_STATIC_OPTIONS));

// Sirve archivos estaticos del panel de admin
app.use('/admin/css', requireAuth, express.static(path.join(ROOT_DIR, 'admin', 'css'), ADMIN_STATIC_OPTIONS));
app.use('/admin/js', requireAuth, express.static(path.join(ROOT_DIR, 'admin', 'js'), ADMIN_STATIC_OPTIONS));

// Configuracion de Multer para subida de imagenes de recetas
const allowedImageMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(ROOT_DIR, 'admin', 'img_recetas'));
    },
    filename: (req, file, cb) => {
        // Sanitiza nombre para evitar caracteres inesperados
        const sanitized = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '-');
        cb(null, `${Date.now()}-${sanitized}`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (allowedImageMimes.has(file.mimetype)) {
            return cb(null, true);
        }
        return cb(new Error('Solo se permiten imagenes JPG, PNG o WEBP.'));
    }
});

const ensureRecipeSlugs = async () => {
    try {
        const recipes = await Recipe.find({ $or: [{ slug: { $exists: false } }, { slug: '' }, { slug: null }] })
            .select('_id title slug');

        for (const recipe of recipes) {
            recipe.slug = await generateUniqueSlug(recipe.title, recipe._id);
            await recipe.save();
        }
    } catch (error) {
        console.error('Error asegurando slugs de recetas:', error);
    }
};

const seedInitialRecipesIfNeeded = async () => {
    try {
        const totalRecipes = await Recipe.countDocuments();
        if (totalRecipes > 0) return;

        const now = Date.now();
        const recipesWithDates = [];
        for (let index = 0; index < DEFAULT_RECIPES.length; index += 1) {
            const recipe = DEFAULT_RECIPES[index];
            recipesWithDates.push({
                ...recipe,
                slug: await generateUniqueSlug(recipe.title),
                createdAt: new Date(now - (DEFAULT_RECIPES.length - index) * 1000)
            });
        }

        await Recipe.insertMany(recipesWithDates);
        console.log('Recetas iniciales insertadas en la base de datos.');
    } catch (error) {
        console.error('Error insertando recetas iniciales:', error);
    }
};

const ensureDefaultRecipesPresent = async () => {
    try {
        let insertedCount = 0;
        let updatedCount = 0;

        for (const recipe of DEFAULT_RECIPES) {
            const baseSlug = slugifyText(recipe.title);
            const existingRecipe = await Recipe.findOne({
                $or: [
                    { title: recipe.title },
                    { slug: baseSlug }
                ]
            }).select('_id imageUrl instructionGroups ingredients instructions description category difficulty prepTime cookTime');

            if (!existingRecipe) {
                const slug = await generateUniqueSlug(recipe.title);
                await Recipe.create({
                    ...recipe,
                    slug,
                    createdAt: new Date()
                });
                insertedCount += 1;
                continue;
            }

            const currentImageUrl = typeof existingRecipe.imageUrl === 'string'
                ? existingRecipe.imageUrl.trim()
                : '';
            const desiredImageUrl = typeof recipe.imageUrl === 'string'
                ? recipe.imageUrl.trim()
                : '';
            const desiredInstructionGroups = normalizeInstructionGroups(recipe.instructionGroups);
            const currentInstructionGroups = normalizeInstructionGroups(existingRecipe.instructionGroups);
            const hasCurrentInstructionGroups = countInstructionGroupSteps(currentInstructionGroups) > 0;
            const desiredIngredients = normalizeIngredientGroups(recipe.ingredients);
            const currentIngredients = normalizeIngredientGroups(existingRecipe.ingredients);
            const desiredInstructions = normalizeInstructionItems(recipe.instructions);
            const currentInstructions = normalizeInstructionItems(existingRecipe.instructions);
            const desiredIngredientCount = countIngredientItems(desiredIngredients);
            const desiredInstructionCount = desiredInstructions.length;
            const currentIngredientCount = countIngredientItems(currentIngredients);
            const currentInstructionCount = currentInstructions.length;
            const currentDescription = typeof existingRecipe.description === 'string'
                ? existingRecipe.description.trim()
                : '';
            const desiredDescription = typeof recipe.description === 'string'
                ? recipe.description.trim()
                : '';
            const minDescriptionLength = Math.max(40, Math.floor(desiredDescription.length * 0.75));
            const hasSparseIngredients = desiredIngredientCount > 0
                && currentIngredientCount < Math.ceil(desiredIngredientCount * 0.7);
            const hasSparseInstructions = desiredInstructionCount > 0
                && currentInstructionCount < Math.ceil(desiredInstructionCount * 0.7);
            const hasShortDescription = !currentDescription || currentDescription.length < minDescriptionLength;
            const isCurrentImageMissing = currentImageUrl
                ? !fs.existsSync(path.join(ROOT_DIR, currentImageUrl.replace(/^\/+/, '')))
                : false;

            const updatePayload = {};
            const desiredComparable = JSON.stringify({
                description: recipe.description || '',
                category: recipe.category || '',
                difficulty: recipe.difficulty || '',
                prepTime: recipe.prepTime || '',
                cookTime: recipe.cookTime || '',
                ingredients: desiredIngredients,
                instructions: desiredInstructions,
                instructionGroups: desiredInstructionGroups
            });
            const currentComparable = JSON.stringify({
                description: currentDescription,
                category: typeof existingRecipe.category === 'string' ? existingRecipe.category.trim() : '',
                difficulty: typeof existingRecipe.difficulty === 'string' ? existingRecipe.difficulty.trim() : '',
                prepTime: typeof existingRecipe.prepTime === 'string' ? existingRecipe.prepTime.trim() : '',
                cookTime: typeof existingRecipe.cookTime === 'string' ? existingRecipe.cookTime.trim() : '',
                ingredients: currentIngredients,
                instructions: currentInstructions,
                instructionGroups: currentInstructionGroups
            });
            const hasBaseRecipeMismatch = desiredComparable !== currentComparable;

            // Sync default image when an existing base recipe has no specific image yet.
            if ((!currentImageUrl || isCurrentImageMissing) && desiredImageUrl) {
                updatePayload.imageUrl = desiredImageUrl;
            }

            // Sync grouped steps for default recipes when missing in existing docs.
            if (!hasCurrentInstructionGroups && desiredInstructionGroups.length > 0) {
                updatePayload.instructionGroups = desiredInstructionGroups;
            }

            // Sync default content when an existing base recipe looks incomplete.
            if (hasBaseRecipeMismatch || hasSparseIngredients || hasSparseInstructions || hasShortDescription) {
                updatePayload.description = recipe.description;
                updatePayload.category = recipe.category;
                updatePayload.difficulty = recipe.difficulty;
                updatePayload.prepTime = recipe.prepTime;
                updatePayload.cookTime = recipe.cookTime;
                updatePayload.ingredients = desiredIngredients;
                updatePayload.instructions = desiredInstructions;
                if (desiredInstructionGroups.length > 0) {
                    updatePayload.instructionGroups = desiredInstructionGroups;
                }
            }

            if (Object.keys(updatePayload).length > 0) {
                await Recipe.updateOne(
                    { _id: existingRecipe._id },
                    { $set: updatePayload }
                );
                updatedCount += 1;
            }
        }

        if (insertedCount > 0) {
            console.log(`Recetas base faltantes insertadas: ${insertedCount}`);
        }
        if (updatedCount > 0) {
            console.log(`Recetas base actualizadas: ${updatedCount}`);
        }
    } catch (error) {
        console.error('Error asegurando recetas base:', error);
    }
};

const ensureCategoriesPresent = async () => {
    try {
        const categoryNamesByKey = new Map();
        const includeCategory = (rawName) => {
            const categoryName = normalizeCategoryName(rawName);
            const categoryKey = toCategoryKey(categoryName);
            if (!categoryName || !categoryKey) return;
            if (!categoryNamesByKey.has(categoryKey)) {
                categoryNamesByKey.set(categoryKey, categoryName);
            }
        };

        DEFAULT_CATEGORY_NAMES.forEach(includeCategory);
        DEFAULT_RECIPES.forEach((recipe) => includeCategory(recipe?.category));

        const existingRecipeCategories = await Recipe.distinct('category');
        existingRecipeCategories.forEach(includeCategory);

        for (const categoryName of categoryNamesByKey.values()) {
            await ensureCategoryExistsByName(categoryName);
        }
    } catch (error) {
        console.error('Error asegurando categorias:', error);
    }
};

// Conectar a MongoDB
mongoose.connect(MONGO_URI)
    .then(async () => {
        console.log('Conectado a MongoDB exitosamente');
        await ensureRecipeSlugs();
        await seedInitialRecipesIfNeeded();
        await ensureDefaultRecipesPresent();
        await ensureCategoriesPresent();
    })
    .catch((err) => console.error('Error conectando a MongoDB:', err));

// =======================
// API ROUTES
// =======================

// ENDPOINT: Inicio de sesion
app.post('/api/login', (req, res) => {
    const { password } = req.body;
    if (password === ADMIN_PASSWORD) {
        res.cookie(AUTH_COOKIE_NAME, 'true', AUTH_COOKIE_OPTIONS);
        return res.status(200).json({ message: 'Inicio de sesion correcto' });
    }
    return res.status(401).json({ message: 'Contrasena incorrecta' });
});

// ENDPOINT: Cierre de sesion
app.post('/api/logout', (req, res) => {
    res.cookie(AUTH_COOKIE_NAME, '', AUTH_COOKIE_CLEAR_OPTIONS);
    return res.status(200).json({ message: 'Cierre de sesion correcto' });
});

// ENDPOINT: Estado de sesion admin
app.get('/api/session', (req, res) => {
    return res.status(200).json({ authenticated: isAuthenticatedAdmin(req) });
});

// ENDPOINT: Sincronizar recetas base
app.post('/api/admin/sync-default-recipes', requireAuth, async (req, res) => {
    try {
        await ensureDefaultRecipesPresent();
        await ensureCategoriesPresent();
        return res.status(200).json({ message: 'Recetas base sincronizadas' });
    } catch (error) {
        console.error('Error sincronizando recetas base:', error);
        return res.status(500).json({ error: 'Error sincronizando recetas base' });
    }
});

// ENDPOINT: Obtener categorias publicas del sitio
app.get('/api/categories', async (req, res) => {
    try {
        const categories = await Category.find()
            .select('name')
            .lean();

        const mergedByKey = new Map();
        const includeCategory = (rawName) => {
            const name = normalizeCategoryName(rawName);
            const key = slugifyText(name);
            if (!name || !key) return;
            if (!mergedByKey.has(key)) {
                mergedByKey.set(key, name);
            }
        };

        categories.forEach((category) => includeCategory(category?.name));

        const recipeCategories = await Recipe.distinct('category');
        recipeCategories.forEach(includeCategory);

        const payload = Array.from(mergedByKey.entries())
            .map(([key, name]) => ({ key, name }))
            .sort((left, right) => left.name.localeCompare(right.name, 'es', { sensitivity: 'base' }));

        return res.status(200).json(payload);
    } catch (error) {
        console.error('Error obteniendo categorias publicas:', error);
        return res.status(500).json({ error: 'Error obteniendo categorias' });
    }
});

// ENDPOINT: Obtener categorias del panel admin
app.get('/api/admin/categories', requireAuth, async (req, res) => {
    try {
        const categories = await Category.find()
            .select('_id name')
            .lean();

        categories.sort((left, right) => (
            String(left?.name || '').localeCompare(String(right?.name || ''), 'es', { sensitivity: 'base' })
        ));

        return res.status(200).json(categories);
    } catch (error) {
        console.error('Error obteniendo categorias:', error);
        return res.status(500).json({ error: 'Error obteniendo categorias' });
    }
});

// ENDPOINT: Crear categoria en admin
app.post('/api/admin/categories', requireAuth, async (req, res) => {
    try {
        const requestedName = normalizeCategoryName(req.body?.name);
        if (!requestedName) {
            return res.status(400).json({ error: 'El nombre de la categoria es obligatorio' });
        }

        const nameKey = toCategoryKey(requestedName);
        const existingCategory = await Category.findOne({ nameKey }).select('_id name').lean();
        if (existingCategory) {
            return res.status(200).json({
                message: 'La categoria ya existe',
                created: false,
                category: existingCategory
            });
        }

        const createdCategory = await ensureCategoryExistsByName(requestedName);
        if (!createdCategory) {
            return res.status(400).json({ error: 'Categoria invalida' });
        }

        return res.status(201).json({
            message: 'Categoria creada',
            created: true,
            category: {
                _id: createdCategory._id,
                name: createdCategory.name
            }
        });
    } catch (error) {
        console.error('Error creando categoria:', error);
        return res.status(500).json({ error: 'Error creando categoria' });
    }
});

// ENDPOINT: Renombrar categoria en admin
app.put('/api/admin/categories/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'ID de categoria invalido' });
        }

        const requestedName = normalizeCategoryName(req.body?.name);
        if (!requestedName) {
            return res.status(400).json({ error: 'El nombre de la categoria es obligatorio' });
        }

        const category = await Category.findById(id).select('_id name nameKey');
        if (!category) {
            return res.status(404).json({ error: 'Categoria no encontrada' });
        }

        const requestedNameKey = toCategoryKey(requestedName);
        const duplicateCategory = await Category.findOne({
            nameKey: requestedNameKey,
            _id: { $ne: category._id }
        }).select('_id name');
        if (duplicateCategory) {
            return res.status(409).json({ error: 'Ya existe una categoria con ese nombre' });
        }

        const previousName = category.name;
        const previousNameKey = toCategoryKey(previousName);
        category.name = requestedName;
        await category.save();

        const recipeIdsToUpdate = await getRecipeIdsByCategoryKey(previousNameKey);
        if (recipeIdsToUpdate.length > 0) {
            await Recipe.updateMany(
                { _id: { $in: recipeIdsToUpdate } },
                { $set: { category: category.name } }
            );
        }

        return res.status(200).json({
            message: 'Categoria actualizada',
            previousName,
            category: {
                _id: category._id,
                name: category.name
            },
            updatedRecipes: recipeIdsToUpdate.length
        });
    } catch (error) {
        console.error('Error renombrando categoria:', error);
        return res.status(500).json({ error: 'Error renombrando categoria' });
    }
});

// ENDPOINT: Eliminar categoria en admin
app.delete('/api/admin/categories/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'ID de categoria invalido' });
        }

        const category = await Category.findById(id).select('_id name nameKey');
        if (!category) {
            return res.status(404).json({ error: 'Categoria no encontrada' });
        }

        const totalCategories = await Category.countDocuments();
        if (totalCategories <= 1) {
            return res.status(400).json({ error: 'Debe existir al menos una categoria' });
        }

        const recipesUsingCategoryIds = await getRecipeIdsByCategoryKey(category.nameKey || category.name);
        if (recipesUsingCategoryIds.length > 0) {
            return res.status(409).json({
                error: `No se puede eliminar. Hay ${recipesUsingCategoryIds.length} receta(s) usando esta categoria.`
            });
        }

        await Category.deleteOne({ _id: category._id });
        return res.status(200).json({ message: 'Categoria eliminada' });
    } catch (error) {
        console.error('Error eliminando categoria:', error);
        return res.status(500).json({ error: 'Error eliminando categoria' });
    }
});

// ENDPOINT: Crear receta
app.post('/api/recetas', requireAuth, upload.single('imagen'), async (req, res) => {
    try {
        let ingredients = [];
        let instructions = [];
        let instructionGroups = [];
        try {
            ingredients = parseRecipeArrayField(req.body.ingredients, 'Ingredientes');
            instructions = parseRecipeArrayField(req.body.instructions, 'Pasos');
            instructionGroups = parseRecipeArrayField(req.body.instructionGroups, 'Grupos de pasos');
        } catch (e) {
            console.error('Error parseando arrays de la receta', e);
            return res.status(400).json({ error: 'Ingredientes o pasos invalidos' });
        }

        const normalizedRecipe = normalizeRecipePayload(req.body, ingredients, instructions, instructionGroups);
        const validationError = validateNormalizedRecipe(normalizedRecipe);
        if (validationError) {
            return res.status(400).json({ error: validationError });
        }
        const { invalidFields: _invalidFields, ...recipeData } = normalizedRecipe;

        const savedCategory = await ensureCategoryExistsByName(recipeData.category);
        if (!savedCategory) {
            return res.status(400).json({ error: 'Categoria invalida' });
        }
        recipeData.category = savedCategory.name;

        const recipeSlug = await generateUniqueSlug(recipeData.title);
        const newRecipe = new Recipe({
            ...recipeData,
            slug: recipeSlug,
            imageUrl: req.file ? `/admin/img_recetas/${req.file.filename}` : null
        });

        await newRecipe.save();
        return res.status(201).json({ message: 'Receta creada', recipe: newRecipe });
    } catch (error) {
        console.error('Error guardando receta:', error);
        return res.status(500).json({ error: 'Error guardando receta' });
    }
});

// ENDPOINT: Editar receta
app.put('/api/recetas/:id', requireAuth, upload.single('imagen'), async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'ID de receta invalido' });
        }

        const recipe = await Recipe.findById(id);
        if (!recipe) {
            return res.status(404).json({ error: 'Receta no encontrada' });
        }

        let ingredients = [];
        let instructions = [];
        let instructionGroups = [];
        try {
            ingredients = parseRecipeArrayField(req.body.ingredients, 'Ingredientes');
            instructions = parseRecipeArrayField(req.body.instructions, 'Pasos');
            instructionGroups = parseRecipeArrayField(req.body.instructionGroups, 'Grupos de pasos');
        } catch (e) {
            console.error('Error parseando arrays de la receta', e);
            return res.status(400).json({ error: 'Ingredientes o pasos invalidos' });
        }

        const normalizedRecipe = normalizeRecipePayload(req.body, ingredients, instructions, instructionGroups);
        const validationError = validateNormalizedRecipe(normalizedRecipe);
        if (validationError) {
            return res.status(400).json({ error: validationError });
        }
        const { invalidFields: _invalidFields, ...recipeData } = normalizedRecipe;

        const savedCategory = await ensureCategoryExistsByName(recipeData.category);
        if (!savedCategory) {
            return res.status(400).json({ error: 'Categoria invalida' });
        }
        recipeData.category = savedCategory.name;

        const updatedSlug = await generateUniqueSlug(recipeData.title, recipe._id);

        recipe.title = recipeData.title;
        recipe.slug = updatedSlug;
        recipe.description = recipeData.description;
        recipe.category = recipeData.category;
        recipe.difficulty = recipeData.difficulty;
        recipe.prepTime = recipeData.prepTime;
        recipe.cookTime = recipeData.cookTime;
        recipe.ingredients = recipeData.ingredients;
        recipe.instructions = recipeData.instructions;
        recipe.instructionGroups = recipeData.instructionGroups;
        if (req.file) {
            recipe.imageUrl = `/admin/img_recetas/${req.file.filename}`;
        }

        await recipe.save();
        return res.status(200).json({ message: 'Receta actualizada', recipe });
    } catch (error) {
        console.error('Error actualizando receta:', error);
        return res.status(500).json({ error: 'Error actualizando receta' });
    }
});

// ENDPOINT: Obtener recetas
app.get('/api/recetas', async (req, res) => {
    try {
        const recetas = await Recipe.find().sort({ createdAt: -1 });
        return res.status(200).json(recetas);
    } catch (error) {
        return res.status(500).json({ error: 'Error obteniendo recetas' });
    }
});

// ENDPOINT: Obtener una receta por slug
app.get('/api/recetas/slug/:slug', async (req, res) => {
    try {
        const normalizedSlug = slugifyText(req.params.slug);
        const receta = await Recipe.findOne({ slug: normalizedSlug });

        if (!receta) {
            return res.status(404).json({ error: 'Receta no encontrada' });
        }

        return res.status(200).json(receta);
    } catch (error) {
        return res.status(500).json({ error: 'Error obteniendo receta' });
    }
});

// ENDPOINT: Obtener una receta por id
app.get('/api/recetas/:id', async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'ID de receta invalido' });
        }

        const receta = await Recipe.findById(id);
        if (!receta) {
            return res.status(404).json({ error: 'Receta no encontrada' });
        }

        return res.status(200).json(receta);
    } catch (error) {
        return res.status(500).json({ error: 'Error obteniendo receta' });
    }
});

// Manejo consistente de errores de subida
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && Object.prototype.hasOwnProperty.call(err, 'body')) {
        if (req.path.startsWith('/api/')) {
            return res.status(400).json({ error: 'JSON invalido' });
        }
        return res.status(400).send('Solicitud incorrecta');
    }

    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'La imagen supera el limite de 5MB' });
    }

    if (err instanceof multer.MulterError) {
        return res.status(400).json({ error: err.message });
    }

    if (err && err.message === 'Solo se permiten imagenes JPG, PNG o WEBP.') {
        return res.status(400).json({ error: err.message });
    }

    if (req.path.startsWith('/api/')) {
        console.error('Error no controlado en API:', err);
        return res.status(500).json({ error: 'Error interno del servidor' });
    }

    return next(err);
});

// Levantar el servidor
app.listen(PORT, () => {
    console.log(`Servidor de MiCocina corriendo en el puerto ${PORT}`);
});

