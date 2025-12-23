/* ============================================================
   SCRIPT SAKTI IREMIND (AUTH + GOOGLE + CRUD + PROFILE)
   Owner: Raditya | Project: iremind-web
   ============================================================ */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, updateProfile, GoogleAuthProvider, signInWithPopup } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, getDoc, doc, updateDoc, deleteDoc, query, where, orderBy } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// --- 1. CONFIG FIREBASE (DATA KAMU) ---
const firebaseConfig = {
  apiKey: "AIzaSyCdl6x9pMkAORo1vLajCfQFPUGb6pN2MK8",
  authDomain: "iremind-web.firebaseapp.com",
  projectId: "iremind-web",
  storageBucket: "iremind-web.firebasestorage.app",
  messagingSenderId: "978674929126",
  appId: "1:978674929126:web:82da395b450e6f9b0a9a27"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider(); // Siapkan Google Provider

// --- 2. PENGECEKAN STATUS LOGIN ---
onAuthStateChanged(auth, (user) => {
  const path = window.location.pathname;
  const page = path.split("/").pop(); 

  if (user) {
    // SUDAH LOGIN
    console.log("User Login:", user.email);
    if (page === 'signin.html' || page === 'signup.html' || page === 'index.html' || page === '') {
      window.location.href = 'dashboard.html';
    }
    // Load data
    if (page === 'dashboard.html') loadTasks(user.uid); 
    else if (page === 'edit-task.html') loadTaskToEdit(); 
    else if (page === 'edit-profile.html') loadUserProfile(user); 

  } else {
    // BELUM LOGIN
    const allowedPages = ['signin.html', 'signup.html', 'about.html', 'contact.html', 'privacyp.html'];
    if (!allowedPages.includes(page) && page !== '') {
      window.location.href = 'signin.html';
    }
  }
});

// --- 3. FITUR AUTH (LOGIN BIASA & GOOGLE) ---

// A. LOGIN GOOGLE (BARU!)
window.handleGoogleLogin = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    // Berhasil login
    console.log("Google Login Success:", result.user);
    alert("Berhasil login dengan Google!");
    window.location.href = "dashboard.html";
  } catch (error) {
    console.error(error);
    alert("Gagal Login Google: " + error.message);
  }
}

// B. REGISTER EMAIL
window.handleSignUp = async (e) => {
  e.preventDefault();
  const inputs = document.querySelectorAll('input');
  const name = inputs[0].value;
  const email = inputs[1].value;
  const pass = inputs[2].value;

  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
    await updateProfile(userCredential.user, { displayName: name });
    alert("Akun berhasil dibuat! Silakan login.");
    window.location.href = "signin.html";
  } catch (error) {
    alert("Gagal Daftar: " + error.message);
  }
}

// C. LOGIN EMAIL
window.handleSignIn = async (e) => {
  e.preventDefault();
  const emailEl = document.querySelector('input[type="email"]') || document.querySelector('input[type="text"]');
  const passEl = document.querySelector('input[type="password"]');

  try {
    await signInWithEmailAndPassword(auth, emailEl.value, passEl.value);
  } catch (error) {
    alert("Login Gagal: Periksa Email/Password.");
  }
}

// D. LOGOUT
window.handleLogout = async () => {
  if(confirm("Yakin ingin keluar?")) {
    await signOut(auth);
    window.location.href = "signin.html";
  }
}

// --- 4. FITUR TUGAS (CRUD) ---

// --- GANTI BAGIAN handleAddTask INI SAJA ---

window.handleAddTask = async () => {
  console.log("Tombol Save Ditekan!"); // Cek di Console browser (F12)

  const user = auth.currentUser;
  if (!user) {
    alert("Kamu belum login atau sesi habis. Halaman akan dimuat ulang.");
    window.location.reload();
    return;
  }

  // AMBIL DATA PAKAI ID (LEBIH KUAT & ANTI-ERROR)
  const titleEl = document.getElementById('task-title');
  const descEl = document.getElementById('task-desc');
  const dateEl = document.getElementById('task-date');
  const catEl = document.getElementById('task-category');

  // Cek apakah elemen input ditemukan di HTML
  if (!titleEl || !descEl || !dateEl || !catEl) {
    alert("Error: Ada elemen input yang tidak ditemukan (ID salah). Cek HTML.");
    return;
  }

  const titleVal = titleEl.value;
  const descVal = descEl.value;
  const dateVal = dateEl.value;
  const catVal = catEl.value;

  if (!titleVal) {
    alert("Judul tugas tidak boleh kosong!");
    return;
  }

  try {
    // Proses Simpan ke Firebase
    await addDoc(collection(db, "tasks"), {
      userId: user.uid,
      title: titleVal,
      description: descVal,
      date: dateVal,
      category: catVal,
      createdAt: new Date()
    });
    
    // SUKSES!
    alert("Tugas berhasil disimpan!"); 
    window.location.href = "dashboard.html";

  } catch (error) {
    console.error("Error Firebase:", error);
    alert("Gagal menyimpan: " + error.message);
  }
}

