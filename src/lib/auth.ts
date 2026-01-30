"use client";

import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  type User as FirebaseUser
} from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { auth, db } from "@/firebase/client";
import type { User } from "@/types";

// Auth state management
export const authStateChanged = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, async (firebaseUser) => {
    if (firebaseUser) {
      // Get user data from Firestore
      const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        callback({
          id: firebaseUser.uid,
          name: userData.name,
          email: firebaseUser.email!,
          createdAt: userData.createdAt,
          updatedAt: userData.updatedAt,
        });
      } else {
        callback(null);
      }
    } else {
      callback(null);
    }
  });
};

// Sign up
export const signUpUser = async (name: string, email: string, password: string) => {
  try {
    // Create Firebase Auth user
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Save user data to Firestore
    await setDoc(doc(db, "users", user.uid), {
      name,
      email,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return { success: true, message: "Account created successfully!" };
  } catch (error: any) {
    console.error("Sign up error:", error);
    
    if (error.code === "auth/email-already-in-use") {
      return { success: false, message: "This email is already in use" };
    }
    if (error.code === "auth/weak-password") {
      return { success: false, message: "Password is too weak" };
    }
    
    return { success: false, message: "Failed to create account" };
  }
};

// Sign in
export const signInUser = async (email: string, password: string) => {
  try {
    await signInWithEmailAndPassword(auth, email, password);
    return { success: true, message: "Signed in successfully!" };
  } catch (error: any) {
    console.error("Sign in error:", error);
    
    if (error.code === "auth/user-not-found") {
      return { success: false, message: "No account found with this email" };
    }
    if (error.code === "auth/wrong-password") {
      return { success: false, message: "Incorrect password" };
    }
    if (error.code === "auth/invalid-email") {
      return { success: false, message: "Invalid email address" };
    }
    
    return { success: false, message: "Failed to sign in" };
  }
};

// Sign out
export const signOutUser = async () => {
  try {
    await firebaseSignOut(auth);
    return { success: true };
  } catch (error) {
    console.error("Sign out error:", error);
    return { success: false };
  }
};