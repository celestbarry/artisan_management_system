import express from 'express';
import { supabase } from '../supabase.js';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import {
    authenticateUser,
    requireRole
} from '../middleware/authMiddleware.js';

const router = express.Router();

// SUPABASE STORAGE CONFIGURATION
const PORTFOLIO_BUCKET = 'artisan-portfolios';

const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2 MB
const MAX_PORTFOLIO_IMAGES = 3;

// Allowed image MIME types
const ALLOWED_IMAGE_TYPES = [
    'image/jpeg',
    'image/png',
    'image/webp'
];

// Configure Multer to receive images in memory.
const portfolioUpload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: MAX_IMAGE_SIZE,
        files: MAX_PORTFOLIO_IMAGES
    },

    fileFilter: (req, file, callback) => {
        if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
            return callback(
                new Error('Only JPEG, PNG and WebP images are allowed.')
            );
        }

        callback(null, true);
    }
});

// Handle upload errors and return readable API responses.
function receivePortfolioImages(req, res, next) {
    portfolioUpload.array('images', MAX_PORTFOLIO_IMAGES)(
        req,
        res,
        (error) => {
            if (error) {
                return res.status(400).json({
                    success: false,
                    message: error.code === 'LIMIT_FILE_SIZE' ?
                        'Each image must not exceed 2 MB.' : error.code === 'LIMIT_FILE_COUNT' ?
                        'You can upload a maximum of 3 images at a time.' : error.message
                });
            }

            next();
        }
    );
}

// Verify the actual image file signature.
// This prevents someone from uploading a different file
// while pretending it is a JPEG, PNG or WebP image.
function getVerifiedImageExtension(file) {
    const buffer = file.buffer;

    const isJPEG =
        buffer.length >= 3 &&
        buffer[0] === 0xFF &&
        buffer[1] === 0xD8 &&
        buffer[2] === 0xFF;

    const isPNG =
        buffer.length >= 8 &&
        buffer.subarray(0, 8).equals(
            Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
        );

    const isWEBP =
        buffer.length >= 12 &&
        buffer.toString('ascii', 0, 4) === 'RIFF' &&
        buffer.toString('ascii', 8, 12) === 'WEBP';

    if (isJPEG && file.mimetype === 'image/jpeg') {
        return 'jpg';
    }

    if (isPNG && file.mimetype === 'image/png') {
        return 'png';
    }

    if (isWEBP && file.mimetype === 'image/webp') {
        return 'webp';
    }

    return null;
}

// Accepts standard UUID formatting before an ID is sent to Supabase.
const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUUID(value) {
    return typeof value === 'string' && UUID_PATTERN.test(value);
}

// Keep database details in the server log, not in public API responses.
function sendServerError(res, label, error) {
    console.error(`${label}:`, error);

    return res.status(500).json({
        success: false,
        message: 'An unexpected server error occurred.'
    });
}

// Validate the fields shared by profile creation and profile updates.
function validateArtisanFields(body) {
    const {
        name,
        trade,
        phone,
        location,
        starting_price
    } = body || {};

    if (
        typeof name !== 'string' || !name.trim() ||
        typeof trade !== 'string' || !trade.trim() ||
        typeof phone !== 'string' ||
        typeof location !== 'string' || !location.trim() ||
        starting_price === undefined ||
        starting_price === null ||
        starting_price === ''
    ) {
        return {
            error: 'Name, trade, phone, location and starting_price are required.'
        };
    }

    const cleanPhone = phone.trim();

    if (!/^\d{11}$/.test(cleanPhone)) {
        return {
            error: 'Phone number must contain exactly 11 digits.'
        };
    }

    if (
        typeof starting_price !== 'number' &&
        typeof starting_price !== 'string'
    ) {
        return {
            error: 'Starting price must be a valid non-negative number.'
        };
    }

    const priceText = String(starting_price).trim();

    if (!priceText) {
        return {
            error: 'Starting price must be a valid non-negative number.'
        };
    }

    const price = Number(priceText);

    if (!Number.isFinite(price) || price < 0) {
        return {
            error: 'Starting price must be a valid non-negative number.'
        };
    }

    return {
        value: {
            name: name.trim(),
            trade: trade.trim(),
            phone: cleanPhone,
            location: location.trim(),
            starting_price: price
        }
    };
}

