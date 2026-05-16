import { Redirect } from "expo-router";
import { AppLoader } from "@/components/AppLoader";
import { useAuth } from "@/contexts/AuthContext";

export default function Index() {
  const { user, loading } = useAuth();

  if (loading) {
    return <AppLoader message="Chargement de votre session..." />;
  }

  if (!user) {
    return <Redirect href="/login" />;
  }

  return <Redirect href="/(tabs)" />;
}
