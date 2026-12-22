const { adminPinLimiter } = require('../middleware/rateLimit');
const express = require('express');
const router = express.Router();
const { createParty, getParty, deleteParty } = require('../controllers/partyController');
const { verifyAdminPin } = require('../middleware/auth');
const { isValidAdminPin } = require('../utils/validators');
const { verifiyPin } = require('../utils/helpers');
const Party = require('../models/Party');
const logger = require('../../logs/logger');



// POST /api/parties - créer une nouvelle party
router.post('/', createParty);

// GET /api/parties/:code - récupérer les détails d'une party
router.get('/:code', getParty);

router.delete('/:code', adminPinLimiter, verifyAdminPin, deleteParty);

// POST /api/parties/:code/verify-pin - Vérifier le PIN administrateur
router.post('/:code/verify-pin', adminPinLimiter, async (req, res) => {
    const { code } = req.params;
    const { adminPin } = req.body || {};

    logger.info('POST /api/parties/verify-pin');

    if (!isValidAdminPin(adminPin)) {
    logger.warn(`❌ Format de PIN administrateur invalide`);
    return res.status(400).json({
        success: false,
        message: 'Le PIN administrateur doit contenir exactement 4 chiffres.'
    });
}

    try {
        const party = await Party.findOne({ code });

        if (!party) {
            logger.warn(`❌ Party non trouvée`);
            return res.status(404).json({
                success: false,
                message: 'Party non trouvée'
            });
        }

        // ✅ Utiliser la fonction verifiyPin EXISTANTE
        const isPinValid = await verifiyPin(adminPin, party.adminPinHash);

        if (!isPinValid) {
            logger.warn(`❌ PIN incorrect pour la party`);
            return res.status(403).json({
                success: false,
                message: 'PIN administrateur incorrect'
            });
        }

        logger.info(`✅ PIN vérifié avec succès pour la party`);

        return res.status(200).json({
            success: true,
            message: 'PIN administrateur correct'
        });
    } catch (error) {
        logger.error(`❌ Erreur lors de la vérification du PIN`);
        return res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
});

module.exports = router;
