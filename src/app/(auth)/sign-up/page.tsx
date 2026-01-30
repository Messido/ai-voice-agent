import Link from "next/link";
import { AuthForm } from "@/components/auth/AuthForm";

export default function SignUpPage() {
  return (
    <>
      {/* Header */}
      <div className="text-center mb-6">
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">
          Create Account
        </h2>
        <p className="text-gray-600">
          Start your AI-powered interview journey today
        </p>
      </div>

      {/* Sign Up Form */}
      <AuthForm type="sign-up" />

      {/* Sign In Link */}
      <div className="mt-6 text-center">
        <p className="text-sm text-gray-600">
          Already have an account?{" "}
          <Link
            href="/sign-in"
            className="font-medium text-blue-600 hover:text-blue-500 transition-colors"
          >
            Sign in here
          </Link>
        </p>
      </div>
    </>
  );
}