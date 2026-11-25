import {
    doc,
    serverTimestamp,
    setDoc,
} from 'firebase/firestore';
import { db } from './firebase';


interface UserProfile {
    uid: string;
    fullName: string;
    email: string;
    collegeName?: string;
    photoURL?: string;
}

export const createUserProfile = async (
    userData: UserProfile
) => {
    try {
        const userRef = doc(
            db,
            'users',
            userData.uid
        );

        await setDoc(
            userRef,
            {
                uid: userData.uid,
                fullName: userData.fullName,
                email: userData.email,
                collegeName: userData.collegeName || '',
                photoURL: userData.photoURL || '',
                updatedAt: serverTimestamp(),
            },
            { merge: true }
        );

        console.log('User profile saved to Firestore');
    } catch (error) {
        console.error('Firestore profile error:', error);
        throw error;
    }
};