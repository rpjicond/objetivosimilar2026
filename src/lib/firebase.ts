import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const storage = getStorage(app);

// Test connection to verify setup
async function testConnection() {
  try {
    // We attempt to read a document that likely doesn't exist just to test connectivity
    await getDocFromServer(doc(db, 'system', 'connection_test'));
    console.log("Firebase connection established successfully.");
  } catch (error: any) {
    if (error.message?.includes('offline') || error.message?.includes('permission') || error.message?.includes('Missing or insufficient permissions')) {
       console.warn("Firestore connection check: ", error.message);
    } else {
       console.error("Firebase initialization error: ", error);
    }
  }
}

testConnection();

export default app;
