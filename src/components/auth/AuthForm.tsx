"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { SignInSchema, SignUpSchema, type SignInType, type SignUpType } from "@/schemas";
import { signInUser, signUpUser } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Mail, Lock, User } from "lucide-react";
import { useLogger } from "@/hooks/useLogger";
import type { FormType } from "@/types";

interface AuthFormProps {
  type: FormType;
}

export function AuthForm({ type }: AuthFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { logUserAction, logFormSubmission, logApiCall, logErrorWithRetry } = useLogger({
    componentName: 'AuthForm',
    category: 'auth',
  });
  
  const isSignIn = type === "sign-in";
  const schema = isSignIn ? SignInSchema : SignUpSchema;

  // Log form view
  React.useEffect(() => {
    logUserAction(`Viewed ${isSignIn ? 'sign-in' : 'sign-up'} form`, { formType: type });
  }, [type, isSignIn, logUserAction]);
  
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<SignInType | SignUpType>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: SignInType | SignUpType) => {
    setIsLoading(true);
    const formType = isSignIn ? 'sign-in' : 'sign-up';
    
    logUserAction(`Submitted ${formType} form`, { 
      formType, 
      email: (data as any).email 
    });
    
    try {
      if (isSignIn) {
        const signInData = data as SignInType;
        
        const result = await logApiCall('signInUser', async () => {
          return await signInUser(signInData.email, signInData.password);
        });
        
        if (result.success) {
          logFormSubmission(formType, true, { email: signInData.email });
          toast.success("Welcome back!");
          router.push("/dashboard");
        } else {
          logFormSubmission(formType, false, { 
            email: signInData.email, 
            error: result.message 
          });
          toast.error(result.message || "Failed to sign in");
        }
      } else {
        const signUpData = data as SignUpType;
        
        const result = await logApiCall('signUpUser', async () => {
          return await signUpUser(
            signUpData.name,
            signUpData.email,
            signUpData.password
          );
        });
        
        if (result.success) {
          logFormSubmission(formType, true, { 
            name: signUpData.name, 
            email: signUpData.email 
          });
          toast.success("Account created successfully!");
          router.push("/dashboard");
        } else {
          logFormSubmission(formType, false, { 
            name: signUpData.name, 
            email: signUpData.email, 
            error: result.message 
          });
          toast.error(result.message || "Failed to create account");
        }
      }
    } catch (error: any) {
      logErrorWithRetry(error, `${formType} submission`, 0);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* Name field (sign-up only) */}
      {!isSignIn && (
        <div className="space-y-2">
          <Label htmlFor="name" className="text-sm font-medium text-gray-700">
            Full Name
          </Label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              id="name"
              type="text"
              placeholder="Enter your full name"
              className="pl-10"
              {...register("name" as keyof (SignInType | SignUpType))}
            />
          </div>
          {"name" in errors && errors.name && (
            <p className="text-sm text-red-600">{errors.name.message}</p>
          )}
        </div>
      )}

      {/* Email field */}
      <div className="space-y-2">
        <Label htmlFor="email" className="text-sm font-medium text-gray-700">
          Email Address
        </Label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            id="email"
            type="email"
            placeholder="Enter your email"
            className="pl-10"
            {...register("email")}
          />
        </div>
        {errors.email && (
          <p className="text-sm text-red-600">{errors.email.message}</p>
        )}
      </div>

      {/* Password field */}
      <div className="space-y-2">
        <Label htmlFor="password" className="text-sm font-medium text-gray-700">
          Password
        </Label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            id="password"
            type="password"
            placeholder={isSignIn ? "Enter your password" : "Create a password (min 6 characters)"}
            className="pl-10"
            {...register("password")}
          />
        </div>
        {errors.password && (
          <p className="text-sm text-red-600">{errors.password.message}</p>
        )}
      </div>

      {/* Confirm Password field (sign-up only) */}
      {!isSignIn && (
        <div className="space-y-2">
          <Label htmlFor="confirmPassword" className="text-sm font-medium text-gray-700">
            Confirm Password
          </Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              id="confirmPassword"
              type="password"
              placeholder="Confirm your password"
              className="pl-10"
              {...register("confirmPassword" as keyof (SignInType | SignUpType))}
            />
          </div>
          {"confirmPassword" in errors && errors.confirmPassword && (
            <p className="text-sm text-red-600">{errors.confirmPassword.message}</p>
          )}
        </div>
      )}

      {/* Submit Button */}
      <Button
        type="submit"
        className="w-full bg-blue-600 hover:bg-blue-700 text-white"
        disabled={isLoading}
      >
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            {isSignIn ? "Signing in..." : "Creating account..."}
          </>
        ) : (
          isSignIn ? "Sign In" : "Create Account"
        )}
      </Button>
    </form>
  );
}