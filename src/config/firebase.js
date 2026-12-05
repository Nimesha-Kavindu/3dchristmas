import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth,
  signInAnonymously,
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-database.js";

export const firebaseConfig = {
  apiKey: "AIzaSyBWr_lgCggUawb-BbpQtKuKYIXXmYTbOew",
  authDomain: "d-christmas.firebaseapp.com",
  databaseURL: "https://d-christmas-default-rtdb.firebaseio.com",
  projectId: "d-christmas",
  storageBucket: "d-christmas.firebasestorage.app",
  messagingSenderId: "118159669668",
  appId: "1:118159669668:web:1c1c6e9624706255c92931",
};

export const firebaseApp = initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const db = getDatabase(firebaseApp);

export async function ensureSignedIn() {
  if (auth.currentUser) {
    return auth.currentUser;
  }
  const cred = await signInAnonymously(auth);
  return cred.user;
}
