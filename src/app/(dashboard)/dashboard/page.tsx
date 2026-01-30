"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useState } from "react";
import { getUserResumes } from "@/lib/actions/resume.actions";
import { Button } from "@/components/ui/button";
import { Upload, CheckCircle } from "lucide-react";
import type { Resume } from "@/types";

export default function DashboardPage() {
  const { user } = useAuth();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadResumes = async () => {
      if (!user) return;
      
      try {
        const result = await getUserResumes();
        if (result.success && result.resumes) {
          setResumes(result.resumes);
        }
      } catch (error) {
        console.error('Error loading resumes:', error);
      } finally {
        setLoading(false);
      }
    };

    loadResumes();
  }, [user]);

  const hasResume = resumes.length > 0;
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Welcome to AI Interview Platform
        </h1>
        <p className="text-gray-600">
          Start practicing with AI-powered mock interviews tailored to your resume
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500">Total Interviews</h3>
          <p className="text-2xl font-bold text-gray-900">0</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500">Average Score</h3>
          <p className="text-2xl font-bold text-gray-900">-</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500">Best Score</h3>
          <p className="text-2xl font-bold text-gray-900">-</p>
        </div>
      </div>

      {/* Getting Started */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          Get Started
        </h2>
        <div className="space-y-4">
          <div className={`flex items-center p-4 border rounded-lg ${hasResume ? 'border-green-200 bg-green-50' : 'border-gray-200'}`}>
            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mr-4 ${hasResume ? 'bg-green-100' : 'bg-blue-100'}`}>
              {hasResume ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <span className="text-sm font-medium text-blue-600">1</span>
              )}
            </div>
            <div className="flex-grow">
              <h3 className={`font-medium ${hasResume ? 'text-green-900' : 'text-gray-900'}`}>
                {hasResume ? 'Resume Uploaded ✓' : 'Upload Your Resume'}
              </h3>
              <p className={`text-sm ${hasResume ? 'text-green-600' : 'text-gray-600'}`}>
                {hasResume 
                  ? `${resumes[0].parsedData.fullName}'s resume is ready for interview generation`
                  : 'Upload your resume to get personalized interview questions'
                }
              </p>
            </div>
            {hasResume && (
              <Button variant="outline" size="sm" asChild>
                <a href="/resume">View Resume</a>
              </Button>
            )}
          </div>
          
          <div className="flex items-center p-4 border border-gray-200 rounded-lg opacity-50">
            <div className="flex-shrink-0 w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center mr-4">
              <span className="text-sm font-medium text-gray-400">2</span>
            </div>
            <div>
              <h3 className="font-medium text-gray-400">Configure Interview</h3>
              <p className="text-sm text-gray-400">Set up your interview preferences and target role</p>
            </div>
          </div>
          
          <div className="flex items-center p-4 border border-gray-200 rounded-lg opacity-50">
            <div className="flex-shrink-0 w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center mr-4">
              <span className="text-sm font-medium text-gray-400">3</span>
            </div>
            <div>
              <h3 className="font-medium text-gray-400">Start AI Interview</h3>
              <p className="text-sm text-gray-400">Practice with our AI interviewer and get detailed feedback</p>
            </div>
          </div>
        </div>
        
        <div className="mt-6">
          {hasResume ? (
            <Button className="bg-green-600 hover:bg-green-700 text-white" asChild>
              <a href="/resume">
                <CheckCircle className="mr-2 h-4 w-4" />
                View Your Resume
              </a>
            </Button>
          ) : (
            <Button className="bg-blue-600 hover:bg-blue-700 text-white" asChild>
              <a href="/resume">
                <Upload className="mr-2 h-4 w-4" />
                Upload Resume
              </a>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}