// ============================================
// ARTISAN REGISTRATION FUNCTIONALITY
// ============================================


// 1. BACKEND URL

const API_URL = "http://localhost:3000/api";


// 2. GET HTML ELEMENTS

const artisanRegisterForm = document.getElementById("artisanRegisterForm");

const artisanName = document.getElementById("artisanName");

const artisanEmail = document.getElementById("artisanEmail");

const artisanPhone = document.getElementById("artisanPhone");

const artisanPassword = document.getElementById("artisanPassword");

const confirmPassword = document.getElementById("confirmPassword");

const registerButton = document.getElementById("registerButton");

const successMessage = document.getElementById("successMessage");

const errorMessage = document.getElementById("errorMessage");


// 3. HANDLE FORM SUBMISSION

artisanRegisterForm.addEventListener("submit", async(event) => {

    // Prevent the browser from refreshing the page.

    event.preventDefault();


    // 4. RESET PREVIOUS MESSAGES

    successMessage.classList.add("d-none");

    errorMessage.classList.add("d-none");


    // 5. CHECK FORM VALIDATION

    if (!artisanRegisterForm.checkValidity()) {

        artisanRegisterForm.classList.add("was-validated");

        return;

    }


    // 6. CHECK WHETHER PASSWORDS MATCH

    if (artisanPassword.value !== confirmPassword.value) {

        confirmPassword.setCustomValidity("Passwords do not match.");

        artisanRegisterForm.classList.add("was-validated");

        confirmPassword.reportValidity();

        return;

    }

    confirmPassword.setCustomValidity("");


    // 7. COLLECT REGISTRATION DETAILS

    const artisanData = {

        name: artisanName.value.trim(),

        email: artisanEmail.value.trim(),

        phone: artisanPhone.value.trim(),

        password: artisanPassword.value

    };


    try {

        // 8. DISABLE BUTTON WHILE PROCESSING

        registerButton.disabled = true;

        registerButton.textContent = "Creating Account...";


        // 9. SEND REGISTRATION DETAILS TO BACKEND

        const response = await fetch(`${API_URL}/auth/signup/artisan`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(artisanData)

        });


        const result = await response.json();


        // 10. CHECK BACKEND RESPONSE

        if (!response.ok || !result.success) {

            throw new Error(
                result.message || "Unable to create your artisan account."
            );

        }


        // 11. DISPLAY SUCCESS MESSAGE

        successMessage.textContent =
            "Your artisan account has been created. Please check your email and confirm your email address before logging in.";

        successMessage.classList.remove("d-none");


        // 12. CLEAR THE FORM

        artisanRegisterForm.reset();

        artisanRegisterForm.classList.remove("was-validated");


    } catch (error) {

        // 13. DISPLAY ERROR MESSAGE

        errorMessage.textContent = error.message;

        errorMessage.classList.remove("d-none");


    } finally {

        // 14. RESTORE THE REGISTER BUTTON

        registerButton.disabled = false;

        registerButton.textContent = "Create Artisan Account";

    }

});


// 15. CLEAR PASSWORD MISMATCH WHEN EITHER PASSWORD CHANGES

artisanPassword.addEventListener("input", () => {

    confirmPassword.setCustomValidity("");

});

confirmPassword.addEventListener("input", () => {

    confirmPassword.setCustomValidity("");

});