async function loadTasks(uid) {
  const listContainer = document.querySelector('.task-list-container');
  const emptyState = document.querySelector('.empty-state-container'); 
  if (!listContainer) return;

  listContainer.innerHTML = '<p style="text-align:center; margin-top:20px; color:#888;">Sedang memuat...</p>';

  const q = query(collection(db, "tasks"), where("userId", "==", uid), orderBy("createdAt", "desc"));
  
  try {
    const querySnapshot = await getDocs(q);
    listContainer.innerHTML = ''; 

    if (querySnapshot.empty) {
      if(emptyState) emptyState.style.display = 'flex'; 
    } else {
      if(emptyState) emptyState.style.display = 'none'; 
      querySnapshot.forEach((doc) => {
        const task = doc.data();
        const html = `
        <div class="task-card" onclick="window.location.href='edit-task.html?id=${doc.id}'" style="cursor:pointer">
          <div class="task-info">
            <div class="task-icon-box"><div class="task-icon-lines"></div></div>
            <div class="task-details">
              <h3>${task.title}</h3>
              <p>${task.date || 'No Date'} • ${task.category || 'General'}</p>
            </div>
          </div>
        </div>`;
        listContainer.innerHTML += html;
      });
    }
  } catch (err) { console.error(err); }
}

async function loadTaskToEdit() {
  const urlParams = new URLSearchParams(window.location.search);
  const taskId = urlParams.get('id');
  if (!taskId) return; 

  const saveBtn = document.querySelector('.save-small-btn');
  const delBtn = document.querySelector('.delete-text-btn');
  if(saveBtn) saveBtn.setAttribute('data-id', taskId);
  if(delBtn) delBtn.setAttribute('data-id', taskId);

  try {
    const docRef = doc(db, "tasks", taskId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const task = docSnap.data();
      document.querySelector('input[type="text"]').value = task.title;
      document.querySelector('textarea').value = task.description;
      document.querySelector('input[type="date"]').value = task.date;
      document.querySelector('select').value = task.category;
    }
  } catch (err) { console.error(err); }
}

window.handleUpdateTask = async () => {
  const saveBtn = document.querySelector('.save-small-btn');
  const taskId = saveBtn.getAttribute('data-id');
  if(!taskId) return handleAddTask();

  const titleVal = document.querySelector('input[type="text"]').value;
  const descVal = document.querySelector('textarea').value;
  const dateVal = document.querySelector('input[type="date"]').value;
  const catVal = document.querySelector('select').value;

  try {
    const taskRef = doc(db, "tasks", taskId);
    await updateDoc(taskRef, {
      title: titleVal, description: descVal, date: dateVal, category: catVal
    });
    alert("Tugas diperbarui!");
    window.location.href = "dashboard.html";
  } catch (error) { alert("Gagal: " + error.message); }
}

window.handleDeleteTask = async () => {
  const delBtn = document.querySelector('.delete-text-btn');
  const taskId = delBtn.getAttribute('data-id');
  if(!taskId) return;

  if(confirm("Hapus tugas ini?")) {
    try {
      await deleteDoc(doc(db, "tasks", taskId));
      alert("Terhapus.");
      window.location.href = "dashboard.html";
    } catch (error) { alert("Gagal: " + error.message); }
  }
}

// --- 5. FITUR PROFILE ---
function loadUserProfile(user) {
  const inputs = document.querySelectorAll('input');
  if(inputs.length > 0) {
    inputs[0].value = user.displayName || ""; 
    inputs[1].value = user.email || "";       
  }
}

window.handleUpdateProfile = async () => {
  const user = auth.currentUser;
  const newName = document.querySelectorAll('input')[0].value; 
  try {
    await updateProfile(user, { displayName: newName });
    alert("Profil diperbarui!");
    window.location.reload();
  } catch (error) { alert("Error: " + error.message); }
}

// --- 6. KALENDER (Kode Lama) ---
const daysTag = document.querySelector(".days");
const currentDate = document.querySelector(".current-date");
const prevNextIcon = document.querySelectorAll(".nav-btn");

if (daysTag) {
  let date = new Date();
  let currYear = date.getFullYear();
  let currMonth = date.getMonth();
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const renderCalendar = () => {
      let firstDayofMonth = new Date(currYear, currMonth, 1).getDay(); 
      let lastDateofMonth = new Date(currYear, currMonth + 1, 0).getDate(); 
      let lastDayofMonth = new Date(currYear, currMonth, lastDateofMonth).getDay(); 
      let lastDateofLastMonth = new Date(currYear, currMonth, 0).getDate(); 
      let liTag = "";
      for (let i = firstDayofMonth; i > 0; i--) { liTag += `<li class="inactive">${lastDateofLastMonth - i + 1}</li>`; }
      for (let i = 1; i <= lastDateofMonth; i++) {
          let isToday = i === new Date().getDate() && currMonth === new Date().getMonth() && currYear === new Date().getFullYear() ? "active" : "";
          liTag += `<li class="${isToday}">${i}</li>`;
      }
      for (let i = lastDayofMonth; i < 6; i++) { liTag += `<li class="inactive">${i - lastDayofMonth + 1}</li>`; }
      currentDate.innerText = `${months[currMonth]} ${currYear}`; 
      daysTag.innerHTML = liTag; 
  }
  renderCalendar();
  prevNextIcon.forEach(icon => {
      icon.addEventListener("click", () => {
          currMonth = icon.id === "prev" ? currMonth - 1 : currMonth + 1;
          if(currMonth < 0 || currMonth > 11) { 
              date = new Date(currYear, currMonth, new Date().getDate());
              currYear = date.getFullYear(); currMonth = date.getMonth();
          } else { date = new Date(); }
          renderCalendar();
      });
  });
}