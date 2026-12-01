import express from 'express';

import artisanRoutes from './routes/artisanRoutes.js';
import authRoutes from './routes/authRoutes.js';
import cors from 'cors';

import { authenticateUser} from './middleware/authMiddleware.js';

import serviceRequestRoutes from './routes/serviceRequestRoutes.js';

const app = express();

// Middleware
app.use(express.json());

app.use(cors({
    origin: 'http://127.0.0.1:5500'
}));


// Root route
app.get('/', (req, res) => {
    res.send('Artisan Management System API is running');
});

// Authentication routes
app.use('/api/auth', authRoutes);

// Artisan routes
app.use('/api/artisans', artisanRoutes);

// Service_request route

app.use('/api/service-requests', serviceRequestRoutes);

// Check logged-in user
app.get('/api/auth/me', authenticateUser, (req, res) => {
    res.status(200).json({
        success: true,
        message: 'User authenticated successfully',
        user: {
            id: req.user.id,
            email: req.user.email,
            role: req.userRole
        }
    });
});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});