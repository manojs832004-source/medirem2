
'use client';

import React, { useEffect, useState } from 'react';
import { useUser, useFirestore, useMemoFirebase } from '@/firebase';
import { useRouter } from 'next/navigation';
import { doc } from 'firebase/firestore';
import { useDoc, WithId } from '@/firebase/firestore/use-doc';
import { User as UserIcon, Mail, Languages, ArrowLeft, Activity, Phone } from 'lucide-react';
import Link from 'next/link';

interface UserProfile {
  username: string;
  email: string;
  preferredLanguage: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
}

export default function ProfilePage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  const userProfileRef = useMemoFirebase(() => {
    if (firestore && user) {
      return doc(firestore, 'users', user.uid);
    }
    return null;
  }, [firestore, user]);

  const { data: userProfile, isLoading: profileLoading } = useDoc<WithId<UserProfile>>(userProfileRef);

  if (isUserLoading || profileLoading || !user) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
             <Link href="/" className="p-2 rounded-md hover:bg-gray-100">
               <ArrowLeft size={20} className="text-gray-600" />
             </Link>
             <div className="bg-teal-600 p-2 rounded-lg">
                <Activity className="text-white" size={24} />
             </div>
             <h1 className="text-xl font-bold text-gray-800 tracking-tight">User Profile</h1>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="bg-white p-8 rounded-3xl shadow-md border border-gray-100">
          <div className="flex flex-col items-center md:flex-row md:items-start gap-8">
            <div className="relative">
              <div className="w-32 h-32 rounded-full bg-teal-100 flex items-center justify-center border-4 border-white shadow-lg">
                <UserIcon className="text-teal-600" size={64} />
              </div>
            </div>

            <div className="flex-1 text-center md:text-left">
              <h2 className="text-3xl font-bold text-gray-800">{userProfile?.username || user?.displayName}</h2>
              <p className="text-gray-500 mt-1">{userProfile?.email || user?.email}</p>

              <div className="mt-8 pt-6 border-t border-gray-100 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                    <Mail size={20} className="text-gray-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Email</p>
                    <p className="font-semibold text-gray-800">{userProfile?.email || user?.email || 'Not available'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                    <Languages size={20} className="text-gray-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Preferred Language</p>
                    <p className="font-semibold text-gray-800">{userProfile?.preferredLanguage || 'Not set'}</p>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-gray-100">
                    <h3 className="text-sm font-bold text-gray-500 uppercase mb-4">Emergency Contact</h3>
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-red-50 rounded-full flex items-center justify-center">
                            <Phone size={20} className="text-red-500" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-500">Name</p>
                            <p className="font-semibold text-gray-800">{userProfile?.emergencyContactName || 'Not set'}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 mt-4">
                        <div className="w-10 h-10 bg-red-50 rounded-full flex items-center justify-center">
                            <Phone size={20} className="text-red-500" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-500">Phone</p>
                            <p className="font-semibold text-gray-800">{userProfile?.emergencyContactPhone || 'Not set'}</p>
                        </div>
                    </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
