"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  User, 
  Mail, 
  Phone, 
  GraduationCap, 
  Briefcase, 
  Code, 
  FolderOpen,
  Calendar,
  Building,
  Edit,
  Trash2
} from "lucide-react";
import type { ParsedResume } from "@/types";

interface ResumeViewerProps {
  resume: ParsedResume;
  onEdit?: () => void;
  onDelete?: () => void;
  showActions?: boolean;
}

export function ResumeViewer({ resume, onEdit, onDelete, showActions = true }: ResumeViewerProps) {
  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center mb-2">
              <User className="h-8 w-8 mr-3 text-blue-600" />
              {resume.fullName}
            </h1>
            <div className="flex flex-wrap gap-4 text-gray-600">
              {resume.email && (
                <div className="flex items-center">
                  <Mail className="h-4 w-4 mr-2" />
                  <span>{resume.email}</span>
                </div>
              )}
              {resume.phone && (
                <div className="flex items-center">
                  <Phone className="h-4 w-4 mr-2" />
                  <span>{resume.phone}</span>
                </div>
              )}
            </div>
          </div>
          
          {showActions && (
            <div className="flex space-x-2">
              {onEdit && (
                <Button variant="outline" size="sm" onClick={onEdit}>
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              )}
              {onDelete && (
                <Button variant="outline" size="sm" onClick={onDelete} className="text-red-600 border-red-200 hover:bg-red-50">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
              )}
            </div>
          )}
        </div>
        
        {resume.summary && (
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="font-medium text-gray-900 mb-2">Summary</h3>
            <p className="text-gray-700 leading-relaxed">{resume.summary}</p>
          </div>
        )}
      </div>

      {/* Skills */}
      {resume.skills.length > 0 && (
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 flex items-center mb-4">
            <Code className="h-6 w-6 mr-3 text-blue-600" />
            Skills & Technologies
          </h2>
          <div className="flex flex-wrap gap-2">
            {resume.skills.map((skill, index) => (
              <Badge key={index} variant="secondary" className="bg-blue-100 text-blue-800">
                {skill}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Experience */}
      {resume.experience.length > 0 && (
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 flex items-center mb-4">
            <Briefcase className="h-6 w-6 mr-3 text-blue-600" />
            Work Experience
          </h2>
          <div className="space-y-6">
            {resume.experience.map((exp, index) => (
              <div key={index} className="border-l-4 border-blue-200 pl-4">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <h3 className="text-lg font-medium text-gray-900">{exp.role}</h3>
                  <span className="text-gray-400">@</span>
                  <div className="flex items-center text-gray-700">
                    <Building className="h-4 w-4 mr-1" />
                    <span className="font-medium">{exp.company}</span>
                  </div>
                  <div className="flex items-center text-gray-500">
                    <Calendar className="h-4 w-4 mr-1" />
                    <span>{exp.duration}</span>
                  </div>
                </div>
                <p className="text-gray-700 leading-relaxed">{exp.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Education */}
      {resume.education.length > 0 && (
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 flex items-center mb-4">
            <GraduationCap className="h-6 w-6 mr-3 text-blue-600" />
            Education
          </h2>
          <div className="space-y-4">
            {resume.education.map((edu, index) => (
              <div key={index} className="border-l-4 border-green-200 pl-4">
                <h3 className="text-lg font-medium text-gray-900">{edu.degree}</h3>
                <div className="flex items-center text-gray-700 mb-1">
                  <Building className="h-4 w-4 mr-1" />
                  <span className="font-medium">{edu.institution}</span>
                </div>
                <div className="flex items-center text-gray-500">
                  <Calendar className="h-4 w-4 mr-1" />
                  <span>{edu.year}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Projects */}
      {resume.projects.length > 0 && (
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 flex items-center mb-4">
            <FolderOpen className="h-6 w-6 mr-3 text-blue-600" />
            Projects
          </h2>
          <div className="space-y-6">
            {resume.projects.map((project, index) => (
              <div key={index} className="border-l-4 border-purple-200 pl-4">
                <h3 className="text-lg font-medium text-gray-900 mb-2">{project.name}</h3>
                <p className="text-gray-700 leading-relaxed mb-3">{project.description}</p>
                {project.technologies.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {project.technologies.map((tech, techIndex) => (
                      <Badge key={techIndex} variant="outline" className="border-purple-200 text-purple-800">
                        {tech}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}