"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { ResumeUploader } from "@/components/resume/ResumeUploader";
import { ResumeViewer } from "@/components/resume/ResumeViewer";
import { Button } from "@/components/ui/button";
import { Loader2, FileText, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { saveResume, getUserResumes } from "@/lib/actions/resume.actions";
import type { ParsedResume, Resume } from "@/types";

type ViewState = 'upload' | 'viewing' | 'loading';

export default function ResumePage() {
  const { user } = useAuth();
  const [viewState, setViewState] = useState<ViewState>('loading');
  const [currentResume, setCurrentResume] = useState<ParsedResume | null>(null);
  const [savedResumes, setSavedResumes] = useState<Resume[]>([]);

  // Load user's existing resumes
  useEffect(() => {
    const loadResumes = async () => {
      if (!user) return;

      try {
        const result = await getUserResumes();
        if (result.success && result.resumes) {
          setSavedResumes(result.resumes);
          
          // If user has resumes, show the latest one
          if (result.resumes.length > 0) {
            setCurrentResume(result.resumes[0].parsedData);
            setViewState('viewing');
          } else {
            setViewState('upload');
          }
        } else {
          setViewState('upload');
        }
      } catch (error) {
        console.error('Error loading resumes:', error);
        setViewState('upload');
      }
    };

    loadResumes();
  }, [user]);

  const handleResumeParseSuccess = async (parsedResume: ParsedResume) => {
    try {
      // Save the parsed resume
      const result = await saveResume(parsedResume);
      
      if (result.success) {
        setCurrentResume(parsedResume);
        setViewState('viewing');
        
        // Refresh the resumes list
        const resumesResult = await getUserResumes();
        if (resumesResult.success && resumesResult.resumes) {
          setSavedResumes(resumesResult.resumes);
        }
        
        toast.success("Resume saved successfully! 🎉");
      } else {
        toast.error(result.message || "Failed to save resume");
      }
    } catch (error) {
      console.error('Error saving resume:', error);
      toast.error("Failed to save resume");
    }
  };

  const handleResumeParseError = (error: string) => {
    toast.error(error);
  };

  const handleBackToUpload = () => {
    setViewState('upload');
    setCurrentResume(null);
  };

  const handleEditResume = () => {
    setViewState('upload');
    // TODO: Pre-populate the uploader with current resume text
  };

  const handleDeleteResume = () => {
    // TODO: Implement delete functionality with confirmation
    toast.info("Delete functionality coming soon!");
  };

  if (viewState === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Loading your resumes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              {viewState === 'viewing' && (
                <Button
                  variant="ghost"
                  onClick={handleBackToUpload}
                  className="flex items-center space-x-2"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Upload</span>
                </Button>
              )}
              
              <div className="flex items-center space-x-2">
                <FileText className="h-6 w-6 text-blue-600" />
                <h1 className="text-2xl font-bold text-gray-900">
                  {viewState === 'upload' ? 'Upload Resume' : 'Your Resume'}
                </h1>
              </div>
            </div>

            {savedResumes.length > 0 && viewState === 'upload' && (
              <div className="text-sm text-gray-600">
                You have {savedResumes.length} saved resume{savedResumes.length !== 1 ? 's' : ''}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="py-8">
        {viewState === 'upload' ? (
          <ResumeUploader
            onSuccess={handleResumeParseSuccess}
            onError={handleResumeParseError}
          />
        ) : currentResume ? (
          <ResumeViewer
            resume={currentResume}
            onEdit={handleEditResume}
            onDelete={handleDeleteResume}
            showActions={true}
          />
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500">No resume data available</p>
            <Button onClick={handleBackToUpload} className="mt-4">
              Upload Resume
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}