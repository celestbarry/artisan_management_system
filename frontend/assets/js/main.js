 // BACKEND API ADDRESS
 const API_BASE_URL = 'http://localhost:3000/api';

 // GET HTML ELEMENTS
 const artisanList = document.getElementById('artisanList');
 const loadingMessage = document.getElementById('loadingMessage');
 const emptyMessage = document.getElementById('emptyMessage');

 const searchInput = document.getElementById('searchInput');
 const tradeFilter = document.getElementById('tradeFilter');
 const locationFilter = document.getElementById('locationFilter');
 const searchButton = document.getElementById('searchButton');

 // STORE ALL ARTISANS RETRIEVED FROM THE BACKEND
 let allArtisans = [];

 // CREATE THE SEARCH SUGGESTION DROPDOWN
 const suggestionBox = document.createElement('div');

 suggestionBox.className = 'list-group position-absolute w-100 shadow d-none';

 suggestionBox.style.top = '100%';
 suggestionBox.style.left = '0';
 suggestionBox.style.zIndex = '1000';

 searchInput.parentElement.classList.add('position-relative');
 searchInput.parentElement.appendChild(suggestionBox);


 // DISPLAY ARTISAN CARDS
 function displayArtisans(artisans) {

     artisanList.replaceChildren();

     if (artisans.length === 0) {

         emptyMessage.textContent = 'No artisans found. Try another search.';
         emptyMessage.classList.remove('d-none');

         return;
     }

     emptyMessage.classList.add('d-none');

     artisans.forEach((artisan) => {

         // CREATE COLUMN
         const column = document.createElement('div');
         column.className = 'col-md-6 col-lg-4';

         // CREATE CARD
         const card = document.createElement('div');
         card.className = 'card h-100 shadow-sm';

         // CREATE IMAGE CONTAINER
         const imageContainer = document.createElement('div');
         imageContainer.className = 'd-flex gap-2 p-2';

         // CHECK FOR PORTFOLIO IMAGES
         if (artisan.image_urls && artisan.image_urls.length > 0) {

             artisan.image_urls.forEach((imageUrl) => {

                 const image = document.createElement('img');

                 image.src = imageUrl;
                 image.alt = `${artisan.name} portfolio image`;
                 image.className = 'img-fluid rounded';

                 image.style.width = `${100 / artisan.image_urls.length}%`;
                 image.style.height = '180px';
                 image.style.objectFit = 'cover';

                 imageContainer.appendChild(image);

             });

         } else {

             // SHOW PLACEHOLDER IMAGE
             const image = document.createElement('img');

             image.src = 'https://placehold.co/600x400?text=No+Portfolio+Image';
             image.alt = 'No portfolio image available';
             image.className = 'img-fluid rounded w-100';

             image.style.height = '180px';
             image.style.objectFit = 'cover';

             imageContainer.appendChild(image);

         }

         // CREATE CARD BODY
         const cardBody = document.createElement('div');
         cardBody.className = 'card-body';

         // ARTISAN NAME
         const name = document.createElement('h5');
         name.className = 'card-title';
         name.textContent = artisan.name;

         // ARTISAN TRADE
         const trade = document.createElement('p');
         trade.className = 'text-primary fw-semibold mb-2';
         trade.textContent = artisan.trade;

         // ARTISAN LOCATION
         const location = document.createElement('p');
         location.className = 'card-text text-secondary';
         location.textContent = `Location: ${artisan.location}`;

         // STARTING PRICE
         const price = document.createElement('p');
         price.className = 'card-text fw-bold';
         price.textContent = `Starting Price: ₦${Number(artisan.starting_price).toLocaleString('en-NG')}`;

         // CREATE VIEW PROFILE BUTTON
         const viewProfileButton = document.createElement('a');

         viewProfileButton.className = 'btn btn-primary w-100 mt-3';

         viewProfileButton.textContent = 'View Profile';

         // OPEN THE SELECTED ARTISAN'S DETAILS PAGE
         viewProfileButton.href = `pages/artisan-details.html?id=${encodeURIComponent(artisan.id)}`;


         // ADD DETAILS AND BUTTON TO CARD BODY
         cardBody.append(name, trade, location, price, viewProfileButton);

         // ASSEMBLE CARD
         card.append(imageContainer, cardBody);
         column.appendChild(card);

         // ADD CARD TO PAGE
         artisanList.appendChild(column);

     });

 }


 // FILTER ARTISANS
 function filterArtisans() {

     const searchTerm = searchInput.value.trim().toLowerCase();
     const selectedTrade = tradeFilter.value.toLowerCase();
     const selectedLocation = locationFilter.value.trim().toLowerCase();

     const filteredArtisans = allArtisans.filter((artisan) => {

         const matchesSearch =
             artisan.name.toLowerCase().includes(searchTerm) ||
             artisan.trade.toLowerCase().includes(searchTerm);

         const matchesTrade =
             selectedTrade === '' ||
             selectedTrade === 'all' ||
             artisan.trade.toLowerCase() === selectedTrade;

         const matchesLocation =
             artisan.location.toLowerCase().includes(selectedLocation);

         return matchesSearch && matchesTrade && matchesLocation;

     });

     displayArtisans(filteredArtisans);

 }


 // DISPLAY SEARCH SUGGESTIONS
 function showSuggestions() {

     const searchTerm = searchInput.value.trim().toLowerCase();

     suggestionBox.replaceChildren();

     if (searchTerm === '') {

         suggestionBox.classList.add('d-none');
         return;
     }

     // CREATE UNIQUE TRADE SUGGESTIONS
     const uniqueTrades = [...new Set(
         allArtisans.map((artisan) => artisan.trade)
     )];

     const suggestions = [];

     // MATCH ARTISAN NAMES
     allArtisans.forEach((artisan) => {

         if (
             artisan.name.toLowerCase().includes(searchTerm) &&
             !suggestions.some((item) => item.value === artisan.name)
         ) {

             suggestions.push({
                 value: artisan.name,
                 label: `${artisan.name} — ${artisan.trade}`,
                 type: 'Artisan'
             });

         }

     });

     // MATCH TRADES
     uniqueTrades.forEach((trade) => {

         if (trade.toLowerCase().includes(searchTerm)) {

             suggestions.push({
                 value: trade,
                 label: trade,
                 type: 'Trade'
             });

         }

     });

     // SHOW A MAXIMUM OF SIX SUGGESTIONS
     suggestions.slice(0, 6).forEach((suggestion) => {

         const button = document.createElement('button');

         button.type = 'button';
         button.className = 'list-group-item list-group-item-action';

         button.textContent = `${suggestion.label} (${suggestion.type})`;

         button.addEventListener('click', () => {

             searchInput.value = suggestion.value;

             suggestionBox.classList.add('d-none');

             filterArtisans();

         });

         suggestionBox.appendChild(button);

     });

     // SHOW OR HIDE THE DROPDOWN
     if (suggestionBox.children.length > 0) {

         suggestionBox.classList.remove('d-none');

     } else {

         suggestionBox.classList.add('d-none');

     }

 }


 // LOAD ARTISANS FROM BACKEND
 async function loadArtisans() {

     try {

         loadingMessage.classList.remove('d-none');

         const response = await fetch(`${API_BASE_URL}/artisans`);

         const result = await response.json();

         if (!response.ok || !result.success) {

             throw new Error(result.message || 'Unable to load artisans.');

         }
         if (!Array.isArray(result.data)) {

             throw new Error('Unexpected response from the server.');

         }

         allArtisans = result.data;

         filterArtisans();

     } catch (error) {

         console.error('Error loading artisans:', error);

         artisanList.replaceChildren();

         emptyMessage.textContent = 'Unable to load artisans. Please try again later.';
         emptyMessage.classList.remove('d-none');

     } finally {

         loadingMessage.classList.add('d-none');

     }

 }


 // SEARCH WHILE TYPING
 searchInput.addEventListener('input', () => {

     filterArtisans();

     showSuggestions();

 });


 // FILTER WHEN TRADE CHANGES
 tradeFilter.addEventListener('change', filterArtisans);


 // FILTER WHILE LOCATION IS ENTERED
 locationFilter.addEventListener('input', filterArtisans);


 // SEARCH BUTTON
 searchButton.addEventListener('click', () => {

     suggestionBox.classList.add('d-none');

     filterArtisans();

 });


 // CLOSE SUGGESTIONS WHEN CLICKING OUTSIDE
 document.addEventListener('click', (event) => {

     if (!searchInput.parentElement.contains(event.target)) {

         suggestionBox.classList.add('d-none');

     }

 });


 // LOAD ARTISANS WHEN PAGE OPENS
 loadArtisans();