const PUBLIC_ARTISAN_FIELDS =
    'id, name, trade, location, starting_price, image_urls';

// GET ALL ACTIVE ARTISANS
router.get('/', async(req, res) => {
    try {
        const { trade, location } = req.query;

        if (
            (trade !== undefined && typeof trade !== 'string') ||
            (location !== undefined && typeof location !== 'string')
        ) {
            return res.status(400).json({
                success: false,
                message: 'Trade and location filters must be single text values.'
            });
        }

        let query = supabase
            .from('artisans')
            .select(PUBLIC_ARTISAN_FIELDS)
            .eq('is_active', true);

        if (typeof trade === 'string' && trade.trim()) {
            query = query.eq('trade', trade.trim());
        }

        if (typeof location === 'string' && location.trim()) {
            query = query.ilike('location', `%${location.trim()}%`);
        }

        const { data, error } = await query;

        if (error) {
            return sendServerError(
                res,
                'Get active artisans error',
                error
            );
        }

        return res.status(200).json({
            success: true,
            count: data.length,
            data
        });

    } catch (error) {
        return sendServerError(
            res,
            'Get active artisans exception',
            error
        );
    }
});

// GET THE LOGGED-IN ARTISAN'S OWN PROFILE
router.get(
    '/mine',
    authenticateUser,
    requireRole('artisan'),
    async(req, res) => {
        try {
            const { data, error } = await req.supabase
                .from('artisans')
                .select(
                    'id, name, trade, phone, location, starting_price, image_urls, is_active'
                )
                .eq('user_id', req.user.id)
                .maybeSingle();

            if (error) {
                return sendServerError(
                    res,
                    'Get own artisan profile error',
                    error
                );
            }

            if (!data) {
                return res.status(404).json({
                    success: false,
                    message: 'You have not created an artisan profile yet.'
                });
            }

            return res.status(200).json({
                success: true,
                data
            });

        } catch (error) {
            return sendServerError(
                res,
                'Get own artisan profile exception',
                error
            );
        }
    }
);

// GET ONE ACTIVE ARTISAN BY ID
router.get('/:id', async(req, res) => {
    try {
        const { id } = req.params;

        if (!isValidUUID(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid artisan ID.'
            });
        }

        const { data, error } = await supabase
            .from('artisans')
            .select(PUBLIC_ARTISAN_FIELDS)
            .eq('id', id)
            .eq('is_active', true)
            .maybeSingle();

        if (error) {
            return sendServerError(
                res,
                'Get artisan by ID error',
                error
            );
        }

        if (!data) {
            return res.status(404).json({
                success: false,
                message: 'Artisan not found or profile is inactive.'
            });
        }

        return res.status(200).json({
            success: true,
            data
        });

    } catch (error) {
        return sendServerError(
            res,
            'Get artisan by ID exception',
            error
        );
    }
});

