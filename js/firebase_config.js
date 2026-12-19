// Firebase 專案：typing-town-bdps（帳號：aa4201@gm.kl.edu.tw）
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCzR3OLDN6JVTgI6p9s3jjFuJy9DzIvYyk",
  authDomain: "typing-town-bdps.firebaseapp.com",
  projectId: "typing-town-bdps",
  storageBucket: "typing-town-bdps.firebasestorage.app",
  messagingSenderId: "498007341014",
  appId: "1:498007341014:web:fb25da82232c6a6f961677",
};

export function isFirebaseConfigured() {
  return Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId && FIREBASE_CONFIG.appId);
}
