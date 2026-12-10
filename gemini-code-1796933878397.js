// Starter seed data matching QuickBuck PRD job types
const defaultJobs = [
  {
    id: "1",
    title: "Campus Energy Drink Sampler",
    company: "Volt Beverage Co.",
    category: "Brand Ambassador",
    pay: "$24/hr (3 hrs)",
    location: "Student Union Plaza",
    datetime: "Fri, Dec 13 • 11:00 AM – 2:00 PM",
    description: "Hand out chilled product samples between classes and share a QR code for a free 4-pack giveaway. Must be outgoing and punctual."
  },
  {
    id: "2",
    title: "Saturday Night Concert Event Staff",
    company: "Coastal Live Events",
    category: "Event Staff",
    pay: "$110 flat (5 hrs)",
    location: "Downtown Pavilion",
    datetime: "Sat, Dec 14 • 6:00 PM – 11:00 PM",
    description: "Assist with wristband check-in, VIP area access, and crowd flow for a local indie concert. Free meal included during break."
  },
  {
    id: "3",
    title: "Local Cafe Flyer Drop",
    company: "Daily Grind Coffee",
    category: "Flyer Distribution",
    pay: "$22/hr (2 hrs)",
    location: "College Town Main St.",
    datetime: "Sun, Dec 15 • 10:00 AM – 12:00 PM",
    description: "Distribute BOGO coffee coupons around busy pedestrian walkways and approved campus bulletin boards."
  }
];

// State management (persisted in localStorage for instant MVP testing)
let jobs = JSON.parse(localStorage.getItem("qb_jobs")) || defaultJobs;
let savedIds = JSON.parse(localStorage.getItem("qb_saved")) || [];
let profile = JSON.parse(localStorage.getItem("qb_profile")) || {
  name: "",
  college: "",
  email: ""
};

// DOM Elements
const jobFeedEl = document.getElementById("job-feed");
const savedListEl = document.getElementById("saved-jobs-list");
const savedCountEl = document.getElementById("saved-count");
const categoryFilterEl = document.getElementById("category-filter");
const modalEl = document.getElementById("job-modal");

// Navigation Tabs
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

// Save state helper
function persistState() {
  localStorage.setItem("qb_jobs", JSON.stringify(jobs));
  localStorage.setItem("qb_saved", JSON.stringify(savedIds));
  savedCountEl.textContent = savedIds.length;
}

// Toggle Save Job
function toggleSaveJob(id) {
  if (savedIds.includes(id)) {
    savedIds = savedIds.filter((item) => item !== id);
  } else {
    savedIds.push(id);
  }
  persistState();
  renderAll();
}

// Open Job Details Modal
function openJobModal(job) {
  const isSaved = savedIds.includes(job.id);
  document.getElementById("modal-category").textContent = job.category;
  document.getElementById("modal-title").textContent = job.title;
  document.getElementById("modal-company").textContent = job.company;
  document.getElementById("modal-pay").textContent = job.pay;
  document.getElementById("modal-datetime").textContent = job.datetime;
  document.getElementById("modal-location").textContent = job.location;
  document.getElementById("modal-desc").textContent = job.description;

  const saveBtn = document.getElementById("modal-save-btn");
  saveBtn.textContent = isSaved ? "Saved to Dashboard ✓" : "Add to My Dashboard";
  saveBtn.onclick = () => {
    toggleSaveJob(job.id);
    openJobModal(job);
  };

  modalEl.classList.remove("hidden");
}

document.getElementById("close-modal").addEventListener("click", () => {
  modalEl.classList.add("hidden");
});
modalEl.addEventListener("click", (e) => {
  if (e.target === modalEl) modalEl.classList.add("hidden");
});

// Create Job Card HTML
function createJobCard(job, isDashboard = false) {
  const isSaved = savedIds.includes(job.id);
  const card = document.createElement("article");
  card.className = "card job-card";
  card.innerHTML = `
    <div>
      <div class="card-top">
        <h3>${job.title}</h3>
        <span class="pay-badge">${job.pay}</span>
      </div>
      <p class="company-name">${job.company}</p>
      <div class="job-meta">
        <div>📍 ${job.location}</div>
        <div>🗓️ ${job.datetime}</div>
      </div>
      <p class="job-snippet">${job.description.slice(0, 95)}...</p>
    </div>
    <div class="card-actions">
      <button class="btn-secondary details-btn">Details</button>
      <button class="btn-primary save-btn">
        ${isDashboard ? "Remove" : isSaved ? "Saved ✓" : "Save Job"}
      </button>
    </div>
  `;

  card.querySelector(".details-btn").addEventListener("click", () => openJobModal(job));
  card.querySelector(".save-btn").addEventListener("click", () => toggleSaveJob(job.id));
  return card;
}

// Render Feed & Dashboard
function renderAll() {
  const selectedCategory = categoryFilterEl.value;
  const filteredJobs = selectedCategory === "all"
    ? jobs
    : jobs.filter((j) => j.category === selectedCategory);

  jobFeedEl.innerHTML = "";
  filteredJobs.forEach((job) => jobFeedEl.appendChild(createJobCard(job, false)));

  const savedJobs = jobs.filter((j) => savedIds.includes(j.id));
  savedListEl.innerHTML = savedJobs.length
    ? ""
    : `<p class="subtitle">No saved gigs yet. Browse the Home tab and tap "Save Job".</p>`;
  savedJobs.forEach((job) => savedListEl.appendChild(createJobCard(job, true)));

  savedCountEl.textContent = savedIds.length;
}

categoryFilterEl.addEventListener("change", renderAll);

// Admin Form Submission
document.getElementById("admin-job-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const newJob = {
    id: Date.now().toString(),
    title: document.getElementById("job-title").value.trim(),
    company: document.getElementById("job-company").value.trim(),
    pay: document.getElementById("job-pay").value.trim(),
    category: document.getElementById("job-category").value,
    location: document.getElementById("job-location").value.trim(),
    datetime: document.getElementById("job-datetime").value.trim(),
    description: document.getElementById("job-desc").value.trim()
  };

  jobs.unshift(newJob);
  persistState();
  renderAll();
  e.target.reset();
  document.querySelector('[data-tab="home"]').click();
});

// Profile Form
document.getElementById("prof-name").value = profile.name;
document.getElementById("prof-college").value = profile.college;
document.getElementById("prof-email").value = profile.email;

document.getElementById("profile-form").addEventListener("submit", (e) => {
  e.preventDefault();
  profile = {
    name: document.getElementById("prof-name").value.trim(),
    college: document.getElementById("prof-college").value.trim(),
    email: document.getElementById("prof-email").value.trim()
  };
  localStorage.setItem("qb_profile", JSON.stringify(profile));
  const statusEl = document.getElementById("profile-status");
  statusEl.textContent = "Profile saved!";
  setTimeout(() => (statusEl.textContent = ""), 2500);
});

// Initial Render
renderAll();