// CREATE ARTISAN PROFILE
router.post(
    '/',
    authenticateUser,
    requireRole('artisan'),
    async(req, res) => {
        try {
            const validation = validateArtisanFields(req.body);

            if (validation.error) {
                return res.status(400).json({
                    success: false,
                    message: validation.error
                });
            }

            const userSupabase = req.supabase;

            // Check whether this user already has an artisan profile.
            const {
                data: existingArtisan,
                error: existingError
            } = await userSupabase
                .from('artisans')
                .select('id')
                .eq('user_id', req.user.id)
                .maybeSingle();

            if (existingError) {
                return sendServerError(
                    res,
                    'Check existing artisan profile error',
                    existingError
                );
            }

            if (existingArtisan) {
                return res.status(409).json({
                    success: false,
                    message: 'You already have an artisan profile.'
                });
            }

            const { data, error } = await userSupabase
                .from('artisans')
                .insert({
                    user_id: req.user.id,
                    ...validation.value
                })
                .select(PUBLIC_ARTISAN_FIELDS)
                .single();

            if (error) {
                if (error.code === '23505') {
                    return res.status(409).json({
                        success: false,
                        message: 'You already have an artisan profile.'
                    });
                }

                return sendServerError(
                    res,
                    'Create artisan profile error',
                    error
                );
            }

            return res.status(201).json({
                success: true,
                message: 'Artisan profile created successfully.',
                data
            });

        } catch (error) {
            return sendServerError(
                res,
                'Create artisan profile exception',
                error
            );
        }
    }
);

// UPDATE ARTISAN PROFILE
router.put(
    '/:id',
    authenticateUser,
    requireRole('artisan'),
    async(req, res) => {
        try {
            const { id } = req.params;

            if (!isValidUUID(id)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid artisan ID.'
                });
            }

            const validation = validateArtisanFields(req.body);

            if (validation.error) {
                return res.status(400).json({
                    success: false,
                    message: validation.error
                });
            }

            const { data, error } = await req.supabase
                .from('artisans')
                .update(validation.value)
                .eq('id', id)
                .eq('user_id', req.user.id)
                .select(PUBLIC_ARTISAN_FIELDS)
                .maybeSingle();

            if (error) {
                return sendServerError(
                    res,
                    'Update artisan profile error',
                    error
                );
            }

            if (!data) {
                return res.status(404).json({
                    success: false,
                    message: 'Artisan profile not found or you are not authorized to update it.'
                });
            }

            return res.status(200).json({
                success: true,
                message: 'Artisan profile updated successfully.',
                data
            });

        } catch (error) {
            return sendServerError(
                res,
                'Update artisan profile exception',
                error
            );
        }
    }
);

// DEACTIVATE ARTISAN PROFILE
router.patch(
    '/:id/deactivate',
    authenticateUser,
    requireRole('artisan'),
    async(req, res) => {
        try {
            const { id } = req.params;

            if (!isValidUUID(id)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid artisan ID.'
                });
            }

            const { data, error } = await req.supabase
                .from('artisans')
                .update({ is_active: false })
                .eq('id', id)
                .eq('user_id', req.user.id)
                .eq('is_active', true)
                .select('id, name, is_active')
                .maybeSingle();

            if (error) {
                return sendServerError(
                    res,
                    'Deactivate artisan profile error',
                    error
                );
            }

            if (!data) {
                return res.status(404).json({
                    success: false,
                    message: 'Active artisan profile not found or you are not authorized to deactivate it.'
                });
            }

            return res.status(200).json({
                success: true,
                message: 'Artisan profile deactivated successfully.',
                data
            });

        } catch (error) {
            return sendServerError(
                res,
                'Deactivate artisan profile exception',
                error
            );
        }
    }
);

// ==========================================
// UPLOAD ARTISAN PORTFOLIO IMAGES
// ==========================================

