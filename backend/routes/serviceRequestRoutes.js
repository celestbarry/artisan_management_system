import express from 'express';
import {
    authenticateUser,
    requireRole
} from '../middleware/authMiddleware.js';

const router = express.Router();


// REUSABLE VALIDATION FUNCTIONS

// Check whether an ID is in the standard UUID format.
const isValidUUID = (value) => {
    return typeof value === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
};


// Check whether a date is a real calendar date in YYYY-MM-DD format.
const isValidDate = (value) => {
    if (
        typeof value !== 'string' ||
        !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value;
};


// 1. CLIENT: CREATE A SERVICE REQUEST

router.post(
    '/',
    authenticateUser,
    requireRole('client'),
    async(req, res) => {
        try {
            const {
                artisan_id,
                client_name,
                client_phone,
                description,
                preferred_date
            } = req.body || {};


            // Validate required fields.
            if (!artisan_id ||
                !client_name ||
                !client_phone ||
                !description ||
                !preferred_date
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'All fields are required.'
                });
            }


            // Validate artisan ID.
            if (!isValidUUID(artisan_id)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid artisan ID.'
                });
            }


            // Validate client name.
            if (
                typeof client_name !== 'string' ||
                client_name.trim().length === 0 ||
                client_name.trim().length > 100
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Client name must contain between 1 and 100 characters.'
                });
            }


            // Validate phone number.
            if (
                typeof client_phone !== 'string' ||
                !/^[0-9]{11}$/.test(client_phone)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Phone number must contain exactly 11 digits.'
                });
            }


            // Validate job description.
            if (
                typeof description !== 'string' ||
                description.trim().length < 10 ||
                description.trim().length > 300
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Description must contain between 10 and 300 characters.'
                });
            }


            // Validate preferred date.
            if (!isValidDate(preferred_date)) {
                return res.status(400).json({
                    success: false,
                    message: 'Preferred date must be a valid date in YYYY-MM-DD format.'
                });
            }


            // Check that the artisan exists and is active.
            const { data: artisan, error: artisanError } =
            await req.supabase
                .from('artisans')
                .select('id')
                .eq('id', artisan_id)
                .eq('is_active', true)
                .maybeSingle();

            if (artisanError) {
                throw artisanError;
            }

            if (!artisan) {
                return res.status(404).json({
                    success: false,
                    message: 'Artisan not found or is not active.'
                });
            }


            // Create the service request.
            const { data, error } = await req.supabase
                .from('service_request')
                .insert({
                    artisan_id,
                    client_id: req.user.id,
                    client_name: client_name.trim(),
                    client_phone,
                    description: description.trim(),
                    preferred_date,
                    status: 'pending'
                })
                .select()
                .single();

            if (error) {
                throw error;
            }

            return res.status(201).json({
                success: true,
                message: 'Service request created successfully.',
                data
            });

        } catch (error) {
            console.error('Create request error:', error);

            return res.status(500).json({
                success: false,
                message: 'Failed to create service request.'
            });
        }
    }
);


// 2. CLIENT: VIEW OWN REQUESTS

router.get(
    '/my-requests',
    authenticateUser,
    requireRole('client'),
    async(req, res) => {
        try {
            const { data, error } = await req.supabase
                .from('service_request')
                .select('*')
                .eq('client_id', req.user.id)
                .order('created_at', { ascending: false });

            if (error) {
                throw error;
            }

            return res.status(200).json({
                success: true,
                count: data.length,
                data
            });

        } catch (error) {
            console.error('Get client requests error:', error);

            return res.status(500).json({
                success: false,
                message: 'Failed to retrieve your requests.'
            });
        }
    }
);


// 3. ARTISAN: VIEW INCOMING REQUESTS

router.get(
    '/incoming',
    authenticateUser,
    requireRole('artisan'),
    async(req, res) => {
        try {
            // Find the logged-in artisan's profile.
            const { data: artisan, error: artisanError } =
            await req.supabase
                .from('artisans')
                .select('id')
                .eq('user_id', req.user.id)
                .maybeSingle();

            if (artisanError) {
                throw artisanError;
            }

            if (!artisan) {
                return res.status(404).json({
                    success: false,
                    message: 'Artisan profile not found.'
                });
            }


            // Retrieve requests assigned to this artisan.
            const { data, error } = await req.supabase
                .from('service_request')
                .select('*')
                .eq('artisan_id', artisan.id)
                .order('created_at', { ascending: false });

            if (error) {
                throw error;
            }

            return res.status(200).json({
                success: true,
                count: data.length,
                data
            });

        } catch (error) {
            console.error('Incoming requests error:', error);

            return res.status(500).json({
                success: false,
                message: 'Failed to retrieve incoming requests.'
            });
        }
    }
);


