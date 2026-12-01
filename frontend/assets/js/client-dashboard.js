// ============================================
// CLIENT DASHBOARD FUNCTIONALITY
// ============================================


// 1. BACKEND URL

const API_URL = "http://localhost:3000";


// 2. GET THE ACCESS TOKEN

const accessToken = localStorage.getItem("access_token");


// 3. GET HTML ELEMENTS

const totalRequests = document.getElementById("totalRequests");

const pendingRequests = document.getElementById("pendingRequests");

const completedRequests = document.getElementById("completedRequests");

const requestsContainer = document.getElementById("requestsContainer");

const loadingMessage = document.getElementById("loadingMessage");

const emptyMessage = document.getElementById("emptyMessage");

const successMessage = document.getElementById("successMessage");

const errorMessage = document.getElementById("errorMessage");

const logoutButton = document.getElementById("logoutButton");


// 4. CHECK WHETHER THE USER IS LOGGED IN

if (!accessToken) {

    window.location.href = "login.html";

}


// 5. LOGOUT FUNCTIONALITY

logoutButton.addEventListener("click", () => {

    localStorage.removeItem("access_token");

    window.location.href = "login.html";

});


// 6. DISPLAY MESSAGES

function showMessage(element, message) {

    element.textContent = message;

    element.classList.remove("d-none");

}


// 7. HIDE MESSAGES

function hideMessages() {

    successMessage.classList.add("d-none");

    errorMessage.classList.add("d-none");

}


// 8. CREATE A REQUEST CARD

function createRequestCard(request) {

    const card = document.createElement("div");

    card.className = "card shadow-sm border-0 mb-3";


    const cardBody = document.createElement("div");

    cardBody.className = "card-body";


    const heading = document.createElement("h5");

    heading.className = "card-title";

    heading.textContent = "Service Request";


    const description = document.createElement("p");

    description.className = "mb-2";

    description.textContent = request.description;


    const artisan = document.createElement("p");

    artisan.className = "text-muted mb-2";

    artisan.textContent = `Artisan ID: ${request.artisan_id}`;


    const preferredDate = document.createElement("p");

    preferredDate.className = "mb-2";

    preferredDate.textContent = `Preferred Date: ${request.preferred_date}`;


    const status = document.createElement("span");

    status.className = "badge";


    // Give each status its own Bootstrap colour.

    const statusColors = {

        pending: "bg-warning text-dark",

        accepted: "bg-success",

        declined: "bg-danger",

        completed: "bg-primary",

        cancelled: "bg-secondary"

    };


    status.classList.add(
        ...(statusColors[request.status] || "bg-dark").split(" ")
    );

    status.textContent = request.status;


    // Add the card elements.

    cardBody.appendChild(heading);

    cardBody.appendChild(description);

    cardBody.appendChild(artisan);

    cardBody.appendChild(preferredDate);

    cardBody.appendChild(status);


    // 9. ADD CANCEL BUTTON TO PENDING REQUESTS ONLY.

    if (request.status === "pending") {

        const buttonContainer = document.createElement("div");

        buttonContainer.className = "mt-3";


        const cancelButton = document.createElement("button");

        cancelButton.className = "btn btn-outline-danger btn-sm";

        cancelButton.textContent = "Cancel Request";


        cancelButton.addEventListener("click", () => {

            cancelRequest(request.id, cancelButton);

        });


        buttonContainer.appendChild(cancelButton);

        cardBody.appendChild(buttonContainer);

    }


    card.appendChild(cardBody);

    return card;

}


// 10. GET THE CLIENT'S SERVICE REQUESTS

async function loadRequests() {

    try {

        hideMessages();

        loadingMessage.classList.remove("d-none");

        emptyMessage.classList.add("d-none");

        requestsContainer.replaceChildren();


        const response = await fetch(
            `${API_URL}/api/service-requests/my-requests`, {
                method: "GET",

                headers: {
                    "Authorization": `Bearer ${accessToken}`
                }
            }
        );


        const result = await response.json();


        if (!response.ok || !result.success) {

            if (response.status === 401 || response.status === 403) {

                localStorage.removeItem("access_token");

                window.location.href = "login.html";

                return;

            }

            throw new Error(
                result.message || "Unable to retrieve your requests."
            );

        }


        const requests = result.data;


        if (!Array.isArray(requests)) {

            throw new Error("Unexpected response from the server.");

        }


        // 11. CALCULATE DASHBOARD SUMMARY

        totalRequests.textContent = requests.length;

        pendingRequests.textContent = requests.filter(
            request => request.status === "pending"
        ).length;

        completedRequests.textContent = requests.filter(
            request => request.status === "completed"
        ).length;


        // 12. DISPLAY REQUESTS

        if (requests.length === 0) {

            emptyMessage.classList.remove("d-none");

            return;

        }


        requests.forEach(request => {

            const requestCard = createRequestCard(request);

            requestsContainer.appendChild(requestCard);

        });


    } catch (error) {

        showMessage(errorMessage, error.message);

    } finally {

        loadingMessage.classList.add("d-none");

    }

}


// 13. CANCEL A PENDING SERVICE REQUEST

async function cancelRequest(requestId, button) {

    const confirmed = window.confirm(
        "Are you sure you want to cancel this service request?"
    );


    if (!confirmed) {

        return;

    }


    try {

        hideMessages();

        button.disabled = true;

        button.textContent = "Cancelling...";


        const response = await fetch(
            `${API_URL}/api/service-requests/${requestId}/cancel`, {
                method: "PUT",

                headers: {
                    "Authorization": `Bearer ${accessToken}`
                }
            }
        );


        const result = await response.json();


        if (!response.ok || !result.success) {

            throw new Error(
                result.message || "Unable to cancel this request."
            );

        }


        // Refresh the dashboard after cancellation.
        await loadRequests();

        // Display success message after refreshing.
        showMessage(
            successMessage,
            "Service request cancelled successfully."
        );


    } catch (error) {

        showMessage(errorMessage, error.message);

        button.disabled = false;

        button.textContent = "Cancel Request";

    }

}


// 14. LOAD DASHBOARD WHEN THE PAGE OPENS

if (accessToken) {

    loadRequests();

}