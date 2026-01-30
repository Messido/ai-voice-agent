"use server";

import { db } from "@/firebase/admin";
import { getCurrentUser } from "./auth.actions";
import { serverLogger } from "@/lib/logger/server";
import type { ParsedResume, Resume } from "@/types";

export async function saveResume(parsedResume: ParsedResume): Promise<{ success: boolean; message: string; resumeId?: string }> {
  try {
    return await serverLogger.withTiming('saveResume', 'resume', async () => {
      await serverLogger.info('Starting resume save operation', 'resume', {
        fullName: parsedResume.fullName,
        skillsCount: parsedResume.skills?.length || 0,
        experienceCount: parsedResume.experience?.length || 0,
      }, 'ResumeActions');

      // Get current user
      const user = await getCurrentUser();
      if (!user) {
        await serverLogger.warn('Resume save failed - authentication required', 'resume', {}, 'ResumeActions');
        return { success: false, message: "Authentication required" };
      }

      // Create resume document
      const resumeData: Omit<Resume, 'id'> = {
        userId: user.id,
        fileName: `${parsedResume.fullName || 'Resume'}_${new Date().getTime()}.txt`,
        parsedData: parsedResume,
        rawText: parsedResume.rawText,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Save to Firestore
      const docRef = await db.collection('resumes').add(resumeData);

      // Update user document with latest resume ID
      await db.collection('users').doc(user.id).update({
        latestResumeId: docRef.id,
        updatedAt: new Date().toISOString(),
      });

      return {
        success: true,
        message: "Resume saved successfully",
        resumeId: docRef.id,
      };
    });
  } catch (error: any) {
    console.error("Error saving resume:", error);
    return {
      success: false,
      message: "Failed to save resume. Please try again.",
    };
  }
}

export async function getUserResumes(): Promise<{ success: boolean; resumes?: Resume[]; message?: string }> {
  try {
    // Get current user
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, message: "Authentication required" };
    }

    // Get user's resumes from Firestore
    const resumesSnapshot = await db
      .collection('resumes')
      .where('userId', '==', user.id)
      .orderBy('createdAt', 'desc')
      .get();

    const resumes: Resume[] = resumesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    })) as Resume[];

    return {
      success: true,
      resumes,
    };

  } catch (error: any) {
    console.error("Error fetching resumes:", error);
    return {
      success: false,
      message: "Failed to load resumes",
    };
  }
}

export async function getResumeById(resumeId: string): Promise<{ success: boolean; resume?: Resume; message?: string }> {
  try {
    // Get current user
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, message: "Authentication required" };
    }

    // Get specific resume
    const resumeDoc = await db.collection('resumes').doc(resumeId).get();
    
    if (!resumeDoc.exists) {
      return { success: false, message: "Resume not found" };
    }

    const resumeData = resumeDoc.data() as Omit<Resume, 'id'>;
    
    // Verify ownership
    if (resumeData.userId !== user.id) {
      return { success: false, message: "Access denied" };
    }

    const resume: Resume = {
      id: resumeDoc.id,
      ...resumeData,
    };

    return {
      success: true,
      resume,
    };

  } catch (error: any) {
    console.error("Error fetching resume:", error);
    return {
      success: false,
      message: "Failed to load resume",
    };
  }
}

export async function deleteResume(resumeId: string): Promise<{ success: boolean; message: string }> {
  try {
    // Get current user
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, message: "Authentication required" };
    }

    // Get resume to verify ownership
    const resumeDoc = await db.collection('resumes').doc(resumeId).get();
    
    if (!resumeDoc.exists) {
      return { success: false, message: "Resume not found" };
    }

    const resumeData = resumeDoc.data();
    if (resumeData?.userId !== user.id) {
      return { success: false, message: "Access denied" };
    }

    // Delete the resume
    await db.collection('resumes').doc(resumeId).delete();

    // If this was the user's latest resume, clear the reference
    const userDoc = await db.collection('users').doc(user.id).get();
    const userData = userDoc.data();
    
    if (userData?.latestResumeId === resumeId) {
      await db.collection('users').doc(user.id).update({
        latestResumeId: null,
        updatedAt: new Date().toISOString(),
      });
    }

    return {
      success: true,
      message: "Resume deleted successfully",
    };

  } catch (error: any) {
    console.error("Error deleting resume:", error);
    return {
      success: false,
      message: "Failed to delete resume",
    };
  }
}