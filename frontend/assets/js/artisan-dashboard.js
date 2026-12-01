// ============================================
// ARTISAN DASHBOARD FUNCTIONALITY
// ============================================


// 1. BACKEND URL

const API_URL = "http://localhost:3000/api";


// 2. GET SAVED LOGIN TOKEN

const accessToken = localStorage.getItem("access_token");


// 3. GET HTML ELEMENTS

const logoutButton = document.getElementById("logoutButton");

const successMessage = document.getElementById("successMessage");
const errorMessage = document.getElementById("errorMessage");
const loadingMessage = document.getElementById("loadingMessage");

const artisanProfileForm = document.getElementById("artisanProfileForm");

const artisanName = document.getElementById("artisanName");
const artisanTrade = document.getElementById("artisanTrade");
const artisanPhone = document.getElementById("artisanPhone");
const artisanLocation = document.getElementById("artisanLocation");
const artisanPrice = document.getElementById("artisanPrice");

const saveProfileButton = document.getElementById("saveProfileButton");

const portfolioForm = document.getElementById("portfolioForm");
const portfolioImages = document.getElementById("portfolioImages");
const uploadImagesButton = document.getElementById("uploadImagesButton");
const portfolioContainer = document.getElementById("portfolioContainer");

const totalRequests = document.getElementById("totalRequests");
const pendingRequests = document.getElementById("pendingRequests");
const completedRequests = document.getElementById("completedRequests");

const requestsContainer = document.getElementById("requestsContainer");
const emptyRequestsMessage = document.getElementById("emptyRequestsMessage");

const deactivateProfileButton = document.getElementById("deactivateProfileButton");


// 4. STORE THE ARTISAN PROFILE ID

let artisanProfileId = null;


// 5. MESSAGE FUNCTIONS

function showMessage(element, message) {
    element.textContent = message;
    element.classList.remove("d-none");
}

function hideMessages() {
    successMessage.classList.add("d-none");
    errorMessage.classList.add("d-none");
}

function showError(message) {
    hideMessages();
    showMessage(errorMessage, message);
}

function showSuccess(message) {
    hideMessages();
    showMessage(successMessage, message);
}


// 6. AUTHENTICATION CHECK

if (!accessToken) {
    window.location.href = "client-login.html";
}


// 7. LOGOUT FUNCTION

logoutButton.addEventListener("click", function() {
    localStorage.removeItem("access_token");
    window.location.href = "client-login.html";
});


// 8. REUSABLE API REQUEST FUNCTION

async function apiRequest(endpoint, options = {}) {

    const requestOptions = {
        ...options,

        headers: {
            "Authorization": "Bearer " + accessToken,
            ...(options.headers || {})
        }
    };

    const response = await fetch(API_URL + endpoint, requestOptions);

    let result;

    try {
        result = await response.json();
    } catch (error) {
        throw new Error("The server returned an invalid response.");
    }

    if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("access_token");
        window.location.href = "client-login.html";

        throw new Error("Your session has expired or you are not authorized.");
    }

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Something went wrong.");
    }

    return result;
}


// 9. LOAD ARTISAN PROFILE

async function loadArtisanProfile() {

    try {

        const result = await apiRequest("/artisans/mine");

        const artisan = result.data;

        artisanProfileId = artisan.id;

        artisanName.value = artisan.name || "";
        artisanTrade.value = artisan.trade || "";
        artisanPhone.value = artisan.phone || "";
        artisanLocation.value = artisan.location || "";
        artisanPrice.value = artisan.starting_price;

        renderPortfolio(artisan.image_urls || []);

        if (artisan.is_active === false) {

            showMessage(
                errorMessage,
                "Your profile is currently inactive. Clients cannot find your profile."
            );

            deactivateProfileButton.disabled = true;
            deactivateProfileButton.textContent = "Profile Deactivated";

        } else {

            deactivateProfileButton.disabled = false;
            deactivateProfileButton.textContent = "Deactivate Profile";
        }

        return true;

    } catch (error) {

        if (error.message === "You have not created an artisan profile yet.") {

            artisanProfileId = null;

            artisanProfileForm.reset();

            portfolioContainer.replaceChildren();

            return false;
        }

        throw error;
    }
}


// 10. CREATE OR UPDATE ARTISAN PROFILE

artisanProfileForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    hideMessages();

    const artisanData = {
        name: artisanName.value.trim(),
        trade: artisanTrade.value,
        phone: artisanPhone.value.trim(),
        location: artisanLocation.value.trim(),
        starting_price: Number(artisanPrice.value)
    };

    saveProfileButton.disabled = true;
    saveProfileButton.textContent = "Saving...";

    try {

        let result;

        if (artisanProfileId) {

            result = await apiRequest(
                "/artisans/" + encodeURIComponent(artisanProfileId), {
                    method: "PUT",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify(artisanData)
                }
            );

        } else {

            result = await apiRequest("/artisans", {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(artisanData)
            });
        }

        artisanProfileId = result.data.id;

        showSuccess(result.message || "Profile saved successfully.");

        await loadArtisanProfile();

        await loadIncomingRequests();

    } catch (error) {

        showError(error.message);

    } finally {

        saveProfileButton.disabled = false;
        saveProfileButton.textContent = "Save Profile";
    }
});


// 11. DISPLAY PORTFOLIO IMAGES

function renderPortfolio(images) {

    portfolioContainer.replaceChildren();

    if (!Array.isArray(images)) {
        return;
    }

    images.forEach(function(imageUrl) {

        const column = document.createElement("div");
        column.className = "col-md-4";

        const card = document.createElement("div");
        card.className = "card h-100";

        const image = document.createElement("img");
        image.src = imageUrl;
        image.alt = "Artisan portfolio photo";
        image.className = "card-img-top";
        image.style.height = "200px";
        image.style.objectFit = "cover";

        const cardBody = document.createElement("div");
        cardBody.className = "card-body";

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "btn btn-outline-danger btn-sm";
        deleteButton.textContent = "Delete Photo";

        deleteButton.addEventListener("click", function() {
            deletePortfolioImage(imageUrl);
        });

        cardBody.appendChild(deleteButton);

        card.appendChild(image);
        card.appendChild(cardBody);

        column.appendChild(card);

        portfolioContainer.appendChild(column);
    });
}


// 12. UPLOAD PORTFOLIO IMAGES

portfolioForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    hideMessages();

    if (!artisanProfileId) {

        showError("Please create your professional profile before uploading photos.");
        return;
    }

    const selectedFiles = portfolioImages.files;

    if (selectedFiles.length === 0) {

        showError("Please select at least one photo.");
        return;
    }

    uploadImagesButton.disabled = true;
    uploadImagesButton.textContent = "Uploading...";

    try {

        const formData = new FormData();

        for (let i = 0; i < selectedFiles.length; i++) {

            formData.append("images", selectedFiles[i]);
        }

        const result = await apiRequest(
            "/artisans/" + encodeURIComponent(artisanProfileId) + "/images", {
                method: "POST",
                body: formData
            }
        );

        portfolioImages.value = "";

        renderPortfolio(result.data.image_urls || []);

        showSuccess(result.message || "Portfolio photos uploaded successfully.");

    } catch (error) {

        showError(error.message);

    } finally {

        uploadImagesButton.disabled = false;
        uploadImagesButton.textContent = "Upload Photos";
    }
});


// 13. DELETE PORTFOLIO IMAGE

async function deletePortfolioImage(imageUrl) {

    const confirmed = confirm("Are you sure you want to delete this photo?");

    if (!confirmed) {
        return;
    }

    hideMessages();

    try {

        const result = await apiRequest(
            "/artisans/" + encodeURIComponent(artisanProfileId) + "/images", {
                method: "DELETE",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    imageUrl: imageUrl
                })
            }
        );

        renderPortfolio(result.data.image_urls || []);

        showSuccess(result.message || "Portfolio photo deleted successfully.");

    } catch (error) {

        showError(error.message);
    }
}


// 14. LOAD INCOMING SERVICE REQUESTS

async function loadIncomingRequests() {

    if (!artisanProfileId) {

        requestsContainer.replaceChildren();

        totalRequests.textContent = "0";
        pendingRequests.textContent = "0";
        completedRequests.textContent = "0";

        emptyRequestsMessage.classList.remove("d-none");

        return;
    }

    try {

        const result = await apiRequest("/service-requests/incoming");

        const requests = result.data || [];

        displayRequests(requests);

    } catch (error) {

        showError(error.message);
    }
}


// 15. DISPLAY SERVICE REQUESTS

