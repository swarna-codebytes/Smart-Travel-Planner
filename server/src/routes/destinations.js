
const express = require('express');
const db = require('../config/db');

const router = express.Router();

// GET: Retrieve all available destinations
router.get('/', async (req, res) => {
    try {
        const [destinations] = await db.query(
            `SELECT
                id,
                name,
                country,
                description,
                estimated_cost
             FROM destinations
             ORDER BY name ASC`
        );

        res.json({
            message: 'Destinations retrieved successfully!',
            destinations: destinations
        });

    } catch (error) {
        console.error('Get destinations error:', error.message);

        res.status(500).json({
            message: 'Unable to retrieve destinations.'
        });
    }
});

module.exports = router;
