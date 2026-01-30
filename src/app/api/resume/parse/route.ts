import { NextRequest, NextResponse } from 'next/server';
import { geminiService } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json();
    const { resumeText, fileUrl, fileName, mode } = body;

    // Check if Gemini API key is configured
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'AI service is not configured. Please contact administrator.' 
        },
        { status: 500 }
      );
    }

    let contentToProcess = '';

    if (mode === 'file') {
      // Handle PDF file processing
      if (!fileUrl || typeof fileUrl !== 'string') {
        return NextResponse.json(
          { 
            success: false, 
            message: 'File URL is required for file mode' 
          },
          { status: 400 }
        );
      }

      try {
        // Fetch PDF from Firebase Storage
        const response = await fetch(fileUrl);
        if (!response.ok) {
          throw new Error(`Failed to fetch PDF: ${response.statusText}`);
        }

        // For now, we'll let Gemini handle the PDF directly
        // In production, you might want to extract text first
        contentToProcess = `PDF file: ${fileName}\nFile URL: ${fileUrl}`;
        
        // Parse resume using Gemini with file URL
        const parsedResume = await geminiService.parseResumeFromPDF(fileUrl, fileName);
        
        // Return success response
        return NextResponse.json({
          success: true,
          message: 'PDF resume parsed successfully',
          parsedResume,
        });

      } catch (error: any) {
        console.error('PDF processing error:', error);
        return NextResponse.json(
          { 
            success: false, 
            message: 'Failed to process PDF file. Please try again or use text input.' 
          },
          { status: 500 }
        );
      }
    } else {
      // Handle text mode (existing functionality)
      if (!resumeText || typeof resumeText !== 'string') {
        return NextResponse.json(
          { 
            success: false, 
            message: 'Resume text is required and must be a string' 
          },
          { status: 400 }
        );
      }

      if (resumeText.trim().length < 50) {
        return NextResponse.json(
          { 
            success: false, 
            message: 'Resume text must be at least 50 characters long' 
          },
          { status: 400 }
        );
      }

      // Parse resume using Gemini
      const parsedResume = await geminiService.parseResume(resumeText.trim());
      
      // Return success response
      return NextResponse.json({
        success: true,
        message: 'Resume parsed successfully',
        parsedResume,
      });
    }

  } catch (error: any) {
    console.error('Resume parsing API error:', error);

    // Handle specific error types
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { 
          success: false, 
          message: 'Invalid resume data format returned from AI service',
          details: error.errors 
        },
        { status: 422 }
      );
    }

    if (error.message?.includes('API key')) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'AI service authentication failed' 
        },
        { status: 401 }
      );
    }

    if (error.message?.includes('quota') || error.message?.includes('limit')) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'AI service quota exceeded. Please try again later.' 
        },
        { status: 429 }
      );
    }

    // Generic error response
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to parse resume. Please try again.' 
      },
      { status: 500 }
    );
  }
}