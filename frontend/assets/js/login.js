// ============================================
// CLIENT LOGIN FUNCTIONALITY
// ============================================

// 1. GET HTML ELEMENTS

const LoginForm = document.getElementById("LoginForm");

const Email = document.getElementById("Email");

const Password = document.getElementById("Password");

const loginButton = document.getElementById("loginButton");

const successMessage = document.getElementById("successMessage");

const errorMessage = document.getElementById("errorMessage");


// 2. BACKEND URL

const API_URL = "http://localhost:3000";


// 3. HANDLE LOGIN FORM SUBMISSION

LoginForm.addEventListener("submit", async(event) => {

    // Prevent the browser from refreshing the page

    event.preventDefault();


    // 4. RESET PREVIOUS MESSAGES

    successMessage.classList.add("d-none");

    errorMessage.classList.add("d-none");


    // 5. CHECK FORM VALIDATION

    if (!LoginForm.checkValidity()) {

        LoginForm.classList.add("was-validated");

        return;

    }


    // 6. GET INPUT VALUES

    const email = Email.value.trim();

    const password = Password.value;


    try {

        // 7. DISABLE LOGIN BUTTON WHILE PROCESSING

        loginButton.disabled = true;

        loginButton.textContent = "Logging in...";


        // 8. SEND LOGIN DETAILS TO BACKEND

        const response = await fetch(`${API_URL}/api/auth/login`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                email,
                password
            })

        });


        const result = await response.json();


        // 9. CHECK LOGIN RESPONSE

        if (!response.ok || !result.success) {

            throw new Error(
                result.message || "Login failed. Please check your details."
            );

        }


        // 10. GET ACCESS TOKEN



        const accessToken = result.data && result.data.session && result.data.session.access_token;

        if (!accessToken) {
            throw new Error("Login succeeded but no access token was received.");
        }

        // SAVE ACCESS TOKEN FOR DASHBOARD AUTHENTICATION

        localStorage.setItem("access_token", accessToken);


        // 11. VERIFY THE USER'S ACTUAL ROLE

        const userResponse = await fetch(`${API_URL}/api/auth/me`, {

            method: "GET",

            headers: {
                "Authorization": `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            }

        });


        const userResult = await userResponse.json();


        if (!userResponse.ok || !userResult.success) {

            throw new Error("Unable to verify your account. Please try again.");

        }

        // 12. IDENTIFY THE USER'S ROLE

        let userRole = null;

        if (userResult.user && userResult.user.role) {
            userRole = userResult.user.role;

        } else if (userResult.data && userResult.data.user && userResult.data.user.role) {
            userRole = userResult.data.user.role;

        } else if (userResult.data && userResult.data.role) {
            userRole = userResult.data.role;
        }

        if (typeof userRole === "string") {
            userRole = userRole.toLowerCase();
        }


        // 13. REDIRECT ACCORDING TO USER ROLE

        let dashboardURL;

        if (userRole === "client") {

            dashboardURL = "client-dashboard.html";

        } else if (userRole === "artisan") {

            dashboardURL = "artisan-dashboard.html";

        } else {

            throw new Error("Your account has an invalid role. Please contact support.");

        }


        // 14. DISPLAY SUCCESS MESSAGE

        successMessage.textContent = "Login successful! Redirecting...";

        successMessage.classList.remove("d-none");


        // 15. REDIRECT TO THE CORRECT DASHBOARD

        setTimeout(() => {

            window.location.href = dashboardURL;

        }, 1000);


    } catch (error) {

        // REMOVE ANY TOKEN FROM AN UNSUCCESSFUL LOGIN FLOW
        localStorage.removeItem("access_token");

        // DISPLAY ERROR MESSAGE
        errorMessage.textContent = error.message;

        errorMessage.classList.remove("d-none");

    } finally {

        // RESTORE LOGIN BUTTON
        loginButton.disabled = false;

        loginButton.textContent = "Login";

    }
});