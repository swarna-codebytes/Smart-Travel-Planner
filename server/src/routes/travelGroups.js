
const express = require('express');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// GET: View groups belonging to the logged-in user
router.get('/', authMiddleware, async (req, res) => {
    try {
        const [groups] = await db.query(
            `SELECT
                tg.id,
                tg.group_name,
                tg.trip_id,
                tg.created_by,
                tg.created_at,
                t.trip_name,
                COUNT(DISTINCT all_members.id) AS total_members
             FROM travel_groups tg
             INNER JOIN trips t ON tg.trip_id = t.id
             INNER JOIN travel_group_members my_members
                ON tg.id = my_members.group_id
             LEFT JOIN travel_group_members all_members
                ON tg.id = all_members.group_id
             WHERE my_members.user_id = ?
             GROUP BY
                tg.id, tg.group_name, tg.trip_id,
                tg.created_by, tg.created_at, t.trip_name
             ORDER BY tg.created_at DESC`,
            [req.user.id]
        );

        res.json({
            message: 'Travel groups retrieved successfully!',
            groups
        });

    } catch (error) {
        console.error('Get groups error:', error.message);

        res.status(500).json({
            message: 'Unable to retrieve travel groups.'
        });
    }
});


// POST: Create a new travel group
router.post('/', authMiddleware, async (req, res) => {
    try {
        const { group_name, trip_id } = req.body;

        if (!group_name || !group_name.trim()) {
            return res.status(400).json({
                message: 'Please enter a group name.'
            });
        }

        const tripId = Number(trip_id);

        if (!Number.isInteger(tripId) || tripId <= 0) {
            return res.status(400).json({
                message: 'Please select a valid trip.'
            });
        }

        // Check whether the trip belongs to the logged-in user
        const [trips] = await db.query(
            'SELECT id FROM trips WHERE id = ? AND user_id = ?',
            [tripId, req.user.id]
        );

        if (trips.length === 0) {
            return res.status(404).json({
                message: 'Trip not found or you do not own this trip.'
            });
        }

        // Create the travel group
        const [result] = await db.query(
            `INSERT INTO travel_groups
             (trip_id, group_name, created_by)
             VALUES (?, ?, ?)`,
            [tripId, group_name.trim(), req.user.id]
        );

        // Automatically add the creator as the group owner
        await db.query(
            `INSERT INTO travel_group_members
             (group_id, user_id, role)
             VALUES (?, ?, 'owner')`,
            [result.insertId, req.user.id]
        );

        res.status(201).json({
            message: 'Travel group created successfully!',
            groupId: result.insertId
        });

    } catch (error) {
        console.error('Create group error:', error.message);

        res.status(500).json({
            message: 'Unable to create travel group.'
        });
    }
});


// GET: View members of a travel group
router.get('/:id/members', authMiddleware, async (req, res) => {
    try {
        const groupId = Number(req.params.id);

        if (!Number.isInteger(groupId) || groupId <= 0) {
            return res.status(400).json({
                message: 'Invalid group ID.'
            });
        }

        // Check whether the logged-in user belongs to this group
        const [access] = await db.query(
            `SELECT id FROM travel_group_members
             WHERE group_id = ? AND user_id = ?`,
            [groupId, req.user.id]
        );

        if (access.length === 0) {
            return res.status(403).json({
                message: 'You do not have access to this group.'
            });
        }

        const [members] = await db.query(
            `SELECT
                u.id,
                u.name,
                u.email,
                gm.role,
                gm.joined_at
             FROM travel_group_members gm
             INNER JOIN users u ON gm.user_id = u.id
             WHERE gm.group_id = ?
             ORDER BY gm.joined_at ASC`,
            [groupId]
        );

        res.json({
            message: 'Group members retrieved successfully!',
            members
        });

    } catch (error) {
        console.error('Get members error:', error.message);

        res.status(500).json({
            message: 'Unable to retrieve group members.'
        });
    }
});


// POST: Add an existing registered user using email
router.post('/:id/members', authMiddleware, async (req, res) => {
    try {
        const groupId = Number(req.params.id);
        const { email } = req.body;

        if (!Number.isInteger(groupId) || groupId <= 0) {
            return res.status(400).json({
                message: 'Invalid group ID.'
            });
        }

        if (!email || !email.trim()) {
            return res.status(400).json({
                message: 'Please enter the member email.'
            });
        }

        // Only the group creator can add members
        const [groups] = await db.query(
            `SELECT id FROM travel_groups
             WHERE id = ? AND created_by = ?`,
            [groupId, req.user.id]
        );

        if (groups.length === 0) {
            return res.status(403).json({
                message: 'Only the group creator can add members.'
            });
        }

        // Find the registered user
        const [users] = await db.query(
            'SELECT id FROM users WHERE email = ?',
            [email.trim().toLowerCase()]
        );

        if (users.length === 0) {
            return res.status(404).json({
                message: 'No registered user found with this email.'
            });
        }

        const memberId = users[0].id;

        // Add member without creating duplicates
        const [result] = await db.query(
            `INSERT IGNORE INTO travel_group_members
             (group_id, user_id, role)
             VALUES (?, ?, 'member')`,
            [groupId, memberId]
        );

        if (result.affectedRows === 0) {
            return res.status(409).json({
                message: 'This user is already a group member.'
            });
        }

        res.status(201).json({
            message: 'Group member added successfully!'
        });

    } catch (error) {
        console.error('Add member error:', error.message);

        res.status(500).json({
            message: 'Unable to add group member.'
        });
    }
});


// DELETE: Remove a member from a group
router.delete('/:id/members/:userId', authMiddleware, async (req, res) => {
    try {
        const groupId = Number(req.params.id);
        const memberId = Number(req.params.userId);

        if (
            !Number.isInteger(groupId) || groupId <= 0 ||
            !Number.isInteger(memberId) || memberId <= 0
        ) {
            return res.status(400).json({
                message: 'Invalid group or member ID.'
            });
        }

        // Only the group creator can remove members
        const [groups] = await db.query(
            `SELECT id FROM travel_groups
             WHERE id = ? AND created_by = ?`,
            [groupId, req.user.id]
        );

        if (groups.length === 0) {
            return res.status(403).json({
                message: 'Only the group creator can remove members.'
            });
        }

        // Do not allow removal of the group owner
        const [result] = await db.query(
            `DELETE FROM travel_group_members
             WHERE group_id = ?
             AND user_id = ?
             AND role = 'member'`,
            [groupId, memberId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Member not found or cannot be removed.'
            });
        }

        res.json({
            message: 'Group member removed successfully!'
        });

    } catch (error) {
        console.error('Remove member error:', error.message);

        res.status(500).json({
            message: 'Unable to remove group member.'
        });
    }
});


// DELETE: Delete a travel group
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        const groupId = Number(req.params.id);

        if (!Number.isInteger(groupId) || groupId <= 0) {
            return res.status(400).json({
                message: 'Invalid group ID.'
            });
        }

        const [result] = await db.query(
            `DELETE FROM travel_groups
             WHERE id = ? AND created_by = ?`,
            [groupId, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Travel group not found or you are not its creator.'
            });
        }

        res.json({
            message: 'Travel group deleted successfully!'
        });

    } catch (error) {
        console.error('Delete group error:', error.message);

        res.status(500).json({
            message: 'Unable to delete travel group.'
        });
    }
});

module.exports = router;
