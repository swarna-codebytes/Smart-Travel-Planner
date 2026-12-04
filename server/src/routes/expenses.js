
const express = require('express');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Get expenses and budget summary for a trip
router.get('/:tripId', authMiddleware, async (req, res) => {
    try {
        const tripId = Number(req.params.tripId);

        if (!Number.isInteger(tripId) || tripId <= 0) {
            return res.status(400).json({
                message: 'Invalid trip ID.'
            });
        }

        const [trips] = await db.query(
            'SELECT id, budget FROM trips WHERE id = ? AND user_id = ?',
            [tripId, req.user.id]
        );

        if (trips.length === 0) {
            return res.status(404).json({
                message: 'Trip not found.'
            });
        }

        const [expenses] = await db.query(
            `SELECT id, expense_name, category, amount, expense_date
             FROM expenses
             WHERE trip_id = ?
             ORDER BY expense_date DESC, id DESC`,
            [tripId]
        );

        const [totals] = await db.query(
            `SELECT COALESCE(SUM(amount), 0) AS total_spent
             FROM expenses
             WHERE trip_id = ?`,
            [tripId]
        );

        const budget = Number(trips[0].budget);
        const totalSpent = Number(totals[0].total_spent);

        res.json({
            message: 'Expenses retrieved successfully!',
            expenses,
            summary: {
                budget,
                total_spent: totalSpent,
                remaining: budget - totalSpent
            }
        });

    } catch (error) {
        console.error('Get expenses error:', error.message);
        res.status(500).json({
            message: 'Unable to retrieve expenses.'
        });
    }
});


// Add a new expense
router.post('/:tripId', authMiddleware, async (req, res) => {
    try {
        const tripId = Number(req.params.tripId);
        const { expense_name, category, amount, expense_date } = req.body;

        if (!Number.isInteger(tripId) || tripId <= 0) {
            return res.status(400).json({
                message: 'Invalid trip ID.'
            });
        }

        if (!expense_name || !expense_name.trim()) {
            return res.status(400).json({
                message: 'Expense name is required.'
            });
        }

        const allowedCategories = [
            'Accommodation',
            'Food',
            'Transport',
            'Activities',
            'Other'
        ];

        if (!allowedCategories.includes(category)) {
            return res.status(400).json({
                message: 'Please select a valid expense category.'
            });
        }

        if (
            amount === undefined ||
            amount === null ||
            amount === '' ||
            !Number.isFinite(Number(amount)) ||
            Number(amount) <= 0
        ) {
            return res.status(400).json({
                message: 'Enter a valid expense amount.'
            });
        }

        const [trips] = await db.query(
            'SELECT id FROM trips WHERE id = ? AND user_id = ?',
            [tripId, req.user.id]
        );

        if (trips.length === 0) {
            return res.status(404).json({
                message: 'Trip not found.'
            });
        }

        const [result] = await db.query(
            `INSERT INTO expenses
             (trip_id, expense_name, category, amount, expense_date)
             VALUES (?, ?, ?, ?, ?)`,
            [
                tripId,
                expense_name.trim(),
                category,
                Number(amount),
                expense_date || null
            ]
        );

        res.status(201).json({
            message: 'Expense added successfully!',
            expenseId: result.insertId
        });

    } catch (error) {
        console.error('Add expense error:', error.message);
        res.status(500).json({
            message: 'Unable to add expense.'
        });
    }
});


// Delete an expense
router.delete('/:tripId/:expenseId', authMiddleware, async (req, res) => {
    try {
        const tripId = Number(req.params.tripId);
        const expenseId = Number(req.params.expenseId);

        if (
            !Number.isInteger(tripId) || tripId <= 0 ||
            !Number.isInteger(expenseId) || expenseId <= 0
        ) {
            return res.status(400).json({
                message: 'Invalid trip or expense ID.'
            });
        }

        const [result] = await db.query(
            `DELETE expenses
             FROM expenses
             INNER JOIN trips ON expenses.trip_id = trips.id
             WHERE expenses.id = ?
             AND expenses.trip_id = ?
             AND trips.user_id = ?`,
            [expenseId, tripId, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Expense not found.'
            });
        }

        res.json({
            message: 'Expense deleted successfully!'
        });

    } catch (error) {
        console.error('Delete expense error:', error.message);
        res.status(500).json({
            message: 'Unable to delete expense.'
        });
    }
});

module.exports = router;
