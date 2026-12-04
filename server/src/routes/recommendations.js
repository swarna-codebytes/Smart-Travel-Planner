
const express = require('express');
const db = require('../config/db');

const router = express.Router();

// Free rule-based destination recommendation system
router.get('/', async (req, res) => {
    try {
        const budget = Number(req.query.budget);
        const interest = String(req.query.interest || '')
            .trim()
            .toLowerCase();

        if (!Number.isFinite(budget) || budget <= 0) {
            return res.status(400).json({
                message: 'Please provide a valid budget.'
            });
        }

        const interestKeywords = {
            beaches: ['beach', 'coastal', 'sea'],
            mountains: ['mountain', 'snow', 'hill'],
            adventure: ['adventure', 'trekking', 'activities'],
            history: ['historic', 'history', 'fort', 'monument'],
            culture: ['culture', 'traditional', 'historic'],
            nature: ['nature', 'greenery', 'backwaters'],
            food: ['food', 'cuisine', 'restaurant']
        };

        const keywords = interestKeywords[interest] || [];

        const [destinations] = await db.query(
            `SELECT id, name, country, description, estimated_cost
             FROM destinations`
        );

        const recommendations = destinations.map(destination => {
            const description =
                `${destination.name} ${destination.description || ''}`
                .toLowerCase();

            const interestScore = keywords.reduce(
                (score, keyword) =>
                    score + (description.includes(keyword) ? 1 : 0),
                0
            );

            const estimatedCost = Number(destination.estimated_cost);

            return {
                ...destination,
                estimated_cost: estimatedCost,
                interest_score: interestScore,
                within_budget: estimatedCost <= budget,
                reason: interestScore > 0
                    ? `Matches your interest in ${interest}.`
                    : 'This destination is another option to explore.'
            };
        });

        recommendations.sort((a, b) => {
            if (a.within_budget !== b.within_budget) {
                return Number(b.within_budget) - Number(a.within_budget);
            }

            if (a.interest_score !== b.interest_score) {
                return b.interest_score - a.interest_score;
            }

            return a.estimated_cost - b.estimated_cost;
        });

        res.json({
            message: 'Destination recommendations generated successfully!',
            selected_budget: budget,
            selected_interest: interest || 'all',
            recommendations: recommendations.slice(0, 5)
        });

    } catch (error) {
        console.error('Recommendation error:', error.message);

        res.status(500).json({
            message: 'Unable to generate recommendations.'
        });
    }
});

module.exports = router;
