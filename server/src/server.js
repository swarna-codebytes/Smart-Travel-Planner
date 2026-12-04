
const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Database connection
const db = require('./config/db');

// Import API routes
const authRoutes = require('./routes/auth');
const tripRoutes = require('./routes/trips');
const destinationRoutes = require('./routes/destinations');
const expenseRoutes = require('./routes/expenses');
const recommendationRoutes = require('./routes/recommendations');
const budgetOptimizationRoutes = require('./routes/budgetOptimization');
const travelGroupRoutes = require('./routes/travelGroups');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/destinations', destinationRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/budget-optimization', budgetOptimizationRoutes);
app.use('/api/travel-groups', travelGroupRoutes);

// Welcome route
app.get('/', (req, res) => {
    res.send('Welcome to Smart Travel Planner Backend!');
});

// Backend test route
app.get('/api/test', (req, res) => {
    res.json({
        message: 'Smart Travel Planner API is working successfully!'
    });
});

// Database connection test route
app.get('/api/db-test', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT DATABASE() AS database_name');

        res.json({
            message: 'MySQL connected successfully!',
            database: rows[0].database_name
        });

    } catch (error) {
        console.error('Database connection error:', error.message);

        res.status(500).json({
            message: 'Database connection failed.'
        });
    }
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
