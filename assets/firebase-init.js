/* ============ Initialisation Firebase ============ */
const firebaseConfig = {
  apiKey: "AIzaSyCeZ0BRngko2_tTC5aHzOzoqDnABEdv7yQ",
  authDomain: "darling-show.firebaseapp.com",
  projectId: "darling-show",
  storageBucket: "darling-show.firebasestorage.app",
  messagingSenderId: "461557473088",
  appId: "1:461557473088:web:9fa06973c75f40ceb164a5",
  measurementId: "G-PF2SXBGX5D"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();
