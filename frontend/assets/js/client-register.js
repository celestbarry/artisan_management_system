// BACKEND API ADDRESS
const API_BASE_URL = 'http://localhost:3000/api';

// GET THE REGISTRATION FORM
const clientRegisterForm = document.getElementById('clientRegisterForm');

// GET FORM INPUTS
const clientName = document.getElementById('clientName');
const clientEmail = document.getElementById('clientEmail');
const clientPhone = document.getElementById('clientPhone');
const clientPassword = document.getElementById('clientPassword');
const confirmPassword = document.getElementById('confirmPassword');

// GET CONFIRM PASSWORD ERROR MESSAGE
const confirmPasswordFeedback = confirmPassword.nextElementSibling;

// GET MESSAGE ELEMENTS
const successMessage = document.getElementById('successMessage');
const errorMessage = document.getElementById('errorMessage');

// GET SUBMIT BUTTON
const registerButton = document.getElementById('registerButton');


// HANDLE CLIENT REGISTRATION
clientRegisterForm.addEventListener('submit', async(event) => {

    // PREVENT THE PAGE FROM RELOADING
    event.preventDefault();

    // CLEAR PREVIOUS MESSAGES
    successMessage.classList.add('d-none');
    errorMessage.classList.add('d-none');

    // REMOVE OLD VALIDATION STYLES
    clientRegisterForm.classList.remove('was-validated');


    // CHECK HTML FORM VALIDATION
    if (!clientRegisterForm.checkValidity()) {

        clientRegisterForm.classList.add('was-validated');

        return;
    }


    // CHECK WHETHER PASSWORDS MATCH
    if (clientPassword.value !== confirmPassword.value) {

        confirmPassword.setCustomValidity('Passwords do not match.');

        clientRegisterForm.classList.add('was-validated');

        // REMOVE GREEN VALIDATION STYLE
        confirmPassword.classList.remove('is-valid');

        // APPLY RED VALIDATION STYLE
        confirmPassword.classList.add('is-invalid');

        // DISPLAY THE ERROR MESSAGE
        confirmPasswordFeedback.textContent =
            'Your passwords do not match.';

        confirmPasswordFeedback.style.display = 'block';

        return;

    } else {

        confirmPassword.setCustomValidity('');

        confirmPassword.classList.remove('is-invalid');

        confirmPasswordFeedback.style.display = 'none';

    }


    // PREPARE CLIENT INFORMATION
    const clientData = {

        name: clientName.value.trim(),

        email: clientEmail.value.trim(),

        phone: clientPhone.value.trim(),

        password: clientPassword.value

    };


    try {

        // DISABLE BUTTON WHILE REGISTERING
        registerButton.disabled = true;

        registerButton.textContent = 'Creating Account...';


        // SEND REGISTRATION REQUEST TO BACKEND
        const response = await fetch(`${API_BASE_URL}/auth/signup/client`, {

            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify(clientData)

        });


        // CONVERT RESPONSE TO JAVASCRIPT DATA
        const result = await response.json();


        // CHECK WHETHER REGISTRATION FAILED
        if (!response.ok || !result.success) {

            throw new Error(
                result.message || 'Registration failed. Please try again.'
            );

        }


        // DISPLAY SUCCESS MESSAGE
        successMessage.textContent =
            'Your account has been created successfully. Please check your email if confirmation is required.';

        successMessage.classList.remove('d-none');


        // CLEAR THE FORM
        clientRegisterForm.reset();

        clientRegisterForm.classList.remove('was-validated');


    } catch (error) {

        // DISPLAY ERROR MESSAGE
        errorMessage.textContent = error.message;

        errorMessage.classList.remove('d-none');

        console.error('Client registration error:', error);


    } finally {

        // ENABLE BUTTON AGAIN
        registerButton.disabled = false;

        registerButton.textContent = 'Create Account';

    }

});

// CLEAR PASSWORD MISMATCH WHEN EITHER PASSWORD CHANGES

function clearPasswordMismatch() {

    confirmPassword.setCustomValidity('');

    confirmPassword.classList.remove('is-invalid');

    confirmPasswordFeedback.style.display = 'none';

}

clientPassword.addEventListener('input', clearPasswordMismatch);

confirmPassword.addEventListener('input', clearPasswordMismatch);