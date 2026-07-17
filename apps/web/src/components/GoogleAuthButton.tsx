import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

declare global {
  interface Window {
    google?: any;
  }
}

// Uses Google Identity Services (GIS) rendered button rather than a custom
// "Sign in with Google" button — GIS handles the OAuth flow and gives us
// back a verifiable ID token that the backend checks with google-auth-library.
export function GoogleAuthButton() {
  const buttonRef = useRef<HTMLDivElement>(null);
  const { refetchUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!window.google || !buttonRef.current) return;

    window.google.accounts.id.initialize({
      client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
      callback: async (response: { credential: string }) => {
        const { authApi } = await import("../services/auth.service");
        await authApi.loginWithGoogle(response.credential);
        await refetchUser();
        navigate("/");
      },
    });

    window.google.accounts.id.renderButton(buttonRef.current, {
      theme: "filled_black",
      size: "large",
      width: "100%",
    });
  }, [refetchUser, navigate]);

  return <div ref={buttonRef} className="w-full flex justify-center" />;
}
