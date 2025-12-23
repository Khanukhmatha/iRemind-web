/* ============================================================
   SCRIPT SAKTI IREMIND (VERSI FULL: AUTH + CRUD + NOTIF)
   Owner: Raditya | Project: iremind-web
   ============================================================ */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, updateProfile, GoogleAuthProvider, signInWithPopup } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, getDoc, doc, updateDoc, deleteDoc, query, where, orderBy, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCdl6x9pMkAORo1vLajCfQFPUGb6pN2MK8",
  authDomain: "iremind-web.firebaseapp.com",
  projectId: "iremind-web",
  storageBucket: "iremind-web.firebasestorage.app",
  messagingSenderId: "978674929126",
  appId: "1:978674929126:web:82da395b450e6f9b0a9a27"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

let allTasksArray = []; 

// --- 1. PENGECEKAN STATUS LOGIN ---
onAuthStateChanged(auth, (user) => {
  const path = window.location.pathname;
  const page = path.split("/").pop();

  if (user) {
    if (page === 'signin.html' || page === 'signup.html' || page === 'index.html' || page === '') {
      window.location.href = 'dashboard.html';
    }
    if (page === 'dashboard.html') loadTasks(user.uid);
    else if (page === 'edit-task.html') loadTaskToEdit();
  } else {
    const allowedPages = ['signin.html', 'signup.html', 'about.html', 'contact.html', 'privacyp.html'];
    if (!allowedPages.includes(page) && page !== '') {
      window.location.href = 'signin.html';
    }
  }
});

// --- 2. FITUR AUTH (SIGN UP, SIGN IN, GOOGLE) ---

window.handleGoogleLogin = async () => {
  try { await signInWithPopup(auth, googleProvider); window.location.href = "dashboard.html"; } 
  catch (error) { alert("Gagal Google Login: " + error.message); }
};

window.handleSignUp = async (e) => {
  if(e) e.preventDefault();
  const inputs = document.querySelectorAll('input');
  const name = inputs[0].value;
  const email = inputs[1].value;
  const pass = inputs[2].value;
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
    await updateProfile(userCredential.user, { displayName: name });
    alert("Akun berhasil dibuat!");
    window.location.href = "signin.html";
  } catch (error) { alert("Gagal Daftar: " + error.message); }
};

window.handleSignIn = async (e) => {
  if(e) e.preventDefault();
  const emailEl = document.querySelector('input[type="email"]') || document.querySelector('input[type="text"]');
  const passEl = document.querySelector('input[type="password"]');
  try {
    await signInWithEmailAndPassword(auth, emailEl.value, passEl.value);
  } catch (error) { alert("Login Gagal: Periksa Email/Password."); }
};

window.handleLogout = async () => {
  if (confirm("Yakin ingin keluar?")) { await signOut(auth); window.location.href = "signin.html"; }
};

// --- 3. FITUR CRUD (LOAD, ADD, UPDATE, DELETE) ---

async function loadTasks(uid) {
  const container = document.getElementById('task-list-render');
  if (!container) return;
  try {
    const q = query(collection(db, "tasks"), where("userId", "==", uid), orderBy("createdAt", "desc"));
    const querySnapshot = await getDocs(q);
    container.innerHTML = "";
    allTasksArray = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.id ? { id: docSnap.id, ...docSnap.data() } : docSnap.data();
      allTasksArray.push(data);
      container.innerHTML += `
        <a href="edit-task.html?id=${docSnap.id}" style="text-decoration: none; color: inherit;">
          <div class="task-card">
            <div class="task-icon-box"><i class="fas fa-clipboard-list"></i></div>
            <div class="task-info">
              <h3>${data.title}</h3>
              <p>${data.date} | <b>${data.time || '--:--'}</b></p>
            </div>
          </div>
        </a>`;
    });
  } catch (err) { console.error(err); }
}

window.handleAddTask = async () => {
  const user = auth.currentUser;
  const title = document.getElementById('task-title').value;
  const time = document.getElementById('task-time').value;
  if (!title || !time) return alert("Judul dan Jam wajib diisi!");
  try {
    await addDoc(collection(db, "tasks"), {
      title: title,
      description: document.getElementById('task-desc').value,
      date: document.getElementById('task-date').value,
      time: time,
      userId: user.uid,
      createdAt: serverTimestamp()
    });
    window.location.href = "dashboard.html";
  } catch (err) { alert("Gagal Simpan: " + err.message); }
};

async function loadTaskToEdit() {
  const urlParams = new URLSearchParams(window.location.search);
  const taskId = urlParams.get('id');
  if (!taskId) return;
  try {
    const docSnap = await getDoc(doc(db, "tasks", taskId));
    if (docSnap.exists()) {
      const task = docSnap.data();
      document.getElementById('task-title').value = task.title;
      document.getElementById('task-desc').value = task.description || "";
      document.getElementById('task-date').value = task.date;
      document.getElementById('task-time').value = task.time || "";
      
      const saveBtn = document.querySelector('.primary-btn');
      if (saveBtn) saveBtn.onclick = () => handleUpdateTask(taskId);
      const delBtn = document.querySelector('.delete-text-btn');
      if (delBtn) delBtn.onclick = () => handleDeleteTask(taskId);
    }
  } catch (err) { console.error(err); }
}

async function handleUpdateTask(id) {
  try {
    await updateDoc(doc(db, "tasks", id), {
      title: document.getElementById('task-title').value,
      description: document.getElementById('task-desc').value,
      date: document.getElementById('task-date').value,
      time: document.getElementById('task-time').value
    });
    alert("Tugas diperbarui!");
    window.location.href = "dashboard.html";
  } catch (err) { alert(err.message); }
}

async function handleDeleteTask(id) {
  if (confirm("Hapus tugas ini?")) {
    try {
      await deleteDoc(doc(db, "tasks", id));
      window.location.href = "dashboard.html";
    } catch (err) { alert(err.message); }
  }
}

// --- 4. SISTEM NOTIFIKASI ---
if (Notification.permission !== "granted") Notification.requestPermission();
setInterval(() => {
  const jamSekarang = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }).replace('.', ':');
  allTasksArray.forEach(task => {
    if (task.time === jamSekarang) {
      new Notification("🔔 IRemind: " + task.title, { body: "Waktunya!", icon: "public/Icon.jpg" });
    }
  });
}, 60000);

// Ambil ID dari URL agar tahu data mana yang mau diedit
const urlParams = new URLSearchParams(window.location.search);
const currentTaskId = urlParams.get('id');

window.handleUpdateTask = async () => {
  if (!currentTaskId) return;
  try {
    await updateDoc(doc(db, "tasks", currentTaskId), {
      title: document.getElementById('task-title').value,
      description: document.getElementById('task-desc').value,
      date: document.getElementById('task-date').value,
      time: document.getElementById('task-time').value
    });
    alert("Berhasil diperbarui!");
    window.location.href = "dashboard.html";
  } catch (err) {
    alert("Gagal update: " + err.message);
  }
};

window.handleDeleteTask = async () => {
  if (!currentTaskId) return;
  if (confirm("Yakin ingin menghapus tugas ini?")) {
    try {
      await deleteDoc(doc(db, "tasks", currentTaskId));
      window.location.href = "dashboard.html";
    } catch (err) {
      alert("Gagal hapus: " + err.message);
    }
  }
};