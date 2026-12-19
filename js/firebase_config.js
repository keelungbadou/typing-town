// 請至 Firebase Console > 專案設定 > 網頁應用程式 取得設定後填入下方
// 若尚未填寫，系統會自動以本機 LocalStorage 模式啟動（所有功能皆可直接試玩）

export const FIREBASE_CONFIG = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
};

export function isFirebaseConfigured() {
  return Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId && FIREBASE_CONFIG.appId);
}