function displayRequests(requests) {

    requestsContainer.replaceChildren();

    totalRequests.textContent = requests.length;

    const pendingCount = requests.filter(function(request) {
        return request.status === "pending";
    }).length;

    const completedCount = requests.filter(function(request) {
        return request.status === "completed";
    }).length;

    pendingRequests.textContent = pendingCount;
    completedRequests.textContent = completedCount;

    if (requests.length === 0) {

        emptyRequestsMessage.classList.remove("d-none");
        return;
    }

    emptyRequestsMessage.classList.add("d-none");

    requests.forEach(function(request) {

        const card = document.createElement("div");
        card.className = "card mb-3";

        const cardBody = document.createElement("div");
        cardBody.className = "card-body";

        const heading = document.createElement("h5");
        heading.textContent = "Service Request";

        const client = document.createElement("p");
        client.textContent = "Client: " + (request.client_name || "Not provided");

        const phone = document.createElement("p");
        phone.textContent = "Phone: " + (request.client_phone || "Not provided");

        const description = document.createElement("p");
        description.textContent = "Job Description: " + (request.description || "");

        const preferredDate = document.createElement("p");
        preferredDate.textContent = "Preferred Date: " + (request.preferred_date || "Not specified");

        const status = document.createElement("p");
        status.textContent = "Status: " + request.status;

        cardBody.appendChild(heading);
        cardBody.appendChild(client);
        cardBody.appendChild(phone);
        cardBody.appendChild(description);
        cardBody.appendChild(preferredDate);
        cardBody.appendChild(status);

        if (request.status === "pending") {

            const acceptButton = document.createElement("button");
            acceptButton.className = "btn btn-success btn-sm me-2";
            acceptButton.textContent = "Accept";

            acceptButton.addEventListener("click", function() {
                respondToRequest(request.id, "accepted");
            });

            const declineButton = document.createElement("button");
            declineButton.className = "btn btn-danger btn-sm";
            declineButton.textContent = "Decline";

            declineButton.addEventListener("click", function() {
                respondToRequest(request.id, "declined");
            });

            cardBody.appendChild(acceptButton);
            cardBody.appendChild(declineButton);
        }

        if (request.status === "accepted") {

            const completeButton = document.createElement("button");
            completeButton.className = "btn btn-primary btn-sm";
            completeButton.textContent = "Mark as Completed";

            completeButton.addEventListener("click", function() {
                completeRequest(request.id);
            });

            cardBody.appendChild(completeButton);
        }

        card.appendChild(cardBody);

        requestsContainer.appendChild(card);
    });
}


// 16. ACCEPT OR DECLINE A REQUEST

async function respondToRequest(requestId, status) {

    hideMessages();

    try {

        const result = await apiRequest(
            "/service-requests/" + encodeURIComponent(requestId) + "/respond", {
                method: "PUT",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    status: status
                })
            }
        );

        await loadIncomingRequests();

        showSuccess(result.message || "Service request updated successfully.");

    } catch (error) {

        showError(error.message);
    }
}


// 17. MARK A REQUEST AS COMPLETED

async function completeRequest(requestId) {

    hideMessages();

    try {

        const result = await apiRequest(
            "/service-requests/" + encodeURIComponent(requestId) + "/complete", {
                method: "PUT"
            }
        );

        await loadIncomingRequests();

        showSuccess(result.message || "Job marked as completed.");

    } catch (error) {

        showError(error.message);
    }
}


// 18. DEACTIVATE ARTISAN PROFILE

deactivateProfileButton.addEventListener("click", async function() {

    if (!artisanProfileId) {

        showError("You do not have an artisan profile to deactivate.");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to deactivate your profile? Clients will no longer find you in the directory."
    );

    if (!confirmed) {
        return;
    }

    hideMessages();

    deactivateProfileButton.disabled = true;

    try {

        const result = await apiRequest(
            "/artisans/" + encodeURIComponent(artisanProfileId) + "/deactivate", {
                method: "PATCH"
            }
        );

        showSuccess(result.message || "Your profile has been deactivated.");

        deactivateProfileButton.textContent = "Profile Deactivated";

    } catch (error) {

        showError(error.message);

        deactivateProfileButton.disabled = false;
    }
});


// 19. INITIALIZE THE DASHBOARD

async function initializeDashboard() {

    try {

        const profileExists = await loadArtisanProfile();

        if (profileExists) {

            await loadIncomingRequests();
        }

    } catch (error) {

        showError(error.message);

    } finally {

        loadingMessage.classList.add("d-none");
    }
}


// 20. START THE DASHBOARD

if (accessToken) {
    initializeDashboard();
}