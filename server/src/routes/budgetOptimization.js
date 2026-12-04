
const express = require('express');
const db = require('../config/db');

const router = express.Router();

// Smart Budget Optimization API
router.get('/', async (req, res) => {
    try {
        const budget = Number(req.query.budget);
        const destinationId = Number(req.query.destinationId);

        // Validate budget
        if (!Number.isFinite(budget) || budget <= 0) {
            return res.status(400).json({
                message: 'Please provide a valid travel budget.'
            });
        }

        // Get all available destinations
        const [destinations] = await db.query(
            `SELECT id, name, country, description, estimated_cost
             FROM destinations`
        );

        // Convert database costs into numbers
        const formattedDestinations = destinations.map(destination => ({
            ...destination,
            estimated_cost: Number(destination.estimated_cost)
        }));

        // Find the currently selected destination
        const currentDestination = formattedDestinations.find(
            destination => destination.id === destinationId
        );

        // Find destinations that fit within the budget
        const affordableDestinations = formattedDestinations
            .filter(destination => destination.estimated_cost <= budget)
            .sort((a, b) => b.estimated_cost - a.estimated_cost);

        // Find cheaper alternatives to the selected destination
        const cheaperAlternatives = currentDestination
            ? affordableDestinations
                .filter(destination =>
                    destination.id !== currentDestination.id &&
                    destination.estimated_cost < currentDestination.estimated_cost
                )
                .map(destination => ({
                    ...destination,
                    potential_savings:
                        currentDestination.estimated_cost -
                        destination.estimated_cost
                }))
            : [];

        // Calculate the current budget position
        const budgetDifference = currentDestination
            ? budget - currentDestination.estimated_cost
            : null;

        res.json({
            message: 'Budget optimization completed successfully!',
            selected_budget: budget,
            current_destination: currentDestination || null,
            budget_difference: budgetDifference,
            affordable_destinations: affordableDestinations,
            cheaper_alternatives: cheaperAlternatives
        });

    } catch (error) {
        console.error('Budget optimization error:', error.message);

        res.status(500).json({
            message: 'Unable to optimize your travel budget.'
        });
    }
});

module.exports = router;
