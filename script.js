// ===== Ticker strip content =====
const tickerData = [
  { pair: "EUR/USD", val: "1.0842", dir: "up" },
  { pair: "GBP/USD", val: "1.2715", dir: "down" },
  { pair: "USD/JPY", val: "156.30", dir: "up" },
  { pair: "XAU/USD", val: "2,412.6", dir: "up" },
  { pair: "USD/PKR", val: "278.45", dir: "down" },
  { pair: "AUD/USD", val: "0.6621", dir: "up" },
  { pair: "USD/CHF", val: "0.9042", dir: "down" },
  { pair: "NZD/USD", val: "0.6103", dir: "up" },
];

function renderTicker() {
  const track = document.getElementById("tickerTrack");
  const chunk = tickerData
    .map(t => {
      const arrow = t.dir === "up" ? "▲" : "▼";
      return `<span class="${t.dir}">${t.pair} ${t.val} ${arrow}</span>`;
    })
    .join("");
  // duplicate content so the scroll loop feels continuous
  track.innerHTML = chunk + chunk;
}
renderTicker();

// ===== Application form =====
const form = document.getElementById("applicationForm");
const successView = document.getElementById("successView");
const ticketIdEl = document.getElementById("ticketId");
const ticketStatusEl = document.getElementById("ticketStatus");
const summaryBox = document.getElementById("summaryBox");
const newAppBtn = document.getElementById("newAppBtn");

const STORAGE_KEY = "hkfx_batch01_applications";

function generateTicketId() {
  const stored = getStoredApplications();
  const next = String(stored.length + 1).padStart(3, "0");
  return `#HKFX-B01-${next}`;
}

function getStoredApplications() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveApplication(entry) {
  const all = getStoredApplications();
  all.push(entry);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}

// set an initial preview ticket id
ticketIdEl.textContent = generateTicketId();

const validators = {
  fullName: v => (v.trim().length >= 3 ? "" : "Enter your full name (min 3 characters)."),
  fatherName: v => (v.trim().length >= 3 ? "" : "Enter your father's full name."),
  mobile: v => (/^0\d{10}$/.test(v.replace(/[\s-]/g, "")) ? "" : "Use an 11-digit number starting with 0, e.g. 03001234567."),
  age: v => (v && Number(v) >= 16 && Number(v) <= 70 ? "" : "Age must be between 16 and 70."),
  email: v => (!v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? "" : "Enter a valid email address."),
  address: v => (v.trim().length >= 6 ? "" : "Enter your full address."),
  city: v => (v.trim().length >= 2 ? "" : "Enter your city."),
  experience: v => (v ? "" : "Select your trading experience level."),
  batchTime: v => (v ? "" : "Select a preferred batch timing."),
  agree: (v, el) => (el.checked ? "" : "You must confirm this to submit."),
};

function showError(fieldName, message) {
  const field = document.getElementById(fieldName);
  const errorEl = document.getElementById(`err-${fieldName}`);
  const wrapper = field.closest(".field");
  if (message) {
    if (wrapper) wrapper.classList.add("has-error");
    if (errorEl) errorEl.textContent = message;
  } else {
    if (wrapper) wrapper.classList.remove("has-error");
    if (errorEl) errorEl.textContent = "";
  }
}

function validateForm(data) {
  let firstInvalid = null;
  let valid = true;

  Object.keys(validators).forEach(name => {
    const el = document.getElementById(name);
    const rawValue = name === "agree" ? el.checked : (data.get(name) || "");
    const message = validators[name](rawValue, el);
    showError(name, message);
    if (message) {
      valid = false;
      if (!firstInvalid) firstInvalid = el;
    }
  });

  if (firstInvalid) firstInvalid.focus();
  return valid;
}

const experienceLabels = {
  none: "No experience",
  lt6m: "Less than 6 months",
  "6to12m": "6 months – 1 year",
  "1yplus": "1+ years",
};
const batchLabels = {
  morning: "Morning (9AM – 12PM)",
  evening: "Evening (6PM – 9PM)",
};

form.addEventListener("submit", async function (e) {
  e.preventDefault();
  const data = new FormData(form);

  if (!validateForm(data)) return;

  const ticketId = generateTicketId();
  const entry = {
    ticketId,
    fullName: data.get("fullName").trim(),
    fatherName: data.get("fatherName").trim(),
    mobile: data.get("mobile").trim(),
    email: data.get("email").trim(),
    address: data.get("address").trim(),
    city: data.get("city").trim(),
    age: data.get("age"),
    experience: data.get("experience"),
    batchTime: data.get("batchTime"),
    source: data.get("source"),
    message: data.get("message").trim(),
    submittedAt: new Date().toISOString(),
  };

  const submitBtn = form.querySelector(".submit-btn");
  const originalBtnText = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.innerHTML = "Submitting...";

  try {
    // Send the application straight to hlfxventures@gmail.com via Formspree
    const response = await fetch(form.action, {
      method: "POST",
      body: data,
      headers: { Accept: "application/json" },
    });

    if (!response.ok) throw new Error("Submission failed");

    saveApplication(entry);

    // Update ticket header
    ticketIdEl.textContent = ticketId;
    ticketStatusEl.textContent = "SUBMITTED";
    ticketStatusEl.classList.add("done");

    // Build summary
    summaryBox.innerHTML = `
      <div><span>Applicant</span><span>${escapeHtml(entry.fullName)}</span></div>
      <div><span>Father's Name</span><span>${escapeHtml(entry.fatherName)}</span></div>
      <div><span>Mobile</span><span>${escapeHtml(entry.mobile)}</span></div>
      <div><span>City</span><span>${escapeHtml(entry.city)}</span></div>
      <div><span>Experience</span><span>${experienceLabels[entry.experience] || "-"}</span></div>
      <div><span>Batch Time</span><span>${batchLabels[entry.batchTime] || "-"}</span></div>
      <div><span>Ticket ID</span><span>${entry.ticketId}</span></div>
    `;

    form.classList.add("hidden");
    successView.classList.remove("hidden");
  } catch (err) {
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalBtnText;
    alert("Something went wrong sending your application. Please check your internet connection and try again.");
  }
});

newAppBtn.addEventListener("click", function () {
  form.reset();
  document.querySelectorAll(".field").forEach(f => f.classList.remove("has-error"));
  document.querySelectorAll(".error").forEach(e => (e.textContent = ""));
  ticketStatusEl.textContent = "DRAFT";
  ticketStatusEl.classList.remove("done");
  ticketIdEl.textContent = generateTicketId();
  successView.classList.add("hidden");
  form.classList.remove("hidden");
  form.scrollIntoView({ behavior: "smooth", block: "start" });
});

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
