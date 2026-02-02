'use client';

import React, { useState, useEffect } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from 'next/link';
import { Activity, Eye, EyeOff } from 'lucide-react';
import { useAuth, useUser } from '@/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { storeInitialUserData } from '@/firebase/user-data-store';

const signupSchema = z.object({
  username: z.string().min(3, { message: "Username must be at least 3 characters" }),
  email: z.string().email({ message: "Invalid email address" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
});

type SignupSchema = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();

  const { register, handleSubmit, formState: { errors } } = useForm<SignupSchema>({
    resolver: zodResolver(signupSchema),
  });
  
  // This effect handles redirection after a user is successfully logged in.
  useEffect(() => {
    if (!isUserLoading && user) {
      router.push('/');
    }
  }, [user, isUserLoading, router]);

  const onSubmit: SubmitHandler<SignupSchema> = async (data) => {
    setIsLoading(true);
    try {
      // Store the extra data before creating the user.
      // This data will be picked up by the onAuthStateChanged listener in FirebaseProvider.
      storeInitialUserData({
        username: data.username,
        preferredLanguage: 'en',
        emergencyContactName: data.emergencyContactName || '',
        emergencyContactPhone: data.emergencyContactPhone || '',
      });

      // Only responsible for creating the user.
      // The FirebaseProvider will handle data creation and the useEffect above will handle redirection.
      await createUserWithEmailAndPassword(auth, data.email, data.password);
      
      // The useEffect will handle the redirect, but we can show a toast here.
      toast({ title: "Account Created!", description: "Redirecting to your dashboard..." });

    } catch (error: any) {
      let description = "An unknown error occurred.";
      if (error.code === 'auth/email-already-in-use') {
        description = "This email is already registered. Please try logging in.";
      } else {
        description = error.message;
      }
      
      toast({
        variant: "destructive",
        title: "Sign-up Failed",
        description: description,
      });
      // Clear the temporary data if sign-up fails
      storeInitialUserData(null);
    } finally {
        setIsLoading(false);
    }
  };

  if (isUserLoading || user) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-8">
            <div className="bg-teal-600 p-3 rounded-xl shadow-lg">
              <Activity className="text-white" size={32} />
            </div>
        </div>

        <div className="bg-white p-8 rounded-3xl shadow-md border border-gray-100">
          <h1 className="text-3xl font-bold text-center text-gray-800 mb-2">Create Account</h1>
          <p className="text-center text-gray-500 mb-8">Start managing your health with PillPal.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                placeholder="John Doe"
                {...register('username')}
                className={errors.username ? 'border-red-500' : ''}
              />
              {errors.username && <p className="text-red-500 text-sm">{errors.username.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="name@example.com"
                {...register('email')}
                className={errors.email ? 'border-red-500' : ''}
              />
              {errors.email && <p className="text-red-500 text-sm">{errors.email.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  {...register('password')}
                  className={errors.password ? 'border-red-500' : ''}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-gray-400"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <p className="text-red-500 text-sm">{errors.password.message}</p>}
            </div>
            
            <div className="space-y-2 pt-4 border-t border-gray-100">
                 <p className="text-sm font-medium text-gray-600">Emergency Contact (Optional)</p>
                 <div className="space-y-2">
                    <Label htmlFor="emergencyContactName">Contact Name</Label>
                    <Input
                        id="emergencyContactName"
                        type="text"
                        placeholder="Jane Doe"
                        {...register('emergencyContactName')}
                    />
                 </div>
                 <div className="space-y-2">
                    <Label htmlFor="emergencyContactPhone">Contact Phone</Label>
                    <Input
                        id="emergencyContactPhone"
                        type="text"
                        placeholder="+1 (555) 123-4567"
                        {...register('emergencyContactPhone')}
                    />
                 </div>
            </div>

            <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 text-base" disabled={isLoading}>
              {isLoading ? 'Creating Account...' : 'Sign Up'}
            </Button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-sm text-gray-600">
              Already have an account?{' '}
              <Link href="/login" className="font-bold text-teal-600 hover:underline">
                Log In
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
