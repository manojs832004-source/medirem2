
'use client';

// This is a simple in-memory store for passing data from the sign-up form
// to the onAuthStateChanged listener. It's not suitable for production
// environments with server-side rendering, but works for this client-side flow.

interface InitialUserData {
  username: string;
  preferredLanguage: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
}

let initialUserData: InitialUserData | null = null;

export function storeInitialUserData(data: InitialUserData | null) {
  initialUserData = data;
}

export function getInitialUserData(): InitialUserData | null {
  return initialUserData;
}

export function clearInitialUserData() {
  initialUserData = null;
}
