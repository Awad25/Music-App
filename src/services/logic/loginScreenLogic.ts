import { useState, useCallback, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchProfile,
  loginFailure,
  loginStart,
  selectAuthLoading,
} from "../../redux/store/auth/authSlice";
import { validateEmail, validatePassword } from "../../utils/validation";
import { AuthService } from "../api/authService";
import { AppDispatch } from "../../redux/store/store";
import { setLoggedIn } from "../auth/session";
import { showAppBanner } from "../../components/OfflineBanner";

export function useLoginScreenLogic() {
  const dispatch = useDispatch<AppDispatch>();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const isLoading = useSelector(selectAuthLoading);
  const isSubmitting = useRef(false);

  const isFormValid = email.trim().length > 0 && password.length >= 8;

  const handleLogin = useCallback(async () => {
    if (isSubmitting.current) return;
    isSubmitting.current = true;

    try {
      const emailError = validateEmail(email);
      if (emailError !== null) {
        showAppBanner(emailError, "warning");
        return;
      }

      const passwordError = validatePassword(password);
      if (passwordError !== null) {
        showAppBanner(passwordError, "warning");
        return;
      }

      dispatch(loginStart());
      await AuthService.login({ email, password });
      await setLoggedIn(true);
      await dispatch(fetchProfile()).unwrap();
    } catch (error: any) {
      const errorMessage = error.message || "Login failed. Please check your credentials.";
      dispatch(loginFailure(errorMessage));
      showAppBanner(errorMessage, "error");
    } finally {
      isSubmitting.current = false;
    }
  }, [email, password, dispatch]);

  return {
    email,
    setEmail,
    password,
    setPassword,
    isLoading,
    isFormValid,
    handleLogin,
  };
}