router.post(
    '/:id/images',
    authenticateUser,
    requireRole('artisan'),
    receivePortfolioImages,
    async(req, res) => {
        const uploadedPaths = [];

        try {
            const { id } = req.params;

            // Validate artisan profile ID.
            if (!isValidUUID(id)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid artisan ID.'
                });
            }

            // At least one image must be supplied.
            if (!req.files || req.files.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Please select at least one image.'
                });
            }

            // Verify the actual file contents.
            const verifiedFiles = [];

            for (const file of req.files) {
                const extension = getVerifiedImageExtension(file);

                if (!extension) {
                    return res.status(400).json({
                        success: false,
                        message: 'An uploaded file is not a valid JPEG, PNG or WebP image.'
                    });
                }

                verifiedFiles.push({
                    file,
                    extension
                });
            }

            // Find the artisan profile belonging to the logged-in user.
            const { data: artisan, error: artisanError } =
            await req.supabase
                .from('artisans')
                .select('id, user_id, image_urls')
                .eq('id', id)
                .eq('user_id', req.user.id)
                .maybeSingle();

            if (artisanError) {
                return sendServerError(
                    res,
                    'Find artisan before image upload error',
                    artisanError
                );
            }

            if (!artisan) {
                return res.status(404).json({
                    success: false,
                    message: 'Artisan profile not found or you are not authorized.'
                });
            }

            const existingImages = artisan.image_urls || [];

            if (!Array.isArray(existingImages)) {
                return res.status(500).json({
                    success: false,
                    message: 'Artisan image data is invalid.'
                });
            }

            // Enforce the maximum of three portfolio images.
            if (existingImages.length + verifiedFiles.length > MAX_PORTFOLIO_IMAGES) {
                return res.status(400).json({
                    success: false,
                    message: `You can have a maximum of ${MAX_PORTFOLIO_IMAGES} portfolio images. You currently have ${existingImages.length}.`
                });
            }

            const newImageUrls = [];

            // Upload each verified image to Supabase Storage.
            for (const item of verifiedFiles) {
                const filePath =
                    `${req.user.id}/${randomUUID()}.${item.extension}`;

                const { error: uploadError } = await req.supabase
                    .storage
                    .from(PORTFOLIO_BUCKET)
                    .upload(filePath, item.file.buffer, {
                        contentType: item.file.mimetype,
                        upsert: false
                    });

                if (uploadError) {
                    throw uploadError;
                }

                uploadedPaths.push(filePath);

                const { data: publicUrlData } = req.supabase
                    .storage
                    .from(PORTFOLIO_BUCKET)
                    .getPublicUrl(filePath);

                newImageUrls.push(publicUrlData.publicUrl);
            }

            // Save the new image URLs in the artisan database record.
            const updatedImages = [
                ...existingImages,
                ...newImageUrls
            ];

            const { data: updatedArtisan, error: updateError } =
            await req.supabase
                .from('artisans')
                .update({
                    image_urls: updatedImages
                })
                .eq('id', id)
                .eq('user_id', req.user.id)
                .select('id, image_urls')
                .maybeSingle();

            if (updateError || !updatedArtisan) {
                // Remove uploaded files if saving the URLs fails.
                if (uploadedPaths.length > 0) {
                    const { error: cleanupError } = await req.supabase
                        .storage
                        .from(PORTFOLIO_BUCKET)
                        .remove(uploadedPaths);

                    if (cleanupError) {
                        console.error(
                            'Image cleanup error:',
                            cleanupError
                        );
                    }
                }

                if (updateError) {
                    return sendServerError(
                        res,
                        'Save artisan image URLs error',
                        updateError
                    );
                }

                return res.status(404).json({
                    success: false,
                    message: 'Artisan profile could not be updated.'
                });
            }

            return res.status(201).json({
                success: true,
                message: 'Portfolio images uploaded successfully.',
                data: updatedArtisan
            });

        } catch (error) {
            // Clean up files uploaded before an unexpected failure.
            if (uploadedPaths.length > 0) {
                const { error: cleanupError } = await req.supabase
                    .storage
                    .from(PORTFOLIO_BUCKET)
                    .remove(uploadedPaths);

                if (cleanupError) {
                    console.error(
                        'Image cleanup error:',
                        cleanupError
                    );
                }
            }

            return sendServerError(
                res,
                'Portfolio image upload exception',
                error
            );
        }
    }
);


// ==========================================
// DELETE ARTISAN PORTFOLIO IMAGE
// ==========================================

