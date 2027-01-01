import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics, isSupported, type Analytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyBg-2LmPYISGwe3z5H1M-RVQ7Aa6oZQ8m8",
  authDomain: "genfashionai-979d0.firebaseapp.com",
  projectId: "genfashionai-979d0",
  storageBucket: "genfashionai-979d0.firebasestorage.app",
  messagingSenderId: "61463397886",
  appId: "1:61463397886:web:13f187e6c05923f7efacaf",
  measurementId: "G-C3J94TYLD3"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export let analytics: Analytics | null = null;
if (typeof window !== "undefined") {
  void isSupported().then(supported => { if (supported) analytics = getAnalytics(app); }).catch(() => {});
}
