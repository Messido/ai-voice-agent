import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Authentication - AI Voice Interview Platform",
  description: "Sign in or create an account to start your AI-powered interview practice",
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50 px-4 py-8">
      <div className="w-full max-w-md">
        {/* Logo and Brand */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            AI Interview Platform
          </h1>
          <p className="text-gray-600">
            Master your interviews with AI-powered practice
          </p>
        </div>
        
        {/* Authentication Content */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          {children}
        </div>
        
        {/* Footer */}
        <div className="text-center mt-6 text-sm text-gray-500">
          Powered by Vapi AI & Google Gemini
        </div>
      </div>
    </div>
  );
}