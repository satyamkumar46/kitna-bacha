import {
    createUserWithEmailAndPassword,
    deleteUser,
    GoogleAuthProvider,
    onAuthStateChanged,
    sendPasswordResetEmail,
    signInWithCredential,
    signInWithEmailAndPassword,
    signOut,
    Unsubscribe,
    updateProfile,
    User,
} from 'firebase/auth';
import { Platform } from 'react-native';
import { apiDelete } from './apiClient';
import { auth, getGoogleSigninModule } from './firebase';
import { clearUserData } from './userStorage';

export function getAuthErrorMessage(error: unknown): string {
    const err = error as {
        code?: string;
        message?: string;
        customData?: { message?: string; _serverResponse?: unknown };
    };
    const code = err?.code;

    if (__DEV__) {
        console.error('[Auth Error Raw]', {
            code,
            message: err?.message,
            customData: err?.customData,
        });
    }

    switch (code) {
        case 'auth/invalid-email':
            return 'Please enter a valid email address.';
        case 'auth/user-disabled':
            return 'This account has been disabled.';
        case 'auth/user-not-found':
        case 'auth/wrong-password':
        case 'auth/invalid-credential':
            return 'Invalid email or password.';
        case 'auth/email-already-in-use':
            return 'An account with this email already exists.';
        case 'auth/weak-password':
            return 'Password should be at least 6 characters.';
        case 'auth/too-many-requests':
            return 'Too many attempts. Please try again later.';
        case 'auth/network-request-failed': {
            const detail = err?.customData?.message;
            return __DEV__ && detail
                ? `Network error (${detail}). Check device/simulator internet or DNS.`
                : 'Network error. Please check your internet connection.';
        }
        case 'auth/operation-not-allowed':
            return 'This sign-in method is not enabled in Firebase Console.';
        case 'auth/requires-recent-login':
            return 'For security, please log out and sign back in before deleting your account.';
        default:
            if (error instanceof Error && error.message) {
                return error.message;
            }
            return 'Authentication failed. Please try again.';
    }
}

async function logFirebaseIdToken(): Promise<void> {
    if (!__DEV__) return;
    const token = await auth.currentUser?.getIdToken(true);
    console.log('Firebase ID Token:', token);
}

export async function signUpWithEmail(params: {
    email: string;
    password: string;
    fullName: string;
}): Promise<User> {
    try {
        const credential = await createUserWithEmailAndPassword(
            auth,
            params.email.trim(),
            params.password
        );

        const trimmedName = params.fullName.trim();
        if (trimmedName) {
            await updateProfile(credential.user, { displayName: trimmedName });
        }

        await logFirebaseIdToken();
        return credential.user;
    } catch (error) {
        throw new Error(getAuthErrorMessage(error));
    }
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
    try {
        const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
        await logFirebaseIdToken();
        return credential.user;
    } catch (error) {
        throw new Error(getAuthErrorMessage(error));
    }
}

export async function resetPassword(email: string): Promise<void> {
    try {
        await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
        throw new Error(getAuthErrorMessage(error));
    }
}

export async function googleSignin(): Promise<User> {
    const googlePkg = getGoogleSigninModule();
    if (!googlePkg) {
        throw new Error(
            'Google Sign-In is not available in Expo Go. Please use Email & Password, or run a development build.'
        );
    }

    const { GoogleSignin, isCancelledResponse, isErrorWithCode, statusCodes } = googlePkg;

    try {
        if (Platform.OS === 'android') {
            await GoogleSignin.hasPlayServices({
                showPlayServicesUpdateDialog: true,
            });
        }

        // Clear any cached Google account so the account picker opens every time
        try {
            await GoogleSignin.signOut();
        } catch {
            // Ignore if no previous Google session exists
        }

        const response = await GoogleSignin.signIn();

        if (isCancelledResponse(response) || response.type !== 'success') {
            throw new Error('Google Sign-In was cancelled.');
        }

        const idToken = response.data.idToken;

        if (!idToken) {
            throw new Error('Google ID token was not returned. Check your Web Client ID.');
        }

        const credential = GoogleAuthProvider.credential(idToken);
        const userCredential = await signInWithCredential(auth, credential);

        await logFirebaseIdToken();
        return userCredential.user;
    } catch (error: unknown) {
        if (isErrorWithCode(error)) {
            if (error.code === statusCodes.SIGN_IN_CANCELLED) {
                throw new Error('Google Sign-In was cancelled.');
            }
            if (error.code === statusCodes.IN_PROGRESS) {
                throw new Error('Google Sign-In is already in progress.');
            }
            if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
                throw new Error('Google Play Services is not available on this device.');
            }
        }

        throw new Error(getAuthErrorMessage(error));
    }
}

export async function signOutUser(): Promise<void> {
    try {
        await signOut(auth);
    } finally {
        const googlePkg = getGoogleSigninModule();
        if (googlePkg) {
            try {
                await googlePkg.GoogleSignin.signOut();
            } catch {
                // Ignore if the user did not sign in with Google
            }
        }
    }
}

export async function deleteAccount(): Promise<void> {
    const currentUser = auth.currentUser;
    if (!currentUser) {
        throw new Error('User is not authenticated. Please log in again.');
    }

    const uid = currentUser.uid;

    // 1. Delete user profile, budget, expenses & AI history on backend (`DELETE /api/v1/users/me`)
    await apiDelete('/users/me');

    // 2. Delete Firebase Auth user (if backend Admin SDK already deleted it, ignore user-not-found)
    try {
        await deleteUser(currentUser);
    } catch (error) {
        const code = (error as { code?: string })?.code;
        if (code !== 'auth/user-not-found') {
            // Backend already deleted user data; sign out locally so session doesn't stay stuck
            try {
                await signOut(auth);
            } catch {
                // Ignore sign-out errors
            }
            if (code === 'auth/requires-recent-login') {
                throw new Error(getAuthErrorMessage(error));
            }
        }
    }

    // 3. Clear user-scoped local storage & cached Google session
    await clearUserData(uid);
    const googlePkg = getGoogleSigninModule();
    if (googlePkg) {
        try {
            await googlePkg.GoogleSignin.signOut();
        } catch {
            // Ignore if user did not sign in with Google
        }
    }
}

export function subscribeToAuthChanges(callback: (user: User | null) => void): Unsubscribe {
    return onAuthStateChanged(auth, (user) => {
        if (user) {
            void logFirebaseIdToken();
        }
        callback(user);
    });
}

/**
 * Returns the current user's Firebase ID token.
 * Firebase automatically refreshes the token when necessary.
 */
export async function getFirebaseIdToken(forceRefresh = false): Promise<string> {
    const currentUser = auth.currentUser;

    if (!currentUser) {
        throw new Error('User is not authenticated. Please log in again.');
    }

    return currentUser.getIdToken(forceRefresh);
}