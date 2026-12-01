 // ============================================
 // ARTISAN DETAILS AND SERVICE REQUEST
 // ============================================


 // 1. BACKEND API ADDRESS

 const API_BASE_URL = 'http://localhost:3000/api';


 // 2. GET ARTISAN DETAILS HTML ELEMENTS

 const loadingMessage = document.getElementById('loadingMessage');
 const errorMessage = document.getElementById('errorMessage');
 const artisanDetails = document.getElementById('artisanDetails');

 const artisanName = document.getElementById('artisanName');
 const artisanTrade = document.getElementById('artisanTrade');
 const artisanLocation = document.getElementById('artisanLocation');
 const artisanPrice = document.getElementById('artisanPrice');
 const portfolioImages = document.getElementById('portfolioImages');

 const requestServiceButton = document.getElementById('requestServiceButton');


 // 3. GET SERVICE REQUEST FORM ELEMENTS

 const serviceRequestSection = document.getElementById('serviceRequestSection');
 const serviceRequestForm = document.getElementById('serviceRequestForm');

 const clientName = document.getElementById('clientName');
 const clientPhone = document.getElementById('clientPhone');
 const jobDescription = document.getElementById('jobDescription');
 const preferredDate = document.getElementById('preferredDate');

 const requestSuccessMessage = document.getElementById('requestSuccessMessage');
 const requestErrorMessage = document.getElementById('requestErrorMessage');

 const submitRequestButton = document.getElementById('submitRequestButton');
 const cancelRequestFormButton = document.getElementById('cancelRequestFormButton');


 // 4. GET ARTISAN ID FROM PAGE URL

 const urlParameters = new URLSearchParams(window.location.search);

 const artisanId = urlParameters.get('id');


 // 5. SET THE EARLIEST ALLOWED SERVICE DATE

 const today = new Date();

 const localToday = [
     today.getFullYear(),
     String(today.getMonth() + 1).padStart(2, '0'),
     String(today.getDate()).padStart(2, '0')
 ].join('-');

 preferredDate.min = localToday;


 // 6. LOAD SELECTED ARTISAN DETAILS

 async function loadArtisanDetails() {

     try {

         if (!artisanId) {
             throw new Error('No artisan ID was provided.');
         }

         const response = await fetch(
             `${API_BASE_URL}/artisans/${encodeURIComponent(artisanId)}`
         );

         const result = await response.json();

         if (!response.ok || !result.success || !result.data) {
             throw new Error(
                 result.message || 'Unable to retrieve artisan details.'
             );
         }

         const artisan = result.data;


         // DISPLAY ARTISAN INFORMATION

         artisanName.textContent = artisan.name;
         artisanTrade.textContent = artisan.trade;
         artisanLocation.textContent = artisan.location;

         artisanPrice.textContent = Number(artisan.starting_price)
             .toLocaleString('en-NG');


         // DISPLAY PORTFOLIO IMAGES

         portfolioImages.replaceChildren();

         if (artisan.image_urls && artisan.image_urls.length > 0) {

             artisan.image_urls.forEach((imageUrl) => {

                 const imageColumn = document.createElement('div');

                 imageColumn.className = 'col-12';

                 const image = document.createElement('img');

                 image.src = imageUrl;
                 image.alt = `${artisan.name}'s portfolio work`;
                 image.className = 'img-fluid rounded shadow-sm w-100';

                 image.style.maxHeight = '350px';
                 image.style.objectFit = 'cover';

                 imageColumn.appendChild(image);

                 portfolioImages.appendChild(imageColumn);

             });

         } else {

             const message = document.createElement('p');

             message.className = 'text-muted';

             message.textContent = 'No portfolio images available yet.';

             portfolioImages.appendChild(message);

         }


         // SHOW ARTISAN DETAILS

         loadingMessage.classList.add('d-none');

         artisanDetails.classList.remove('d-none');


     } catch (error) {

         console.error('Error loading artisan details:', error);

         loadingMessage.classList.add('d-none');

         errorMessage.textContent = error.message;

         errorMessage.classList.remove('d-none');

     }

 }


 // 7. OPEN SERVICE REQUEST FORM

 requestServiceButton.addEventListener('click', () => {

     const accessToken = localStorage.getItem('access_token');

     if (!accessToken) {

         alert('Please log in with your client account to request a service.');

         window.location.href = 'login.html';

         return;

     }

     requestSuccessMessage.classList.add('d-none');
     requestErrorMessage.classList.add('d-none');

     serviceRequestSection.classList.remove('d-none');

     serviceRequestSection.scrollIntoView({
         behavior: 'smooth',
         block: 'start'
     });

 });


 // 8. CLOSE SERVICE REQUEST FORM

 cancelRequestFormButton.addEventListener('click', () => {

     serviceRequestSection.classList.add('d-none');

     serviceRequestForm.reset();

     requestSuccessMessage.classList.add('d-none');
     requestErrorMessage.classList.add('d-none');

 });


 // 9. SUBMIT SERVICE REQUEST

 serviceRequestForm.addEventListener('submit', async(event) => {

     event.preventDefault();

     requestSuccessMessage.classList.add('d-none');
     requestErrorMessage.classList.add('d-none');


     // CHECK CLIENT LOGIN

     const accessToken = localStorage.getItem('access_token');

     if (response.status === 401) {

         localStorage.removeItem('access_token');

         window.location.href = 'login.html';

         return;

     }


     // GET FORM VALUES

     const requestData = {

         artisan_id: artisanId,

         client_name: clientName.value.trim(),

         client_phone: clientPhone.value.trim(),

         description: jobDescription.value.trim(),

         preferred_date: preferredDate.value

     };


     try {

         submitRequestButton.disabled = true;

         submitRequestButton.textContent = 'Submitting...';


         // SEND REQUEST TO BACKEND

         const response = await fetch(
             `${API_BASE_URL}/service-requests`, {

                 method: 'POST',

                 headers: {

                     'Content-Type': 'application/json',

                     'Authorization': `Bearer ${accessToken}`

                 },

                 body: JSON.stringify(requestData)

             }
         );


         const result = await response.json();


         // CHECK BACKEND RESPONSE

         if (!response.ok || !result.success) {

             if (response.status === 401) {

                 localStorage.removeItem('access_token');

                 throw new Error(
                     'Your login session has expired. Please log in again.'
                 );

             }

             if (response.status === 403) {

                 throw new Error(
                     'Only clients can submit service requests. Please use a client account.'
                 );

             }

             throw new Error(
                 result.message || 'Unable to submit your service request.'
             );

         }


         // DISPLAY SUCCESS MESSAGE

         serviceRequestForm.reset();

         requestSuccessMessage.textContent =
             result.message || 'Your service request was submitted successfully!';

         requestSuccessMessage.classList.remove('d-none');

         requestSuccessMessage.scrollIntoView({
             behavior: 'smooth',
             block: 'center'
         });


     } catch (error) {

         console.error('Service request error:', error);

         requestErrorMessage.textContent = error.message;

         requestErrorMessage.classList.remove('d-none');


     } finally {

         submitRequestButton.disabled = false;

         submitRequestButton.textContent = 'Submit Service Request';

     }

 });


 // 10. LOAD ARTISAN DETAILS WHEN PAGE OPENS

 loadArtisanDetails();