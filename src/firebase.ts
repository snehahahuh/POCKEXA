import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAmPGzWWJnbikAWxM9WQRzY1N-hAVAicGA",
  authDomain: "pockexa.firebaseapp.com",
  projectId: "pockexa",
  storageBucket: "pockexa.firebasestorage.app",
  messagingSenderId: "1044201419755",
  appId: "1:1044201419755:web:8ef7a917909a045ad61fae"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);