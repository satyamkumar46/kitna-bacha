import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./firebase";



export const testFirestore = async () => {

    try {

        const user = auth.currentUser;

        if (!user) {
            throw new Error('User not authenticated');
        }

        const docRef = await addDoc(
            collection(db, 'users', user.uid, 'test'),
            {
                message: 'Firestore connected successfully',
                createdAt: serverTimestamp(),
            }
        );

        console.log('Firestore document created:', docRef.id);

    } catch (error) {
        console.error('Firestore connection failed:', error);
    }
}