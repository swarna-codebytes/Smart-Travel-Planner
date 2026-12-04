
const express = require('express');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// GET: View trips belonging to the logged-in user
router.get('/', authMiddleware, async (req, res) => {
    try {
        const [trips] = await db.query(
            `SELECT
                trips.id,
                trips.trip_name,
                trips.start_date,
                trips.end_date,
                trips.budget,
                trips.destination_id,
                destinations.name AS destination_name,
                destinations.country
             FROM trips
             LEFT JOIN destinations
                ON trips.destination_id = destinations.id
             WHERE trips.user_id = ?
             ORDER BY trips.created_at DESC`,
            [req.user.id]
        );

        res.json({
            message: 'Trips retrieved successfully!',
            trips: trips
        });

    } catch (error) {
        console.error('Get trips error:', error.message);

        res.status(500).json({
            message: 'Unable to retrieve trips.'
        });
    }
});


// POST: Create a new trip
router.post('/', authMiddleware, async (req, res) => {
    try {
        const {
            trip_name,
            destination_id,
            start_date,
            end_date,
            budget
        } = req.body;

        if (!trip_name || !trip_name.trim()) {
            return res.status(400).json({
                message: 'Please enter a trip name.'
            });
        }

        if (
            budget === undefined ||
            budget === null ||
            budget === '' ||
            !Number.isFinite(Number(budget)) ||
            Number(budget) < 0
        ) {
            return res.status(400).json({
                message: 'Please enter a valid budget.'
            });
        }

        if (
            start_date &&
            end_date &&
            end_date < start_date
        ) {
            return res.status(400).json({
                message: 'End date cannot be before start date.'
            });
        }

        const [result] = await db.query(
            `INSERT INTO trips
            (user_id, destination_id, trip_name, start_date, end_date, budget)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                req.user.id,
                destination_id || null,
                trip_name.trim(),
                start_date || null,
                end_date || null,
                Number(budget)
            ]
        );

        res.status(201).json({
            message: 'Trip created successfully!',
            tripId: result.insertId
        });

    } catch (error) {
        console.error('Create trip error:', error.message);

        res.status(500).json({
            message: 'Unable to create trip.'
        });
    }
});

// PUT: Update an existing trip
router.put('/:id', authMiddleware, async (req, res) => {
    try {
        const tripId = Number(req.params.id);

        const {
            trip_name,
            destination_id,
            start_date,
            end_date,
            budget
        } = req.body;

        if (!Number.isInteger(tripId) || tripId <= 0) {
            return res.status(400).json({
                message: 'Invalid trip ID.'
            });
        }

        if (!trip_name || !trip_name.trim()) {
            return res.status(400).json({
                message: 'Please enter a trip name.'
            });
        }

        if (
            !Number.isFinite(Number(budget)) ||
            budget === '' ||
            budget === null ||
            Number(budget) < 0
        ) {
            return res.status(400).json({
                message: 'Please enter a valid budget.'
            });
        }

        if (!destination_id || !Number.isInteger(Number(destination_id))) {
            return res.status(400).json({
                message: 'Please select a valid destination.'
            });
        }

        if (!start_date || !end_date) {
            return res.status(400).json({
                message: 'Please select both travel dates.'
            });
        }

        if (end_date < start_date) {
            return res.status(400).json({
                message: 'End date cannot be before start date.'
            });
        }

        // Check whether this trip belongs to the logged-in user
        const [existingTrips] = await db.query(
            'SELECT id FROM trips WHERE id = ? AND user_id = ?',
            [tripId, req.user.id]
        );

        if (existingTrips.length === 0) {
            return res.status(404).json({
                message: 'Trip not found.'
            });
        }

        // Update trip details
        await db.query(
            `UPDATE trips
             SET trip_name = ?,
                 destination_id = ?,
                 start_date = ?,
                 end_date = ?,
                 budget = ?
             WHERE id = ? AND user_id = ?`,
            [
                trip_name.trim(),
                Number(destination_id),
                start_date,
                end_date,
                Number(budget),
                tripId,
                req.user.id
            ]
        );

        res.json({
            message: 'Trip updated successfully!'
        });

    } catch (error) {
        console.error('Update trip error:', error.message);

        res.status(500).json({
            message: 'Unable to update trip.'
        });
    }
});


// DELETE: Delete an existing trip
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        const tripId = Number(req.params.id);

        if (!Number.isInteger(tripId) || tripId <= 0) {
            return res.status(400).json({
                message: 'Invalid trip ID.'
            });
        }

        const [result] = await db.query(
            'DELETE FROM trips WHERE id = ? AND user_id = ?',
            [tripId, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Trip not found.'
            });
        }

        res.json({
            message: 'Trip deleted successfully!'
        });

    } catch (error) {
        console.error('Delete trip error:', error.message);

        res.status(500).json({
            message: 'Unable to delete trip.'
        });
    }
});

module.exports = router;
