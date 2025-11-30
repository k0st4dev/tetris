import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyCe7xbi60LtnEJzppkajxwcTv51AWmSftk",
  authDomain: "tetris-multiplayer-1169d.firebaseapp.com",
  databaseURL:
    "https://tetris-multiplayer-1169d-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "tetris-multiplayer-1169d",
  storageBucket: "tetris-multiplayer-1169d.firebasestorage.app",
  messagingSenderId: "704048539428",
  appId: "1:704048539428:web:8540ddddfc3eff47cff5b1",
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
