import { createUserClient, supabase } from '../supabase.js';

// AUTHENTICATION MIDDLEWARE
export const authenticateUser = async(req, res, next) => {
    try {

        // 1. Get the authorization header
        const authHeader = req.headers.authorization;

        // 2. Check whether the token was provided
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'Authentication token is required'
            });
        }

        // 3. Extract the token
       const token = authHeader.slice(7).trim();

if (!token || token.includes(' ')) {
    return res.status(401).json({
        success: false,
        message: 'Invalid authentication token format'
    });
}

        // 4. Verify the token with Supabase
        const { data, error } = await supabase.auth.getUser(token);

        if (error || !data.user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid or expired authentication token'
            });
        }

        // 5. Create a Supabase client for this authenticated user
        const userSupabase = createUserClient(token);

        // 6. Retrieve the user's role from the database
        const { data: profile, error: profileError } = await userSupabase
            .from('user_profile')
            .select('role')
            .eq('user_id', data.user.id)
            .maybeSingle();

        if (profileError) {
            console.error('Profile lookup error:', profileError.message);

            return res.status(500).json({
                success: false,
                message: 'Could not retrieve user role'
            });
        }

        // 7. Check whether the user has a role
        if (!profile) {
            return res.status(403).json({
                success: false,
                message: 'User role not found. Contact the administrator'
            });
        }

        // 8. Attach user information to the request
        req.user = data.user;
        req.userRole = profile.role;
        req.supabase = userSupabase;

        // 9. Continue to the next middleware
        return next();

    } catch (error) {

        console.error('Authentication error:', error);

        return res.status(500).json({
            success: false,
            message: 'Authentication could not be completed'
        });
    }
};


// AUTHORIZATION MIDDLEWARE
export const requireRole = (...allowedRoles) => {

    return (req, res, next) => {

        // Check whether the user's role is permitted
        if (!allowedRoles.includes(req.userRole)) {

            return res.status(403).json({
                success: false,
                message: 'You are not authorized to perform this action'
            });
        }

        // Allow the user to continue
        return next();
    };
};