// 4. CLIENT: CANCEL A PENDING REQUEST

router.put(
    '/:id/cancel',
    authenticateUser,
    requireRole('client'),
    async(req, res) => {
        try {
            // Validate the request ID.
            if (!isValidUUID(req.params.id)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid service request ID.'
                });
            }


            const { data, error } = await req.supabase
                .from('service_request')
                .update({ status: 'cancelled' })
                .eq('id', req.params.id)
                .eq('client_id', req.user.id)
                .eq('status', 'pending')
                .select()
                .maybeSingle();

            if (error) {
                throw error;
            }

            if (!data) {
                return res.status(404).json({
                    success: false,
                    message: 'Request not found or cannot be cancelled.'
                });
            }

            return res.status(200).json({
                success: true,
                message: 'Service request cancelled successfully.',
                data
            });

        } catch (error) {
            console.error('Cancel request error:', error);

            return res.status(500).json({
                success: false,
                message: 'Failed to cancel service request.'
            });
        }
    }
);


// 5. ARTISAN: ACCEPT OR DECLINE A REQUEST

router.put(
    '/:id/respond',
    authenticateUser,
    requireRole('artisan'),
    async(req, res) => {
        try {
            // Validate the request ID.
            if (!isValidUUID(req.params.id)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid service request ID.'
                });
            }


            const { status } = req.body || {};


            // Only accepted or declined is allowed here.
            if (
                typeof status !== 'string' ||
                !['accepted', 'declined'].includes(status)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Status must be accepted or declined.'
                });
            }


            // Find the artisan's profile.
            const { data: artisan, error: artisanError } =
            await req.supabase
                .from('artisans')
                .select('id')
                .eq('user_id', req.user.id)
                .maybeSingle();

            if (artisanError) {
                throw artisanError;
            }

            if (!artisan) {
                return res.status(404).json({
                    success: false,
                    message: 'Artisan profile not found.'
                });
            }


            // Update only this artisan's pending request.
            const { data, error } = await req.supabase
                .from('service_request')
                .update({ status })
                .eq('id', req.params.id)
                .eq('artisan_id', artisan.id)
                .eq('status', 'pending')
                .select()
                .maybeSingle();

            if (error) {
                throw error;
            }

            if (!data) {
                return res.status(404).json({
                    success: false,
                    message: 'Request not found or has already been handled.'
                });
            }

            return res.status(200).json({
                success: true,
                message: `Request ${status} successfully.`,
                data
            });

        } catch (error) {
            console.error('Respond to request error:', error);

            return res.status(500).json({
                success: false,
                message: 'Failed to respond to request.'
            });
        }
    }
);


// 6. ARTISAN: MARK AN ACCEPTED REQUEST AS COMPLETED

router.put(
    '/:id/complete',
    authenticateUser,
    requireRole('artisan'),
    async(req, res) => {
        try {
            // Validate the request ID.
            if (!isValidUUID(req.params.id)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid service request ID.'
                });
            }


            // Find the artisan's profile.
            const { data: artisan, error: artisanError } =
            await req.supabase
                .from('artisans')
                .select('id')
                .eq('user_id', req.user.id)
                .maybeSingle();

            if (artisanError) {
                throw artisanError;
            }

            if (!artisan) {
                return res.status(404).json({
                    success: false,
                    message: 'Artisan profile not found.'
                });
            }


            // Complete only an accepted request assigned to this artisan.
            const { data, error } = await req.supabase
                .from('service_request')
                .update({ status: 'completed' })
                .eq('id', req.params.id)
                .eq('artisan_id', artisan.id)
                .eq('status', 'accepted')
                .select()
                .maybeSingle();

            if (error) {
                throw error;
            }

            if (!data) {
                return res.status(404).json({
                    success: false,
                    message: 'Request not found or is not accepted.'
                });
            }

            return res.status(200).json({
                success: true,
                message: 'Service request marked as completed.',
                data
            });

        } catch (error) {
            console.error('Complete request error:', error);

            return res.status(500).json({
                success: false,
                message: 'Failed to complete service request.'
            });
        }
    }
);


export default router;