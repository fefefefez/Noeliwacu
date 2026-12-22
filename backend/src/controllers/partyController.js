const Party = require('../models/Party');
const { generatePartyCode, isValidAdminPin } = require('../utils/validators');
const { hashPin } = require('../utils/helpers');
const logger = require('../../logs/logger');

/**
 * Créer une nouvelle party Secret Santa
 * @route POST /api/parties
 */
async function createParty(req, res) {
    const { name, budget, date, families, familiesEnabled = true, preferCrossFamily, adminPin } = req.body;

    logger.info('POST /api/parties - Tentative de création de party');

    // ✅ AJOUTÉ : Validation avec logs
    if (!name || !adminPin) {
        logger.warn('❌ Validation échouée : Nom ou PIN manquant');
        return res.status(400).json({
            success: false,
            message: 'Nom et PIN administrateur sont obligatoires.'
        });
    }

    if (!isValidAdminPin(adminPin)) {
        logger.warn('❌ Validation échouée : Format de PIN invalide');
        return res.status(400).json({
            success: false,
            message: 'Le PIN administrateur doit contenir exactement 4 chiffres.'
        });
    }

    if (typeof familiesEnabled !== 'boolean') {
        return res.status(400).json({ success: false, message: 'Option familles invalide.' });
    }
    if (familiesEnabled && (!Array.isArray(families) || families.length < 2 ||
        families.some(family => typeof family !== 'string' || !family.trim()))) {
        logger.warn('❌ Validation échouée : Moins de 2 familles fournies');
        return res.status(400).json({
            success: false,
            message: 'Il faut au moins 2 familles.'
        });
    }

    try {
        let code = generatePartyCode();

        // Vérifier que le code est unique
        let existingParty = await Party.findOne({ code });

        while (existingParty) {
            code = generatePartyCode();
            existingParty = await Party.findOne({ code });
        }

        const party = new Party({
            code,
            name,
            budget: budget || null,
            date: date || null,
            familiesEnabled,
            families: familiesEnabled ? families : [],
            preferCrossFamily: familiesEnabled && preferCrossFamily !== false,
            adminPinHash: await hashPin(adminPin)
        });

        await party.save();

        logger.info(`✅ Party créée avec succès`);

        res.status(201).json({
            success: true,
            party: {
                code,
                name,
                budget: party.budget,
                date: party.date,
                familiesEnabled: party.familiesEnabled !== false,
                families: party.families,
                preferCrossFamily: party.preferCrossFamily
            }
        });
    } catch (error) {
        logger.error(`❌ Erreur lors de la création de la party`);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la création de la party.'
        });
    }
}

/**
 * Récupérer les détails d'une party
 * @route GET /api/parties/:code
 */
async function getParty(req, res) {
    const { code } = req.params;

    logger.info(`GET /api/parties`);

    try {
        const party = await Party.findOne({ code });

        if (!party) {
            logger.warn(`❌ Party non trouvée`);
            return res.status(404).json({
                success: false,
                message: 'Party non trouvée.'
            });
        }

        logger.info(`✅ Party trouvée`);

        res.json({
            success: true,
            party: {
                code: party.code,
                name: party.name,
                budget: party.budget,
                date: party.date,
                familiesEnabled: party.familiesEnabled !== false,
                families: party.families,
                drawDone: party.drawDone,
                preferCrossFamily: party.preferCrossFamily
            }
        });
    } catch (error) {
        logger.error(`❌ Erreur lors de la récupération de la party`);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la récupération de la party.'
        });
    }
}

module.exports = {
    createParty,
    getParty
};
