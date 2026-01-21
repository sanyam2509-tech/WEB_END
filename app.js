// app.js
// Currency converter main JS file

const dropdowns = document.querySelectorAll(".dropdown select");
const button = document.querySelector("form button");
const fromSelect = document.querySelector(".from select");
const toSelect = document.querySelector(".to select");
const message = document.querySelector(".msg");
const historyList = document.getElementById("history-list");
const clearBtn = document.getElementById("clear-history");

// add options to dropdowns
for (let i = 0; i < dropdowns.length; i++) {
  let select = dropdowns[i];

  for (let code in countryList) {
    let opt = document.createElement("option");
    opt.value = code;
    opt.innerText = code;
    select.appendChild(opt);
  }

  select.addEventListener("change", function (e) {
    updateFlag(e.target);

    if (select.name === "from") {
      localStorage.setItem("lastFrom", select.value);
    }
    if (select.name === "to") {
      localStorage.setItem("lastTo", select.value);
    }
  });
}

// set default values
fromSelect.value = localStorage.getItem("lastFrom") || "USD";
toSelect.value = localStorage.getItem("lastTo") || "INR";

updateFlag(fromSelect);
updateFlag(toSelect);

// history stuff
function getHistory() {
  let data = localStorage.getItem("conversionHistory");
  if (data) {
    return JSON.parse(data);
  }
  return [];
}

function saveHistory(arr) {
  localStorage.setItem("conversionHistory", JSON.stringify(arr));
}

function showHistory() {
  historyList.innerHTML = "";
  let history = getHistory();

  for (let i = history.length - 1; i >= 0; i--) {
    let item = history[i];

    let li = document.createElement("li");
    li.innerText = `${item.input} ${item.from} = ${item.output} ${item.to}`;

    let delBtn = document.createElement("button");
    delBtn.innerText = "×";

    delBtn.addEventListener("click", function () {
      let all = getHistory();
      all.splice(i, 1);
      saveHistory(all);
      showHistory();
    });

    li.appendChild(delBtn);
    historyList.appendChild(li);
  }
}

if (clearBtn) {
  clearBtn.addEventListener("click", function () {
    localStorage.removeItem("conversionHistory");
    showHistory();
  });
}

// fetch exchange rate
async function convertCurrency() {
  let amountInput = document.querySelector(".amount input");
  let amount = Number(amountInput.value);

  if (!amount || amount <= 0) {
    amount = 1;
    amountInput.value = "1";
  }

  let url = `https://open.er-api.com/v6/latest/${fromSelect.value}`;

  try {
    let res = await fetch(url);
    let data = await res.json();

    let rate = data.rates[toSelect.value];
    let finalValue = (amount * rate).toFixed(4);

    message.innerText =
      amount +
      " " +
      fromSelect.value +
      " = " +
      finalValue +
      " " +
      toSelect.value;

    let history = getHistory();
    history.push({
      input: amount,
      from: fromSelect.value,
      output: finalValue,
      to: toSelect.value,
    });
    saveHistory(history);
    showHistory();
  } catch (err) {
    console.log(err);
    message.innerText = "Something went wrong!";
  }
}

// update flag
function updateFlag(select) {
  let code = select.value;
  let country = countryList[code];
  let img = select.parentElement.querySelector("img");

  if (img) {
    img.src = `https://flagsapi.com/${country}/flat/64.png`;
  }
}

// button click
button.addEventListener("click", function (e) {
  e.preventDefault();
  convertCurrency();
});

// on load
window.onload = function () {
  showHistory();
  convertCurrency();
};
