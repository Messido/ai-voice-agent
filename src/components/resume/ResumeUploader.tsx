"use client";

import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, FileText, Upload, Sparkles, X, CloudUpload } from "lucide-react";
import { toast } from "sonner";
import { useLogger } from "@/hooks/useLogger";
import { usePerformanceMonitor } from "@/hooks/usePerformanceMonitor";
import { validateResumeFile } from "@/lib/utils/storage";
import { useAuth } from "@/contexts/AuthContext";
import type { ParsedResume } from "@/types";

interface ResumeUploaderProps {
  onSuccess: (resume: ParsedResume) => void;
  onError?: (error: string) => void;
}

export function ResumeUploader({ onSuccess, onError }: ResumeUploaderProps) {
  const { user } = useAuth();
  const [resumeText, setResumeText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadMode, setUploadMode] = useState<'text' | 'file'>('text');
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { logUserAction } = useLogger({
    componentName: 'ResumeUploader',
    category: 'resume',
  });
  
  const { trackApiCall, trackInteraction } = usePerformanceMonitor({
    componentName: 'ResumeUploader',
    trackRenders: true,
    trackNetworkRequests: true,
  });

  // File handling functions
  const handleFileSelect = useCallback((file: File) => {
    const validation = validateResumeFile(file);
    if (!validation.isValid) {
      toast.error(validation.error);
      return;
    }

    setUploadedFile(file);
    setUploadMode('file');
    toast.success(`Selected: ${file.name}`);
    logUserAction('File selected', { 
      fileName: file.name, 
      fileSize: file.size,
      fileType: file.type 
    });
  }, [logUserAction]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const files = Array.from(e.dataTransfer.files);
    const pdfFile = files.find(file => file.type === 'application/pdf');
    
    if (pdfFile) {
      handleFileSelect(pdfFile);
    } else {
      toast.error("Please upload a PDF file");
    }
  }, [handleFileSelect]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const removeFile = () => {
    setUploadedFile(null);
    setUploadMode('text');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleParseResume = async () => {
    const interaction = trackInteraction('resume-parse');
    
    // Check if we have content to parse
    const hasText = resumeText.trim().length >= 50;
    const hasFile = uploadedFile !== null;

    if (!hasText && !hasFile) {
      toast.error("Please enter resume text or upload a PDF file");
      logUserAction('Parse resume failed - no content', { reason: 'no_content' });
      interaction.end({ success: false, reason: 'no_content' });
      return;
    }

    setIsLoading(true);
    
    logUserAction('Started resume parsing', { 
      mode: uploadMode,
      textLength: resumeText.length,
      hasFile: !!uploadedFile,
      fileName: uploadedFile?.name 
    });

    try {
      let requestData: any = {};

      if (uploadMode === 'file' && uploadedFile) {
        if (!user?.id) {
          throw new Error("User not authenticated");
        }

        // Upload file to Firebase Storage first
        const { uploadResumeFile } = await import('@/lib/utils/storage');
        
        const uploadResult = await uploadResumeFile(uploadedFile, user.id);
        requestData = {
          fileUrl: uploadResult.downloadUrl,
          fileName: uploadResult.fileName,
          mode: 'file'
        };
      } else {
        requestData = {
          resumeText,
          mode: 'text'
        };
      }

      const data = await trackApiCall('parse-resume', async () => {
        const response = await fetch('/api/resume/parse', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestData),
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        return await response.json();
      });

      if (data.success) {
        toast.success("Resume parsed successfully! 🎉");
        logUserAction('Resume parsing successful', {
          fullName: data.parsedResume.fullName,
          skillsCount: data.parsedResume.skills?.length || 0,
          experienceCount: data.parsedResume.experience?.length || 0,
          projectsCount: data.parsedResume.projects?.length || 0,
          mode: uploadMode
        });
        interaction.end({ 
          success: true, 
          skillsExtracted: data.parsedResume.skills?.length || 0,
          experienceExtracted: data.parsedResume.experience?.length || 0,
          mode: uploadMode
        });
        onSuccess(data.parsedResume);
      } else {
        throw new Error(data.message || "Failed to parse resume");
      }
    } catch (error: any) {
      console.error('Resume parsing error:', error);
      const errorMessage = error.message || "Failed to parse resume. Please try again.";
      toast.error(errorMessage);
      logUserAction('Resume parsing failed', { 
        error: errorMessage,
        mode: uploadMode,
        textLength: resumeText.length,
        fileName: uploadedFile?.name 
      });
      interaction.end({ success: false, error: errorMessage });
      onError?.(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSampleResume = () => {
    const sampleResume = `John Smith
Software Engineer
Email: john.smith@email.com
Phone: (555) 123-4567

SUMMARY
Experienced Full Stack Developer with 5+ years in building scalable web applications. Proficient in React, Node.js, and cloud technologies. Passionate about clean code and user experience.

EXPERIENCE

Senior Software Engineer | TechCorp | 2022 - Present
• Led development of React-based dashboard serving 10K+ daily users
• Built microservices architecture using Node.js and AWS Lambda
• Reduced application load time by 40% through performance optimizations
• Mentored 3 junior developers and conducted code reviews

Software Developer | StartupXYZ | 2020 - 2022  
• Developed full-stack web applications using React, Express, and PostgreSQL
• Implemented CI/CD pipelines reducing deployment time by 60%
• Collaborated with design team to create responsive user interfaces
• Maintained 99.9% uptime for production applications

EDUCATION
Bachelor of Science in Computer Science
University of Technology | 2020

SKILLS
Programming Languages: JavaScript, TypeScript, Python, Java
Frontend: React, Next.js, HTML5, CSS3, Tailwind CSS
Backend: Node.js, Express.js, FastAPI, REST APIs
Databases: PostgreSQL, MongoDB, Redis
Cloud: AWS, Docker, Kubernetes
Tools: Git, VS Code, Jira, Figma

PROJECTS

E-commerce Platform
• Built modern e-commerce platform with React and Node.js
• Integrated Stripe payment processing and inventory management
• Technologies: React, Express, PostgreSQL, AWS S3

Task Management App
• Developed collaborative task management application
• Real-time updates using WebSockets and Redux for state management  
• Technologies: React, Socket.io, MongoDB, JWT Authentication`;

    setResumeText(sampleResume);
    toast.info("Sample resume loaded! You can edit or parse it as-is.");
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex justify-center mb-4">
          <div className="p-3 bg-blue-100 rounded-full">
            <FileText className="h-8 w-8 text-blue-600" />
          </div>
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Upload Your Resume
        </h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Paste your resume text below and our AI will extract key information like skills, 
          experience, and projects to create personalized interview questions.
        </p>
      </div>

      {/* Upload Mode Selector */}
      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <div className="flex justify-center mb-6">
          <div className="flex bg-gray-100 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setUploadMode('file')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                uploadMode === 'file' 
                  ? 'bg-white text-blue-600 shadow-sm' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <CloudUpload className="h-4 w-4 inline mr-2" />
              Upload PDF
            </button>
            <button
              type="button"
              onClick={() => setUploadMode('text')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                uploadMode === 'text' 
                  ? 'bg-white text-blue-600 shadow-sm' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <FileText className="h-4 w-4 inline mr-2" />
              Paste Text
            </button>
          </div>
        </div>

        {/* File Upload Area */}
        {uploadMode === 'file' && (
          <div className="space-y-4">
            {!uploadedFile ? (
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                  isDragOver 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-300 hover:border-gray-400'
                }`}
                onClick={() => fileInputRef.current?.click()}
              >
                <CloudUpload className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <div>
                  <p className="text-lg font-medium text-gray-900 mb-1">
                    {isDragOver ? 'Drop your resume here' : 'Drag and drop your resume'}
                  </p>
                  <p className="text-gray-600 mb-4">
                    or <span className="text-blue-600">browse</span> to select a file
                  </p>
                  <p className="text-sm text-gray-500">
                    PDF files only, max 10MB
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf"
                  onChange={handleFileInputChange}
                  className="hidden"
                />
              </div>
            ) : (
              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <FileText className="h-8 w-8 text-blue-600" />
                    <div>
                      <p className="font-medium text-gray-900">{uploadedFile.name}</p>
                      <p className="text-sm text-gray-500">
                        {(uploadedFile.size / 1024 / 1024).toFixed(1)} MB
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={removeFile}
                    className="text-gray-500 hover:text-red-600"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Text Input Area */}
        {uploadMode === 'text' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <Label htmlFor="resume-text" className="text-lg font-medium text-gray-900">
                Resume Text
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSampleResume}
                className="flex items-center space-x-2"
              >
                <Sparkles className="h-4 w-4" />
                <span>Load Sample</span>
              </Button>
            </div>

            <Textarea
              id="resume-text"
              placeholder="Paste your complete resume here... Include your contact information, work experience, education, skills, and projects. The more detailed, the better our AI can create personalized interview questions for you."
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              rows={20}
              className="min-h-[500px] text-sm leading-relaxed"
            />

            <div className="flex items-center justify-between text-sm text-gray-500">
              <span>
                {resumeText.length} characters
                {resumeText.length > 0 && resumeText.length < 50 && (
                  <span className="text-amber-600 ml-2">
                    • Need at least 50 characters
                  </span>
                )}
                {resumeText.length >= 50 && (
                  <span className="text-green-600 ml-2">
                    • Ready to parse!
                  </span>
                )}
              </span>
              <span className="text-gray-400">
                Plain text works best
              </span>
            </div>
          </div>
        )}

        {/* Parse Button */}
        <div className="pt-6 border-t border-gray-200 mt-6">
          <Button
            onClick={handleParseResume}
            disabled={
              isLoading || 
              (uploadMode === 'text' && resumeText.trim().length < 50) ||
              (uploadMode === 'file' && !uploadedFile)
            }
            className="w-full bg-blue-600 hover:bg-blue-700 text-white h-12 text-lg"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-3 h-5 w-5 animate-spin" />
                {uploadMode === 'file' ? 'Processing PDF...' : 'Parsing Resume with AI...'}
              </>
            ) : (
              <>
                <Upload className="mr-3 h-5 w-5" />
                {uploadMode === 'file' ? 'Parse PDF Resume' : 'Parse Resume with AI'}
              </>
            )}
          </Button>
          
          {uploadMode === 'file' && uploadedFile && (
            <p className="text-sm text-gray-600 text-center mt-2">
              Ready to parse: {uploadedFile.name}
            </p>
          )}
          
          {uploadMode === 'text' && resumeText.length >= 50 && (
            <p className="text-sm text-green-600 text-center mt-2">
              ✓ Text is ready for AI parsing
            </p>
          )}
        </div>
      </div>

      {/* Help Text */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <h3 className="font-medium text-blue-900 mb-2">Tips for better results:</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          {uploadMode === 'file' ? (
            <>
              <li>• Upload a well-formatted PDF with clear sections</li>
              <li>• Make sure the PDF contains selectable text (not scanned images)</li>
              <li>• Include all relevant sections: experience, education, skills, projects</li>
              <li>• Maximum file size: 10MB</li>
              <li>• Our AI will extract and parse the text automatically</li>
            </>
          ) : (
            <>
              <li>• Include your complete work experience with company names and job titles</li>
              <li>• List all your technical skills, programming languages, and frameworks</li>
              <li>• Add personal or professional projects with descriptions</li>
              <li>• Include your education background</li>
              <li>• Plain text format works best (no special formatting needed)</li>
            </>
          )}
        </ul>
      </div>
    </div>
  );
}