router.delete(
    '/:id/images',
    authenticateUser,
    requireRole('artisan'),
    async(req, res) => {
        try {
            const { id } = req.params;
            const { imageUrl } = req.body || {};

            if (!isValidUUID(id)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid artisan ID.'
                });
            }

            if (typeof imageUrl !== 'string' || !imageUrl.trim()) {
                return res.status(400).json({
                    success: false,
                    message: 'The image URL is required.'
                });
            }

            // Find the artisan profile belonging to the logged-in user.
            const { data: artisan, error: artisanError } =
            await req.supabase
                .from('artisans')
                .select('id, user_id, image_urls')
                .eq('id', id)
                .eq('user_id', req.user.id)
                .maybeSingle();

            if (artisanError) {
                return sendServerError(
                    res,
                    'Find artisan before image deletion error',
                    artisanError
                );
            }

            if (!artisan) {
                return res.status(404).json({
                    success: false,
                    message: 'Artisan profile not found or you are not authorized.'
                });
            }

            const existingImages = artisan.image_urls || [];

            if (!Array.isArray(existingImages)) {
                return res.status(500).json({
                    success: false,
                    message: 'Artisan image data is invalid.'
                });
            }

            // The requested URL must already belong to this artisan.
            const imageIndex = existingImages.indexOf(imageUrl);

            if (imageIndex === -1) {
                return res.status(404).json({
                    success: false,
                    message: 'Image not found in your portfolio.'
                });
            }

            // Extract the Storage path from the stored public URL.
            const imagePathMarker =
                `/storage/v1/object/public/${PORTFOLIO_BUCKET}/`;

            let parsedImageUrl;
            let filePath;

            try {
                parsedImageUrl = new URL(imageUrl);

                const markerIndex =
                    parsedImageUrl.pathname.indexOf(imagePathMarker);

                if (markerIndex === -1) {
                    throw new Error('Invalid Storage image URL.');
                }

                filePath = decodeURIComponent(
                    parsedImageUrl.pathname.slice(
                        markerIndex + imagePathMarker.length
                    )
                );

            } catch {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid portfolio image URL.'
                });
            }

            // Confirm the image belongs to the logged-in artisan.
            const pathParts = filePath.split('/');

            if (
                pathParts[0] !== req.user.id ||
                pathParts.some(part => part === '..') ||
                pathParts.length !== 2
            ) {
                return res.status(403).json({
                    success: false,
                    message: 'You are not authorized to delete this image.'
                });
            }

            // Remove the URL from the database first.
            const updatedImages = existingImages.filter(
                (url, index) => index !== imageIndex
            );

            const { data: updatedArtisan, error: updateError } =
            await req.supabase
                .from('artisans')
                .update({
                    image_urls: updatedImages
                })
                .eq('id', id)
                .eq('user_id', req.user.id)
                .select('id, image_urls')
                .maybeSingle();

            if (updateError) {
                return sendServerError(
                    res,
                    'Remove artisan image URL error',
                    updateError
                );
            }

            if (!updatedArtisan) {
                return res.status(404).json({
                    success: false,
                    message: 'Artisan profile could not be updated.'
                });
            }

            // Delete the actual file from Supabase Storage.
            const { error: storageError } = await req.supabase
                .storage
                .from(PORTFOLIO_BUCKET)
                .remove([filePath]);

            if (storageError) {
                // The URL has already been removed from the database.
                // Log the orphaned Storage file for later cleanup.
                console.error(
                    'Portfolio Storage cleanup failed:',
                    filePath,
                    storageError
                );

                return res.status(200).json({
                    success: true,
                    message: 'Image removed from your portfolio, but its Storage file could not be deleted. Administrator cleanup is required.',
                    data: updatedArtisan
                });
            }

            return res.status(200).json({
                success: true,
                message: 'Portfolio image deleted successfully.',
                data: updatedArtisan
            });

        } catch (error) {
            return sendServerError(
                res,
                'Portfolio image deletion exception',
                error
            );
        }
    }
);

export default router;