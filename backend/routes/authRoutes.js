 import express from 'express';
 import { supabase } from '../supabase.js';
 import { authenticateUser } from '../middleware/authMiddleware.js';

 const router = express.Router();


 // REUSABLE ACCOUNT CREATION FUNCTION
 async function createAccount(req, res, role) {

     try {

         const { email, password } = req.body;

         // CHECK REQUIRED EMAIL AND PASSWORD
         if (!email || !password) {
             return res.status(400).json({
                 success: false,
                 message: 'Email and password are required.'
             });
         }

         // CHECK EMAIL FORMAT
         if (
             typeof email !== 'string' ||
             !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
         ) {
             return res.status(400).json({
                 success: false,
                 message: 'Please provide a valid email address.'
             });
         }

         // CHECK PASSWORD LENGTH
         if (typeof password !== 'string' || password.length < 8) {
             return res.status(400).json({
                 success: false,
                 message: 'Password must contain at least 8 characters.'
             });
         }


         // PREPARE USER INFORMATION
         const userData = {
             role: role
         };


         // ADD CLIENT INFORMATION
         if (role === 'client') {

             const { name, phone } = req.body;

             if (
                 typeof name !== 'string' ||
                 name.trim().length < 2
             ) {
                 return res.status(400).json({
                     success: false,
                     message: 'Please provide your full name.'
                 });
             }

             if (
                 typeof phone !== 'string' ||
                 !/^\d{11}$/.test(phone)
             ) {
                 return res.status(400).json({
                     success: false,
                     message: 'Phone number must contain exactly 11 digits.'
                 });
             }

             userData.name = name.trim();
             userData.phone = phone;

         }


         // CREATE SUPABASE AUTH ACCOUNT
         const { data, error } = await supabase.auth.signUp({

             email: email.trim(),

             password,

             options: {
                 data: userData
             }

         });


         // HANDLE SUPABASE ERRORS
         if (error) {
             return res.status(400).json({
                 success: false,
                 message: error.message
             });
         }


         // SEND SUCCESS RESPONSE
         return res.status(201).json({

             success: true,

             message: 'Account created successfully.',

             data: {
                 user: data.user,
                 session: data.session
             }

         });


     } catch (error) {

         console.error('Account creation error:', error);

         return res.status(500).json({
             success: false,
             message: 'An unexpected error occurred during registration.'
         });

     }

 }


 // CLIENT REGISTRATION
 router.post('/signup/client', (req, res) => {

     return createAccount(req, res, 'client');

 });


 // ARTISAN REGISTRATION
 router.post('/signup/artisan', (req, res) => {

     return createAccount(req, res, 'artisan');

 });


 // USER LOGIN
 router.post('/login', async(req, res) => {

     try {

         const { email, password } = req.body;


         // CHECK REQUIRED FIELDS
         if (!email || !password) {
             return res.status(400).json({
                 success: false,
                 message: 'Email and password are required.'
             });
         }


         // SIGN IN THROUGH SUPABASE
         const { data, error } = await supabase.auth.signInWithPassword({

             email,
             password

         });


         // HANDLE LOGIN ERRORS
         if (error) {
             return res.status(401).json({
                 success: false,
                 message: error.message
             });
         }


         // SEND LOGIN SUCCESS RESPONSE
         return res.status(200).json({

             success: true,

             message: 'Login successful.',

             data: {
                 user: data.user,
                 session: data.session
             }

         });


     } catch (error) {

         console.error('Login error:', error);

         return res.status(500).json({
             success: false,
             message: 'An unexpected error occurred during login.'
         });

     }

 });

 // GET THE CURRENT LOGGED-IN USER
 router.get('/me', authenticateUser, (req, res) => {

     return res.status(200).json({

         success: true,

         message: 'User information retrieved successfully.',

         data: {
             user: {
                 id: req.user.id,
                 email: req.user.email
             },

             role: req.userRole
         }

     });

 });

 export default router;