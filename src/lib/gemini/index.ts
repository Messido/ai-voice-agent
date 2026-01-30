import { GoogleGenerativeAI } from '@google/generative-ai';
import { ParsedResumeSchema } from '@/schemas';
import { serverLogger } from '@/lib/logger/server';
import type { ParsedResume } from '@/types';

class GeminiService {
  private genAI: GoogleGenerativeAI;
  private model: any;

  constructor() {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not configured');
    }
    
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-pro' });
  }

  async parseResume(resumeText: string): Promise<ParsedResume> {
    return await serverLogger.withTiming('geminiParseResume', 'gemini', async () => {
      await serverLogger.info('Starting Gemini resume parsing', 'gemini', {
        textLength: resumeText.length,
        modelUsed: 'gemini-pro',
      }, 'GeminiService');

      try {
      const prompt = `
        You are a professional resume parser. Extract information from this resume text and return ONLY a valid JSON object with this exact structure:

        {
          "fullName": "string",
          "email": "string or null",
          "phone": "string or null", 
          "summary": "string or null",
          "skills": ["array", "of", "skills"],
          "experience": [
            {
              "company": "string",
              "role": "string", 
              "duration": "string",
              "description": "string"
            }
          ],
          "education": [
            {
              "institution": "string",
              "degree": "string",
              "year": "string"
            }
          ],
          "projects": [
            {
              "name": "string",
              "description": "string", 
              "technologies": ["array", "of", "techs"]
            }
          ],
          "rawText": "original resume text"
        }

        Rules:
        1. Return ONLY the JSON object, no other text
        2. If information is not found, use null for optional fields or empty arrays for lists
        3. Extract all technical skills, programming languages, frameworks, tools
        4. For experience, include all job positions with clear descriptions
        5. For projects, extract personal/professional projects with technologies used
        6. Include the original text in rawText field
        7. Make sure the JSON is valid and parseable

        Resume text:
        ${resumeText}
      `;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      // Clean the response (remove markdown formatting if present)
      let cleanedText = text.trim();
      if (cleanedText.startsWith('```json')) {
        cleanedText = cleanedText.replace(/```json\n/, '').replace(/\n```$/, '');
      } else if (cleanedText.startsWith('```')) {
        cleanedText = cleanedText.replace(/```\n/, '').replace(/\n```$/, '');
      }

      // Parse the JSON response
      const parsedData = JSON.parse(cleanedText);
      
      // Add the original text
      parsedData.rawText = resumeText;

      // Validate the structure with Zod
      const validatedData = ParsedResumeSchema.parse(parsedData);
      
      return validatedData;
    } catch (error: any) {
      console.error('Resume parsing error:', error);
      
      // Return a basic structure if parsing fails
      return {
        fullName: "Unable to parse",
        email: undefined,
        phone: undefined,
        summary: undefined,
        skills: [],
        experience: [],
        education: [],
        projects: [],
        rawText: resumeText,
      };
    }
    }, 'GeminiService');
  }

  async parseResumeFromPDF(fileUrl: string, fileName: string): Promise<ParsedResume> {
    return await serverLogger.withTiming('geminiParseResumePDF', 'gemini', async () => {
      await serverLogger.info('Starting Gemini PDF resume parsing', 'gemini', {
        fileName,
        fileUrl: fileUrl.substring(0, 100) + '...', // Log truncated URL for security
        modelUsed: 'gemini-pro',
      }, 'GeminiService');

      try {
        // For now, we'll use a simplified approach by letting the user know we need text
        // In a production app, you'd use a PDF parsing library or Gemini's document capabilities
        const prompt = `
          I have a PDF resume file named "${fileName}" that I need you to parse. 
          Since I cannot directly process the PDF, please return a response indicating that the user should:
          1. Copy and paste the text from their PDF
          2. Or convert their PDF to text format
          
          For now, return this JSON structure with a helpful message:
          
          {
            "fullName": "PDF Upload Detected",
            "email": null,
            "phone": null,
            "summary": "Please copy and paste your resume text, or we'll add PDF parsing in the next update!",
            "skills": [],
            "experience": [],
            "education": [],
            "projects": [],
            "rawText": "PDF file: ${fileName}. Please use the 'Paste Text' option for now."
          }
        `;

        const result = await this.model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        // Clean the response
        let cleanedText = text.trim();
        if (cleanedText.startsWith('```json')) {
          cleanedText = cleanedText.replace(/```json\n/, '').replace(/\n```$/, '');
        } else if (cleanedText.startsWith('```')) {
          cleanedText = cleanedText.replace(/```\n/, '').replace(/\n```$/, '');
        }

        // Parse the JSON response
        const parsedData = JSON.parse(cleanedText);
        
        // Validate the structure with Zod
        const validatedData = ParsedResumeSchema.parse(parsedData);
        
        return validatedData;
      } catch (error: any) {
        console.error('PDF Resume parsing error:', error);
        
        // Return a helpful structure for PDF upload
        return {
          fullName: "PDF Upload",
          email: undefined,
          phone: undefined,
          summary: "PDF uploaded successfully! For best results, please use the 'Paste Text' option to copy your resume content.",
          skills: [],
          experience: [],
          education: [],
          projects: [],
          rawText: `PDF file uploaded: ${fileName}. Full PDF parsing coming soon!`,
        };
      }
    }, 'GeminiService');
  }

  async generateInterviewQuestions(
    resumeData: ParsedResume, 
    targetRole: string,
    questionCount: 5 | 7 | 10
  ): Promise<string[]> {
    try {
      const prompt = `
        Based on this resume and target role, generate ${questionCount} interview questions.

        Resume Summary:
        - Name: ${resumeData.fullName}
        - Skills: ${resumeData.skills.join(', ')}
        - Experience: ${resumeData.experience.map(exp => `${exp.role} at ${exp.company}`).join(', ')}
        
        Target Role: ${targetRole}
        
        Generate ${questionCount} interview questions that are:
        1. Relevant to the candidate's background
        2. Appropriate for the target role
        3. Mix of technical and behavioral questions
        4. Progressive difficulty
        
        Return as a JSON array of strings:
        ["question 1", "question 2", ...]
      `;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      // Clean and parse the response
      let cleanedText = text.trim();
      if (cleanedText.startsWith('```json')) {
        cleanedText = cleanedText.replace(/```json\n/, '').replace(/\n```$/, '');
      } else if (cleanedText.startsWith('```')) {
        cleanedText = cleanedText.replace(/```\n/, '').replace(/\n```$/, '');
      }

      const questions = JSON.parse(cleanedText);
      return Array.isArray(questions) ? questions : [];
    } catch (error) {
      console.error('Question generation error:', error);
      
      // Return default questions if generation fails
      return [
        `Tell me about your experience with ${resumeData.skills[0] || 'technology'}.`,
        `Describe a challenging project you worked on.`,
        `How would you approach the ${targetRole} role?`,
        `What interests you most about this position?`,
        `Where do you see yourself in 5 years?`,
      ].slice(0, questionCount);
    }
  }
}

// Export singleton instance
export const geminiService = new GeminiService();