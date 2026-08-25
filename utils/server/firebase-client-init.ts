import firebase from "firebase/compat/app";
import "firebase/compat/auth";
import "firebase/compat/firestore";
import "firebase/compat/functions";

const firebaseConfig = {
  apiKey: "AIzaSyBQsRr6Q13ax35hygVs9svgfvsodiGo1_A",
  authDomain: "myhackergpt.firebaseapp.com",
  projectId: "myhackergpt",
  storageBucket: "myhackergpt.firebasestorage.app",
  messagingSenderId: "209228922974",
  appId: "1:209228922974:web:e0c0982b56cd221214b4cf",
  measurementId: "G-WJ8FGZYM41"
};

let app: firebase.app.App;

if (!firebase.apps.length) {
  app = firebase.initializeApp(firebaseConfig);
} else {
  app = firebase.app();
}

export const initFirebaseApp = () => {
  return app;
};

export const db = app.firestore();
export const auth = app.auth();
export const functions = app.functions();

export default firebase;
