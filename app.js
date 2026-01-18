/*
  app.js
  - Main behavior for the Currency Converter UI.
  - Populates currency selects, updates flag icons, fetches exchange rates,
    and updates the result displayed to the user.
*/

// Base API URL used for fetching current exchange rates (open.er-api.com provides free per-base latest rates)
const BASE_URL = "https://api.exchangerate.host/latest";

// DOM element references used throughout the script
const dropdowns = document.querySelectorAll(".dropdown select");
const btn = document.querySelector("form button");
const fromCurr = document.querySelector(".from select");
const toCurr = document.querySelector(".to select");
const msg = document.querySelector(".msg");
const historyListEl = document.getElementById('history-list');
const clearHistoryBtn = document.getElementById('clear-history');

// Populate both select elements using the currency-to-country mapping in codes.js
for (let select of dropdowns) {
  // loop over currency codes and create <option> nodes
  for (let currCode in countryList) {
    if (!Object.prototype.hasOwnProperty.call(countryList, currCode)) continue;
    let newOption = document.createElement("option");
    newOption.innerText = currCode;
    newOption.value = currCode;
    select.append(newOption);
  }

  // Update the flag image when the user changes the selection
  select.addEventListener("change", (evt) => {
    // save only the changed select to localStorage
    if (select.name === 'from') localStorage.setItem('lastFrom', select.value);
    if (select.name === 'to') localStorage.setItem('lastTo', select.value);
    updateFlag(evt.target);
  });
}

// After options are populated, restore saved selections (or fall back to defaults)
const savedFrom = localStorage.getItem('lastFrom') || 'USD';
const savedTo = localStorage.getItem('lastTo') || 'INR';
fromCurr.value = savedFrom;
toCurr.value = savedTo;
updateFlag(fromCurr);
updateFlag(toCurr);

// History utilities: persist results in localStorage and render the list
const HISTORY_KEY = 'conversionHistory';
function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.warn('Failed to parse history from storage', e);
    return [];
  }
}
function saveHistory(hist) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(hist));
}
function renderHistory() {
  historyListEl.innerHTML = '';
  const hist = loadHistory();
  hist.slice().reverse().forEach((item, idx) => {
    const li = document.createElement('li');
    li.className = 'history-item';
    li.innerText = `${item.input} ${item.from} = ${item.output} ${item.to}`;

    const del = document.createElement('button');
    del.className = 'history-delete';
    del.setAttribute('aria-label', 'Delete history item');
    del.innerText = '×';
    del.addEventListener('click', () => {
      // remove this item (note hist is in chronological order)
      const original = loadHistory();
      // compute index in original array
      const originalIndex = original.length - 1 - idx;
      original.splice(originalIndex, 1);
      saveHistory(original);
      renderHistory();
    });

    li.appendChild(del);
    historyListEl.appendChild(li);
  });
}

if (clearHistoryBtn) {
  clearHistoryBtn.addEventListener('click', () => {
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
  });
}

// Fetches the exchange rate and updates the UI
const updateExchangeRate = async () => {
  // read and validate amount input
  let amount = document.querySelector(".amount input");
  let amtVal = parseFloat(amount.value);
  if (isNaN(amtVal) || amtVal <= 0) {
    amtVal = 1;
    amount.value = "1";
  }

  // Construct URL to fetch latest rates for the selected base currency
  const URL = `https://open.er-api.com/v6/latest/${fromCurr.value}`;
   try {
     console.log('Fetching exchange rate URL:', URL);
     let response = await fetch(URL);
     console.log('Fetch completed. response.ok:', response.ok, 'status:', response.status);
     if (!response.ok) throw new Error(`Network error: ${response.status}`);
     let data = await response.json();
     console.log('Response JSON:', data);
     // open.er-api.com returns rates in data.rates (e.g. { rates: { INR: 80 } })
     let rate = data.rates && data.rates[toCurr.value];
     console.log('Extracted rate for', toCurr.value, rate);
     if (typeof rate !== 'number') throw new Error('Rate not found in response');

     // calculate and display final amount
     let finalAmount = (amtVal * rate).toFixed(4);
     msg.innerText = `${amtVal} ${fromCurr.value} = ${finalAmount} ${toCurr.value}`;
    // Persist to history
    const hist = loadHistory();
    hist.push({ input: amtVal, from: fromCurr.value, output: finalAmount, to: toCurr.value, ts: Date.now() });
    saveHistory(hist);
    renderHistory();
   } catch (err) {
     console.error(err);
     msg.innerText = 'Could not fetch exchange rate. See console for details.';
   }
};

// Update the flag image shown next to a select element
function updateFlag(element) {
  let currCode = element.value;
  let countryCode = countryList[currCode] || 'UN';
  let newSrc = `https://flagsapi.com/${countryCode}/flat/64.png`;
  let img = element.parentElement.querySelector("img");
  if (img) img.src = newSrc;
}

// Hook up button and initial load
btn.addEventListener("click", (evt) => {
  evt.preventDefault();
  updateExchangeRate();
});

window.addEventListener("load", () => {
  renderHistory();
  updateExchangeRate();
});