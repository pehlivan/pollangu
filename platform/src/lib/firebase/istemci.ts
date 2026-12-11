"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { istemciAyariOku } from "./ayarlar";

// NEXT_PUBLIC_* değişkenleri derlemede gömülür; bu yüzden tek tek yazılmaları gerekir.
const ayar = istemciAyariOku({
  NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
});

export const firebaseUygulamasi = () => (getApps().length ? getApp() : initializeApp(ayar));
export const firebaseAuth = () => getAuth(firebaseUygulamasi());
export const firebaseDb = () => getFirestore(firebaseUygulamasi());
