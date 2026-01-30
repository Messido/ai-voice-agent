"use server";

import { auth, db } from "@/firebase/admin";
import { cookies } from "next/headers";
import type { SignInParams, SignUpParams, User } from "@/types";

// Session duration (1 week)
const SESSION_DURATION = 60 * 60 * 24 * 7;

// Set session cookie
export async function setSessionCookie(idToken: string) {
  const cookieStore = await cookies();

  try {
    // Create session cookie
    const sessionCookie = await auth.createSessionCookie(idToken, {
      expiresIn: SESSION_DURATION * 1000, // milliseconds
    });

    // Set cookie in the browser
    cookieStore.set("session", sessionCookie, {
      maxAge: SESSION_DURATION,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      sameSite: "lax",
    });

    return { success: true };
  } catch (error) {
    console.error("Error setting session cookie:", error);
    return { success: false, message: "Failed to create session" };
  }
}

// Sign up new user
export async function signUp(params: { name: string; email: string; password: string }) {
  const { name, email, password } = params;

  try {
    // For now, we'll create the user record in Firestore
    // The actual Firebase Auth user creation will be handled client-side
    
    // Check if user already exists
    const existingUsers = await db.collection("users")
      .where("email", "==", email)
      .get();
      
    if (!existingUsers.empty) {
      return {
        success: false,
        message: "User with this email already exists",
      };
    }

    return {
      success: true,
      message: "Ready to create account. Please complete signup.",
    };
  } catch (error: any) {
    console.error("Error in signup preparation:", error);
    return {
      success: false,
      message: "Failed to prepare account creation. Please try again.",
    };
  }
}

// Sign in user with ID token (called from client after authentication)
export async function signIn(params: SignInParams) {
  const { email, idToken } = params;

  try {
    // Verify the ID token
    const decodedToken = await auth.verifyIdToken(idToken);
    
    // Verify user exists in Firestore
    const userRecord = await db.collection("users").doc(decodedToken.uid).get();
    if (!userRecord.exists) {
      return {
        success: false,
        message: "User not found. Please create an account.",
      };
    }

    // Set session cookie
    const sessionResult = await setSessionCookie(idToken);
    if (!sessionResult.success) {
      return {
        success: false,
        message: "Failed to create session. Please try again.",
      };
    }

    return {
      success: true,
      message: "Signed in successfully",
    };
  } catch (error: any) {
    console.error("Sign in error:", error);

    if (error.code === "auth/id-token-expired") {
      return {
        success: false,
        message: "Session expired. Please sign in again.",
      };
    }

    if (error.code === "auth/invalid-id-token") {
      return {
        success: false,
        message: "Invalid credentials. Please try again.",
      };
    }

    return {
      success: false,
      message: "Failed to sign in. Please try again.",
    };
  }
}

// Sign out user
export async function signOut() {
  const cookieStore = await cookies();
  cookieStore.delete("session");
  
  return { success: true };
}

// Get current user from session cookie
export async function getCurrentUser() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("session")?.value;
  
  if (!sessionCookie) return null;

  try {
    // Verify session cookie
    const decodedClaims = await auth.verifySessionCookie(sessionCookie, true);

    // Get user info from Firestore
    const userRecord = await db
      .collection("users")
      .doc(decodedClaims.uid)
      .get();
      
    if (!userRecord.exists) return null;

    return {
      id: userRecord.id,
      ...userRecord.data(),
    };
  } catch (error) {
    console.error("Error getting current user:", error);
    return null;
  }
}

// Check if user is authenticated
export async function isAuthenticated() {
  const user = await getCurrentUser();
  return !!user;
}