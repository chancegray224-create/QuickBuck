import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  arrayUnion,
  arrayRemove,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDeUWnOggOVod9zMXcSuTLJRiI60c3r0AI",
  authDomain: "quickbuck-67630.firebaseapp.com",
  projectId: "quickbuck-67630",
  storageBucket: "quickbuck-67630.firebasestorage.app",
  messagingSenderId: "356788125583",
  appId: "1:356788125583:web:98a022965fc949f52fd5fa",
  measurementId: "G-J3CKGXMMB8"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const ADMIN_UID = "wMeCTu2QWROWg0hSmUZoxqgy4UI2";

// App State
let currentUser = null;
let jobs = [];
let savedIds = [];

// DOM Elements
const jobFeedEl = document.getElementById("job-feed");
const savedListEl = document.getElementById("saved-jobs-list");
const savedCountEl = document.getElementById("saved-count");
const categoryFilterEl = document.getElementById("category-filter");
const modalEl = document.getElementById("job-modal");

// Tab Switching
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

// 2. Real-Time Listener for Jobs Collection
const jobsQuery = query(collection(db, "jobs"), orderBy("createdAt", "desc"));
onSnapshot(jobsQuery, (snapshot) => {
  jobs = snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data()
  }));
  renderAll();
});

// 3. Auth State Listener (Loads Student Profile & Saved Jobs)
onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  const adminBtn = document.getElementById("admin-tab-btn");
  if (user && user.uid === ADMIN_UID) {
    adminBtn.style.display = "inline-block";
  } else {
    adminBtn.style.display = "none";
  }
  const authBox = document.getElementById("auth-box");
  const profileBox = document.getElementById("profile-box");

  if (user) {
    authBox.style.display = "none";
    profileBox.style.display = "block";
    document.getElementById("logged-in-email").textContent = user.email;

    const userRef = doc(db, "users", user.uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      const data = userSnap.data();
      savedIds = data.savedJobIds || [];
      document.getElementById("prof-name").value = data.name || "";
      document.getElementById("prof-college").value = data.college || "";
    } else {
      await setDoc(userRef, {
        email: user.email,
        name: "",
        college: "",
        savedJobIds: []
      });
      savedIds = [];
    }
  } else {
    authBox.style.display = "block";
    profileBox.style.display = "none";
    savedIds = [];
  }
  renderAll();
});

// Sign Up & Log In Handlers
const authErrorEl = document.getElementById("auth-error");

document.getElementById("auth-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  authErrorEl.textContent = "";
  const email = document.getElementById("auth-email").value.trim();
  const password = document.getElementById("auth-password").value;
  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    authErrorEl.textContent = err.message;
  }
});

document.getElementById("signup-btn").addEventListener("click", async () => {
  authErrorEl.textContent = "";
  const email = document.getElementById("auth-email").value.trim();
  const password = document.getElementById("auth-password").value;
  try {
    await createUserWithEmailAndPassword(auth, email, password);
  } catch (err) {
    authErrorEl.textContent = err.message;
  }
});

document.getElementById("logout-btn").addEventListener("click", () => signOut(auth));

// 4. Save / Unsave Job in Firestore
async function toggleSaveJob(jobId) {
  if (!currentUser) {
    alert("Log in or sign up under the Profile tab first to save gigs!");
    document.querySelector('[data-tab="profile"]').click();
    return;
  }

  const userRef = doc(db, "users", currentUser.uid);
  const isSaved = savedIds.includes(jobId);

  if (isSaved) {
    savedIds = savedIds.filter((id) => id !== jobId);
    await updateDoc(userRef, { savedJobIds: arrayRemove(jobId) });
  } else {
    savedIds.push(jobId);
    await updateDoc(userRef, { savedJobIds: arrayUnion(jobId) });
  }
  renderAll();
}

// Delete Job from Firestore (Admin Only)
async function deleteJob(jobId, jobTitle) {
  if (!currentUser || currentUser.uid !== ADMIN_UID) return;
  const confirmed = confirm(`Delete "${jobTitle}"? This removes it for all students.`);
  if (!confirmed) return;

  await deleteDoc(doc(db, "jobs", jobId));
}

// Job Details Modal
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
  saveBtn.onclick = async () => {
    await toggleSaveJob(job.id);
    openJobModal(job);
  };

  modalEl.classList.remove("hidden");
}

document.getElementById("close-modal").addEventListener("click", () => modalEl.classList.add("hidden"));
modalEl.addEventListener("click", (e) => {
  if (e.target === modalEl) modalEl.classList.add("hidden");
});

// Render Cards
function createJobCard(job, isDashboard = false) {
  const isSaved = savedIds.includes(job.id);
  const isAdmin = currentUser && currentUser.uid === ADMIN_UID;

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
      ${isAdmin ? `<button class="btn-danger delete-btn">Delete</button>` : ""}
    </div>
  `;

  card.querySelector(".details-btn").addEventListener("click", () => openJobModal(job));
  card.querySelector(".save-btn").addEventListener("click", () => toggleSaveJob(job.id));

  if (isAdmin) {
    card.querySelector(".delete-btn").addEventListener("click", () => deleteJob(job.id, job.title));
  }

  return card;
}

function renderAll() {
  const selectedCategory = categoryFilterEl.value;
  const filteredJobs = selectedCategory === "all"
    ? jobs
    : jobs.filter((j) => j.category === selectedCategory);

  jobFeedEl.innerHTML = filteredJobs.length
    ? ""
    : `<p class="subtitle">No gigs posted yet. Use the + Admin tab to add the first one!</p>`;
  filteredJobs.forEach((job) => jobFeedEl.appendChild(createJobCard(job, false)));

  const savedJobs = jobs.filter((j) => savedIds.includes(j.id));
  savedListEl.innerHTML = savedJobs.length
    ? ""
    : `<p class="subtitle">No saved gigs yet. Browse Home and tap "Save Job".</p>`;
  savedJobs.forEach((job) => savedListEl.appendChild(createJobCard(job, true)));

  savedCountEl.textContent = savedIds.length;
}

categoryFilterEl.addEventListener("change", renderAll);

// 5. Admin Job Entry -> Writes Directly to Firestore
document.getElementById("admin-job-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  await addDoc(collection(db, "jobs"), {
    title: document.getElementById("job-title").value.trim(),
    company: document.getElementById("job-company").value.trim(),
    pay: document.getElementById("job-pay").value.trim(),
    category: document.getElementById("job-category").value,
    location: document.getElementById("job-location").value.trim(),
    datetime: document.getElementById("job-datetime").value.trim(),
    description: document.getElementById("job-desc").value.trim(),
    createdAt: serverTimestamp()
  });

  e.target.reset();
  document.querySelector('[data-tab="home"]').click();
});

// 6. Save Student Profile to Firestore
document.getElementById("profile-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return;
  await updateDoc(doc(db, "users", currentUser.uid), {
    name: document.getElementById("prof-name").value.trim(),
    college: document.getElementById("prof-college").value.trim()
  });
  const statusEl = document.getElementById("profile-status");
  statusEl.textContent = "Profile saved to cloud!";
  setTimeout(() => (statusEl.textContent = ""), 2500);
});
