import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAcqJCTiT0Wtm7D-pLDapru84Etga5XBEw",
  authDomain: "madproject-40df4.firebaseapp.com",
  projectId: "madproject-40df4",
  storageBucket: "madproject-40df4.firebasestorage.app",
  messagingSenderId: "517837786125",
  appId: "1:517837786125:web:be17ec158215709aad9944",
  measurementId: "G-PX5B7Y74SJ",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
