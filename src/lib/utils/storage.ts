// Firebase Storage utilities for resume file management
import { storage } from "@/firebase/client";
import { 
  ref, 
  uploadBytes, 
  getDownloadURL, 
  deleteObject,
  uploadBytesResumable,
  type UploadTaskSnapshot
} from "firebase/storage";
import { toast } from "sonner";

export interface UploadProgress {
  progress: number;
  snapshot: UploadTaskSnapshot;
}

/**
 * Upload a resume file to Firebase Storage
 * @param file - The file to upload
 * @param userId - The user's ID
 * @param onProgress - Optional progress callback
 * @returns Promise with download URL and file metadata
 */
export async function uploadResumeFile(
  file: File, 
  userId: string,
  onProgress?: (progress: UploadProgress) => void
): Promise<{ downloadUrl: string; fileName: string; filePath: string }> {
  // Validate file
  if (!file) {
    throw new Error("No file provided");
  }

  if (file.type !== "application/pdf") {
    throw new Error("Only PDF files are supported");
  }

  if (file.size > 10 * 1024 * 1024) { // 10MB limit
    throw new Error("File size must be less than 10MB");
  }

  // Create unique file name
  const timestamp = Date.now();
  const fileName = `${timestamp}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const filePath = `resumes/${userId}/${fileName}`;
  
  // Create storage reference
  const storageRef = ref(storage, filePath);

  try {
    if (onProgress) {
      // Use resumable upload with progress tracking
      const uploadTask = uploadBytesResumable(storageRef, file);
      
      return new Promise((resolve, reject) => {
        uploadTask.on(
          'state_changed',
          (snapshot) => {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            onProgress({ progress, snapshot });
          },
          (error) => {
            console.error("Upload failed:", error);
            reject(error);
          },
          async () => {
            try {
              const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
              resolve({ downloadUrl, fileName, filePath });
            } catch (error) {
              reject(error);
            }
          }
        );
      });
    } else {
      // Simple upload without progress
      const snapshot = await uploadBytes(storageRef, file);
      const downloadUrl = await getDownloadURL(snapshot.ref);
      
      return { downloadUrl, fileName, filePath };
    }
  } catch (error: any) {
    console.error("Resume upload failed:", error);
    throw new Error(`Upload failed: ${error.message}`);
  }
}

/**
 * Delete a resume file from Firebase Storage
 * @param filePath - The storage path of the file to delete
 */
export async function deleteResumeFile(filePath: string): Promise<void> {
  try {
    const fileRef = ref(storage, filePath);
    await deleteObject(fileRef);
  } catch (error: any) {
    console.error("Failed to delete resume file:", error);
    throw new Error(`Delete failed: ${error.message}`);
  }
}

/**
 * Extract text from PDF file using PDF.js or similar library
 * Note: This is a placeholder - you might want to use pdf-parse or similar
 * @param file - PDF file to extract text from
 * @returns Promise with extracted text
 */
export async function extractTextFromPDF(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = async (event) => {
      try {
        // For now, return a placeholder - in production you'd use pdf-parse or similar
        // This would require adding pdf-parse dependency
        const arrayBuffer = event.target?.result as ArrayBuffer;
        
        // TODO: Implement actual PDF text extraction
        // const pdf = await pdfParse(arrayBuffer);
        // resolve(pdf.text);
        
        // For now, return empty string and let Gemini handle the PDF
        resolve("");
      } catch (error) {
        reject(new Error("Failed to extract text from PDF"));
      }
    };
    
    reader.onerror = () => {
      reject(new Error("Failed to read PDF file"));
    };
    
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Validate file before upload
 * @param file - File to validate
 * @returns Validation result
 */
export function validateResumeFile(file: File): { isValid: boolean; error?: string } {
  if (!file) {
    return { isValid: false, error: "No file selected" };
  }

  if (file.type !== "application/pdf") {
    return { isValid: false, error: "Only PDF files are supported" };
  }

  if (file.size > 10 * 1024 * 1024) { // 10MB
    return { isValid: false, error: "File size must be less than 10MB" };
  }

  if (file.size < 1024) { // 1KB minimum
    return { isValid: false, error: "File is too small to be a valid resume" };
  }

  return { isValid: true };
}